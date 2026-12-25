const User = require("../models/User");
const Event = require("../models/Event");

const ROWS = ["A", "B", "C", "D", "E", "F"];
const COLS = 8;

const generateSeatGrid = (standardPrice, vipPrice) => {
  const seats = [];
  for (const row of ROWS) {
    const isVip = row === "A" || row === "B";
    for (let num = 1; num <= COLS; num++) {
      seats.push({
        seatNumber: `${row}${num}`,
        row,
        number: num,
        tier: isVip ? "VIP" : "Standard",
        price: isVip ? vipPrice : standardPrice,
        status: "available",
        lockedBy: null,
        lockExpiresAt: null,
        bookedBy: null,
      });
    }
  }
  return seats;
};

const daysFromNow = (days, hour = 19) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, 30, 0, 0);
  return d;
};

const seedDatabase = async () => {
  const userCount = await User.countDocuments();
  if (userCount === 0) {
    await User.create([
      {
        name: "Alice Johnson",
        email: "alice@demo.com",
        password: "demo1234",
      },
      {
        name: "Bob Smith",
        email: "bob@demo.com",
        password: "demo1234",
      },
    ]);
    console.log("[Seed] Created demo users: alice@demo.com & bob@demo.com");
  }

  const eventCount = await Event.countDocuments();
  if (eventCount === 0) {
    const sampleEvents = [
      {
        title: "Midnight Synthwave Live",
        category: "Concert",
        description:
          "An electric night of analog synths, live visuals, and surround-sound bass featuring top indie electronic artists.",
        venue: "Neon Pulse Arena, Hall 1",
        date: daysFromNow(7, 20),
        rows: 6,
        cols: 8,
        seats: generateSeatGrid(45, 85),
      },
      {
        title: "Distributed Systems & MERN Summit",
        category: "Tech Conference",
        description:
          "Deep-dive talks on real-time architectures, database concurrency, WebSockets at scale, and live coding workshops.",
        venue: "Metro Tech Convention Center",
        date: daysFromNow(14, 10),
        rows: 6,
        cols: 8,
        seats: generateSeatGrid(95, 160),
      },
      {
        title: "Interstellar: 70mm IMAX Premiere",
        category: "Movie Premiere",
        description:
          "Special anniversary screening in crystal-clear 70mm IMAX with remastered spatial audio and collector's poster.",
        venue: "Grand IMAX Theater, Screen 3",
        date: daysFromNow(3, 19),
        rows: 6,
        cols: 8,
        seats: generateSeatGrid(18, 32),
      },
    ];

    await Event.insertMany(sampleEvents);
    console.log(
      `[Seed] Created ${sampleEvents.length} sample events (48 seats each).`
    );
  }
};

module.exports = { seedDatabase };
