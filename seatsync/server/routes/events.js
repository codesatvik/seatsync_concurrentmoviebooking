const express = require("express");
const mongoose = require("mongoose");
const Event = require("../models/Event");
const auth = require("../middleware/auth");

const router = express.Router();

const LOCK_TTL_MS = Number(process.env.SEAT_LOCK_TTL_MS) || 5 * 60 * 1000;

const normalizeSeat = (seat, now) => {
  const plain = seat.toObject ? seat.toObject() : { ...seat };
  if (
    plain.status === "locked" &&
    plain.lockExpiresAt &&
    new Date(plain.lockExpiresAt) < now
  ) {
    return {
      ...plain,
      status: "available",
      lockedBy: null,
      lockExpiresAt: null,
    };
  }
  return plain;
};

// GET /api/events
router.get("/", async (req, res) => {
  try {
    const now = new Date();
    const events = await Event.find().sort({ date: 1 }).lean();

    const summary = events.map((ev) => {
      let availableCount = 0;
      let lockedCount = 0;
      let bookedCount = 0;
      let minPrice = Infinity;
      let maxPrice = 0;

      for (const seat of ev.seats) {
        const s = normalizeSeat(seat, now);
        if (s.status === "available") availableCount++;
        else if (s.status === "locked") lockedCount++;
        else if (s.status === "booked") bookedCount++;

        if (s.price < minPrice) minPrice = s.price;
        if (s.price > maxPrice) maxPrice = s.price;
      }

      return {
        _id: ev._id,
        title: ev.title,
        category: ev.category,
        description: ev.description,
        venue: ev.venue,
        date: ev.date,
        totalSeats: ev.seats.length,
        availableCount,
        lockedCount,
        bookedCount,
        minPrice: minPrice === Infinity ? 0 : minPrice,
        maxPrice,
      };
    });

    return res.json({ events: summary });
  } catch (err) {
    console.error("[GET /api/events Error]", err);
    return res.status(500).json({ message: "Failed to load events." });
  }
});

// GET /api/events/:id
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid event ID." });
    }

    const event = await Event.findById(id).lean();
    if (!event) {
      return res.status(404).json({ message: "Event not found." });
    }

    const now = new Date();
    event.seats = event.seats.map((seat) => normalizeSeat(seat, now));

    return res.json({ event });
  } catch (err) {
    console.error("[GET /api/events/:id Error]", err);
    return res.status(500).json({ message: "Failed to load event details." });
  }
});

// POST /api/events/:id/seats/lock — Atomic seat locking
router.post("/:id/seats/lock", auth, async (req, res) => {
  try {
    const { id: eventId } = req.params;
    const seatNumber = (req.body.seatNumber || "").trim().toUpperCase();

    if (!mongoose.Types.ObjectId.isValid(eventId)) {
      return res.status(400).json({ message: "Invalid event ID." });
    }
    if (!seatNumber) {
      return res.status(400).json({ message: "seatNumber is required." });
    }

    const now = new Date();
    const lockExpiresAt = new Date(now.getTime() + LOCK_TTL_MS);

    const updatedEvent = await Event.findOneAndUpdate(
      {
        _id: eventId,
        seats: {
          $elemMatch: {
            seatNumber,
            $or: [
              { status: "available" },
              { status: "locked", lockExpiresAt: { $lt: now } },
            ],
          },
        },
      },
      {
        $set: {
          "seats.$.status": "locked",
          "seats.$.lockedBy": req.user._id,
          "seats.$.lockExpiresAt": lockExpiresAt,
        },
      },
      { new: true }
    );

    if (!updatedEvent) {
      const existing = await Event.findById(eventId)
        .select("seats.seatNumber")
        .lean();
      if (!existing) {
        return res.status(404).json({ message: "Event not found." });
      }
      const seatExists = existing.seats.some((s) => s.seatNumber === seatNumber);
      if (!seatExists) {
        return res
          .status(404)
          .json({ message: `Seat ${seatNumber} does not exist.` });
      }

      return res.status(409).json({
        message: `Seat ${seatNumber} is already locked or booked by another user.`,
      });
    }

    const lockedSeat = updatedEvent.seats.find(
      (s) => s.seatNumber === seatNumber
    );

    const io = req.app.get("io");
    if (io) {
      io.to(`event:${eventId}`).emit("seat_updated", {
        eventId,
        reason: "locked",
        seats: [lockedSeat],
      });
    }

    return res.json({
      message: `Seat ${seatNumber} locked for 5 minutes.`,
      seat: lockedSeat,
    });
  } catch (err) {
    console.error("[POST /seats/lock Error]", err);
    return res.status(500).json({ message: "Failed to lock seat." });
  }
});

// POST /api/events/:id/seats/release — Release a seat locked by current user
router.post("/:id/seats/release", auth, async (req, res) => {
  try {
    const { id: eventId } = req.params;
    const seatNumber = (req.body.seatNumber || "").trim().toUpperCase();

    if (!mongoose.Types.ObjectId.isValid(eventId)) {
      return res.status(400).json({ message: "Invalid event ID." });
    }
    if (!seatNumber) {
      return res.status(400).json({ message: "seatNumber is required." });
    }

    const updatedEvent = await Event.findOneAndUpdate(
      {
        _id: eventId,
        seats: {
          $elemMatch: {
            seatNumber,
            status: "locked",
            lockedBy: req.user._id,
          },
        },
      },
      {
        $set: {
          "seats.$.status": "available",
          "seats.$.lockedBy": null,
          "seats.$.lockExpiresAt": null,
        },
      },
      { new: true }
    );

    if (!updatedEvent) {
      return res.status(409).json({
        message: `You do not hold an active lock on seat ${seatNumber}.`,
      });
    }

    const releasedSeat = updatedEvent.seats.find(
      (s) => s.seatNumber === seatNumber
    );

    const io = req.app.get("io");
    if (io) {
      io.to(`event:${eventId}`).emit("seat_updated", {
        eventId,
        reason: "released",
        seats: [releasedSeat],
      });
    }

    return res.json({
      message: `Seat ${seatNumber} released.`,
      seat: releasedSeat,
    });
  } catch (err) {
    console.error("[POST /seats/release Error]", err);
    return res.status(500).json({ message: "Failed to release seat." });
  }
});

module.exports = router;
