import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import http from "http";
import { Server } from "socket.io";
import authRoutes from "./routes/authRoutes.js";
import { verifyToken } from "./middleware/auth.js";
import User from "./models/User.js";
import Leaderboard from "./models/Leaderboard.js";

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST"] }
});

// ✅ REQUIRED middleware
app.use(cors({ origin: "*" }));
app.use(express.json());

// ✅ MONGODB CONNECTION
mongoose.connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/spaceblaster")
  .then(() => console.log("✅ MongoDB Connected"))
  .catch((err) => console.log("MongoDB Error:", err));

// ✅ ROUTES
app.use("/api/auth", authRoutes);

// ✅ TEST ROUTE
app.get("/", (req, res) => {
  res.json({ status: "Backend running with auth and db" });
});

// ✅ LEADERBOARD ROUTE (Unprotected)
app.post("/api/leaderboard", async (req, res) => {
  try {
    const { name, score } = req.body;

    if (!name || typeof score !== "number") {
      return res.status(400).json({ error: "Invalid payload" });
    }

    const newEntry = new Leaderboard({ name, score });
    await newEntry.save();
      
    // Fetch new top 10 leaderboard to broadcast
    const topPlayers = await Leaderboard.find().sort({ score: -1 }).limit(10);
    io.emit("leaderboardUpdate", topPlayers);

    res.json({ success: true, message: "Score processed", entry: newEntry });
  } catch (err) {
    console.error("SERVER ERROR:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET Leaderboard (Unprotected)
app.get("/api/leaderboard", async (req, res) => {
  try {
    const topPlayers = await Leaderboard.find().sort({ score: -1 }).limit(10);
    res.json(topPlayers);
  } catch (err) {
    res.status(500).json({ error: "Internal server error" });
  }
});

// ✅ START SERVER
const PORT = process.env.PORT || 5000;
server.listen(PORT, () =>
  console.log(`✅ Backend running at port ${PORT}`)
);
