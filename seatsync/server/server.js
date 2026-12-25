require("dotenv").config();

const http = require("http");
const express = require("express");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const { Server } = require("socket.io");

const connectDB = require("./config/db");
const { seedDatabase } = require("./utils/seed");
const { startLockCleanup } = require("./utils/lockCleanup");

const authRoutes = require("./routes/auth");
const eventRoutes = require("./routes/events");
const bookingRoutes = require("./routes/bookings");

const PORT = process.env.PORT || 5000;
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";

const app = express();
const httpServer = http.createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: CLIENT_URL,
    methods: ["GET", "POST"],
  },
});

app.set("io", io);

app.use(cors({ origin: CLIENT_URL }));
app.use(express.json());

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many requests. Please slow down." },
});
app.use("/api", apiLimiter);

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", service: "SeatSync", timestamp: new Date().toISOString() });
});

app.use("/api/auth", authRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/bookings", bookingRoutes);

io.on("connection", (socket) => {
  socket.on("join_event", (eventId) => {
    if (!eventId) return;
    socket.join(`event:${eventId}`);
  });

  socket.on("leave_event", (eventId) => {
    if (!eventId) return;
    socket.leave(`event:${eventId}`);
  });
});

let cleanupTimer;

const startServer = async () => {
  try {
    await connectDB();
    await seedDatabase();
    cleanupTimer = startLockCleanup(io);

    httpServer.listen(PORT, () => {
      console.log(`[SeatSync Server] Running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error("[Server Startup Error]", err);
    process.exit(1);
  }
};

const shutdown = () => {
  console.log("\n[SeatSync Server] Shutting down...");
  if (cleanupTimer) clearInterval(cleanupTimer);
  httpServer.close(() => process.exit(0));
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

startServer();
