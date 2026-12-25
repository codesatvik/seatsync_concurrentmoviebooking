const Event = require("../models/Event");

const CLEANUP_INTERVAL_MS =
  Number(process.env.LOCK_CLEANUP_INTERVAL_MS) || 15_000;

const releaseExpiredLocks = async (io) => {
  try {
    const now = new Date();

    const candidateEvents = await Event.find({
      seats: {
        $elemMatch: {
          status: "locked",
          lockExpiresAt: { $lt: now },
        },
      },
    })
      .select("_id")
      .lean();

    for (const { _id: eventId } of candidateEvents) {
      const beforeDoc = await Event.findOneAndUpdate(
        {
          _id: eventId,
          seats: {
            $elemMatch: {
              status: "locked",
              lockExpiresAt: { $lt: now },
            },
          },
        },
        {
          $set: {
            "seats.$[elem].status": "available",
            "seats.$[elem].lockedBy": null,
            "seats.$[elem].lockExpiresAt": null,
          },
        },
        {
          new: false,
          arrayFilters: [
            {
              "elem.status": "locked",
              "elem.lockExpiresAt": { $lt: now },
            },
          ],
        }
      );

      if (!beforeDoc) continue;

      const releasedSeats = beforeDoc.seats
        .filter(
          (s) =>
            s.status === "locked" &&
            s.lockExpiresAt &&
            new Date(s.lockExpiresAt) < now
        )
        .map((s) => ({
          ...(s.toObject ? s.toObject() : s),
          status: "available",
          lockedBy: null,
          lockExpiresAt: null,
        }));

      if (releasedSeats.length > 0 && io) {
        const room = `event:${eventId.toString()}`;
        io.to(room).emit("seat_updated", {
          eventId: eventId.toString(),
          reason: "expired",
          seats: releasedSeats,
        });
        console.log(
          `[LockCleanup] Released ${releasedSeats.length} expired seat(s) in ${room}`
        );
      }
    }
  } catch (err) {
    console.error("[LockCleanup Error]", err);
  }
};

const startLockCleanup = (io) => {
  const timer = setInterval(() => {
    releaseExpiredLocks(io);
  }, CLEANUP_INTERVAL_MS);

  console.log(
    `[LockCleanup] Scheduled every ${CLEANUP_INTERVAL_MS / 1000}s`
  );
  return timer;
};

module.exports = { startLockCleanup, releaseExpiredLocks };
