require("dotenv").config();

const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const User = require("./models/User");
const Event = require("./models/Event");

const CONCURRENT_USERS = 50;
const TARGET_SEAT = "A1";
const API_BASE = `http://localhost:${process.env.PORT || 5000}/api`;

const runConcurrencyTest = async () => {
  const runId = Date.now();
  let testUserIds = [];
  let targetEventId = null;

  try {
    try {
      const health = await fetch(`${API_BASE}/health`);
      if (!health.ok) throw new Error(`HTTP ${health.status}`);
    } catch {
      console.error(
        `[Error] Cannot reach ${API_BASE}/health.\n` +
          `Start the backend server first in another terminal: npm run dev`
      );
      process.exit(1);
    }

    await mongoose.connect(process.env.MONGO_URI);
    const event = await Event.findOne().sort({ date: 1 });
    if (!event) {
      throw new Error("No events found in database. Start the server to auto-seed.");
    }
    targetEventId = event._id;

    await Event.updateOne(
      { _id: targetEventId, "seats.seatNumber": TARGET_SEAT },
      {
        $set: {
          "seats.$.status": "available",
          "seats.$.lockedBy": null,
          "seats.$.lockExpiresAt": null,
          "seats.$.bookedBy": null,
        },
      }
    );

    const userDocs = Array.from({ length: CONCURRENT_USERS }, (_, i) => ({
      name: `LoadTest User ${i + 1}`,
      email: `loadtest_${runId}_${i + 1}@demo.test`,
      password: "hashed_placeholder_password",
    }));

    const createdUsers = await User.insertMany(userDocs);
    testUserIds = createdUsers.map((u) => u._id);

    const clients = createdUsers.map((u) => ({
      id: u._id.toString(),
      name: u.name,
      token: jwt.sign({ id: u._id }, process.env.JWT_SECRET, {
        expiresIn: "5m",
      }),
    }));

    console.log("==============================================================");
    console.log(` SeatSync Concurrency Test — Event: "${event.title}"`);
    console.log(
      ` Firing ${CONCURRENT_USERS} simultaneous lock requests for Seat ${TARGET_SEAT}...`
    );
    console.log("==============================================================");

    const startTime = performance.now();

    const results = await Promise.all(
      clients.map(async (client) => {
        const res = await fetch(
          `${API_BASE}/events/${targetEventId}/seats/lock`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${client.token}`,
            },
            body: JSON.stringify({ seatNumber: TARGET_SEAT }),
          }
        );

        const body = await res.json().catch(() => ({}));
        return {
          user: client,
          status: res.status,
          message: body.message,
        };
      })
    );

    const elapsedMs = Math.round(performance.now() - startTime);

    const succeeded = results.filter((r) => r.status === 200);
    const conflicts = results.filter((r) => r.status === 409);
    const otherErrors = results.filter(
      (r) => r.status !== 200 && r.status !== 409
    );

    const verifiedEvent = await Event.findById(targetEventId).lean();
    const verifiedSeat = verifiedEvent.seats.find(
      (s) => s.seatNumber === TARGET_SEAT
    );

    const winner = succeeded[0]?.user;
    const dbMatchesWinner =
      succeeded.length === 1 &&
      verifiedSeat.status === "locked" &&
      String(verifiedSeat.lockedBy) === winner.id;

    console.log(`Elapsed Time : ${elapsedMs} ms`);
    console.log(
      `Winner       : ${winner ? `${winner.name} (${winner.id})` : "None"}`
    );
    console.log(
      `DB Verified  : ${dbMatchesWinner ? "PASS (Seat locked by exact winner)" : "FAIL"}`
    );
    if (otherErrors.length > 0) {
      console.log(
        `Unexpected   : ${otherErrors.length} (statuses: ${otherErrors.map((e) => e.status).join(", ")})`
      );
    }

    const integrityLabel =
      succeeded.length === 1 &&
      conflicts.length === CONCURRENT_USERS - 1 &&
      dbMatchesWinner
        ? "Zero Double-Bookings"
        : "CHECK FAILED";

    console.log("--------------------------------------------------------------");
    console.log(
      `Succeeded: ${succeeded.length} | Rejected (409 Conflict): ${conflicts.length} | ${integrityLabel}`
    );
    console.log("==============================================================");

    if (integrityLabel !== "Zero Double-Bookings") {
      process.exitCode = 1;
    }
  } catch (err) {
    console.error("[Concurrency Test Error]", err.message);
    process.exitCode = 1;
  } finally {
    if (testUserIds.length > 0) {
      await User.deleteMany({ _id: { $in: testUserIds } });
    }
    if (targetEventId) {
      await Event.updateOne(
        { _id: targetEventId, "seats.seatNumber": TARGET_SEAT },
        {
          $set: {
            "seats.$.status": "available",
            "seats.$.lockedBy": null,
            "seats.$.lockExpiresAt": null,
          },
        }
      );
    }
    await mongoose.disconnect();
  }
};

runConcurrencyTest();
