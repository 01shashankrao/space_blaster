import mongoose from "mongoose";

const leaderboardSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 30,
    },
    score: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { timestamps: true }
);

// Index for fast sorting
leaderboardSchema.index({ score: -1 });

export default mongoose.model("Leaderboard", leaderboardSchema);
