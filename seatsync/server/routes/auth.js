const express = require("express");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const auth = require("../middleware/auth");

const router = express.Router();

const DEMO_EMAILS = new Set(["alice@demo.com", "bob@demo.com"]);

const signToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });

const serializeUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
});

// POST /api/auth/register
router.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res
        .status(400)
        .json({ message: "Name, email, and password are required." });
    }
    if (password.length < 6) {
      return res
        .status(400)
        .json({ message: "Password must be at least 6 characters." });
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res
        .status(409)
        .json({ message: "An account with this email already exists." });
    }

    const user = await User.create({ name, email, password });
    const token = signToken(user._id);

    return res.status(201).json({ token, user: serializeUser(user) });
  } catch (err) {
    console.error("[Auth Register Error]", err);
    return res.status(500).json({ message: "Failed to register user." });
  }
});

// POST /api/auth/login
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json({ message: "Email and password are required." });
    }

    const user = await User.findOne({
      email: email.toLowerCase().trim(),
    }).select("+password");

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    const token = signToken(user._id);
    return res.json({ token, user: serializeUser(user) });
  } catch (err) {
    console.error("[Auth Login Error]", err);
    return res.status(500).json({ message: "Failed to log in." });
  }
});

// POST /api/auth/demo — 1-click demo login for Alice or Bob
router.post("/demo", async (req, res) => {
  try {
    const email = (req.body.email || "").toLowerCase().trim();
    if (!DEMO_EMAILS.has(email)) {
      return res.status(400).json({ message: "Invalid demo account." });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res
        .status(404)
        .json({ message: "Demo account not seeded. Restart the server." });
    }

    const token = signToken(user._id);
    return res.json({ token, user: serializeUser(user) });
  } catch (err) {
    console.error("[Auth Demo Login Error]", err);
    return res.status(500).json({ message: "Demo login failed." });
  }
});

// GET /api/auth/me
router.get("/me", auth, (req, res) => {
  return res.json({ user: serializeUser(req.user) });
});

module.exports = router;
