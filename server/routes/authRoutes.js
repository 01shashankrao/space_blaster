import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

const router = express.Router();

// REGISTER
router.post("/register", async (req, res) => {
  try {
    const { username, password, nickname } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: "Username and password are required" });
    }

    const existingUser = await User.findOne({ username });
    if (existingUser) {
      return res.status(400).json({ error: "Username already taken" });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = new User({
      username,
      password: hashedPassword,
      nickname: nickname || "",
    });

    const savedUser = await newUser.save();
    
    // Auto-login after registration
    const token = jwt.sign(
      { id: savedUser._id, username: savedUser.username, nickname: savedUser.nickname },
      process.env.JWT_SECRET || "fallback_secret",
      { expiresIn: "5d" }
    );

    res.status(201).json({ user: { username: savedUser.username, nickname: savedUser.nickname, bestScore: savedUser.bestScore }, token });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// LOGIN
router.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    const user = await User.findOne({ username });
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(400).json({ error: "Wrong credentials" });
    }

    const token = jwt.sign(
      { id: user._id, username: user.username, nickname: user.nickname },
      process.env.JWT_SECRET || "fallback_secret",
      { expiresIn: "5d" }
    );

    res.status(200).json({ user: { username: user.username, nickname: user.nickname, bestScore: user.bestScore }, token });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
