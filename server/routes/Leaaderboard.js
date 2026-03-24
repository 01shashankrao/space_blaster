import express from "express";
import Leaderboard from "../models/Leaderboard.js";

const router = express.Router();

/**
 * GET /api/leaderboard
 * Top 10 scores
 */
router.get("/", async (req, res) => {
  try {
    const scores = await Leaderboard.find()
      .sort({ score: -1 })
      .limit(10)
      .lean();

    res.json(scores);
  } catch (err) {
    res.status(500).json({ error: "Failed to load leaderboard" });
  }
});

/**
 * POST /api/leaderboard
 * Submit score
 */
router.post("/", async (req, res) => {
  try {
    const { name, score } = req.body;

    if (!name || score == null) {
      return res.status(400).json({ error: "Invalid payload" });
    }

    const entry = await Leaderboard.create({ name, score });

    // Emit real-time update
    req.io.emit("leaderboard:update");

    res.status(201).json(entry);
  } catch (err) {
    res.status(500).json({ error: "Failed to submit score" });
  }
});

export default router;
