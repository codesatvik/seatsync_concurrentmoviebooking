const mongoose = require("mongoose");

const seatSchema = new mongoose.Schema(
  {
    seatNumber: {
      type: String,
      required: true,
    },
    row: {
      type: String,
      required: true,
    },
    number: {
      type: Number,
      required: true,
    },
    tier: {
      type: String,
      enum: ["VIP", "Standard"],
      default: "Standard",
    },
    price: {
      type: Number,
      required: true,
    },
    status: {
      type: String,
      enum: ["available", "locked", "booked"],
      default: "available",
    },
    lockedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    lockExpiresAt: {
      type: Date,
      default: null,
    },
    bookedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { _id: false }
);

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      enum: ["Concert", "Tech Conference", "Movie Premiere"],
      required: true,
    },
    description: {
      type: String,
      required: true,
    },
    venue: {
      type: String,
      required: true,
    },
    date: {
      type: Date,
      required: true,
    },
    rows: {
      type: Number,
      default: 6,
    },
    cols: {
      type: Number,
      default: 8,
    },
    seats: {
      type: [seatSchema],
      default: [],
    },
  },
  { timestamps: true }
);

eventSchema.index({ "seats.status": 1, "seats.lockExpiresAt": 1 });

module.exports = mongoose.model("Event", eventSchema);
