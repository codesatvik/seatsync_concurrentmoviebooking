const express = require("express");
const crypto = require("crypto");
const mongoose = require("mongoose");
const Event = require("../models/Event");
const Booking = require("../models/Booking");
const auth = require("../middleware/auth");

const router = express.Router();

const generateTicketCode = () => {
  const year = new Date().getFullYear();
  const token = crypto.randomBytes(4).toString("hex").toUpperCase();
  return `SS-${year}-${token}`;
};

// POST /api/bookings/confirm — Atomically verify locks & confirm booking
router.post("/confirm", auth, async (req, res) => {
  try {
    const { eventId, seatNumbers } = req.body;

    if (!mongoose.Types.ObjectId.isValid(eventId)) {
      return res.status(400).json({ message: "Invalid event ID." });
    }
    if (!Array.isArray(seatNumbers) || seatNumbers.length === 0) {
      return res
        .status(400)
        .json({ message: "Please select at least one locked seat to book." });
    }

    const uniqueSeats = [
      ...new Set(seatNumbers.map((s) => String(s).trim().toUpperCase())),
    ];

    const now = new Date();

    const seatConditions = uniqueSeats.map((seatNumber) => ({
      seats: {
        $elemMatch: {
          seatNumber,
          status: "locked",
          lockedBy: req.user._id,
          lockExpiresAt: { $gt: now },
        },
      },
    }));

    const updatedEvent = await Event.findOneAndUpdate(
      {
        _id: eventId,
        $and: seatConditions,
      },
      {
        $set: {
          "seats.$[elem].status": "booked",
          "seats.$[elem].bookedBy": req.user._id,
          "seats.$[elem].lockedBy": null,
          "seats.$[elem].lockExpiresAt": null,
        },
      },
      {
        new: true,
        arrayFilters: [{ "elem.seatNumber": { $in: uniqueSeats } }],
      }
    );

    if (!updatedEvent) {
      return res.status(409).json({
        message:
          "One or more selected seats have expired or are no longer locked by you.",
      });
    }

    const bookedSeatDocs = updatedEvent.seats.filter((s) =>
      uniqueSeats.includes(s.seatNumber)
    );
    const totalAmount = bookedSeatDocs.reduce((sum, s) => sum + s.price, 0);

    const booking = await Booking.create({
      user: req.user._id,
      event: updatedEvent._id,
      eventTitle: updatedEvent.title,
      eventVenue: updatedEvent.venue,
      eventDate: updatedEvent.date,
      seats: uniqueSeats.sort(),
      totalAmount,
      ticketCode: generateTicketCode(),
      status: "confirmed",
    });

    const io = req.app.get("io");
    if (io) {
      io.to(`event:${eventId}`).emit("seat_updated", {
        eventId,
        reason: "booked",
        seats: bookedSeatDocs,
      });
    }

    return res.status(201).json({
      message: "Booking confirmed!",
      booking,
    });
  } catch (err) {
    console.error("[POST /api/bookings/confirm Error]", err);
    return res.status(500).json({ message: "Failed to confirm booking." });
  }
});

// GET /api/bookings/me
router.get("/me", auth, async (req, res) => {
  try {
    const bookings = await Booking.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .lean();

    return res.json({ bookings });
  } catch (err) {
    console.error("[GET /api/bookings/me Error]", err);
    return res.status(500).json({ message: "Failed to load bookings." });
  }
});

module.exports = router;
