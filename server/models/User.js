import mongoose from "mongoose";

const UserSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    minlength: 3,
  },
  nickname: {
    type: String,
    default: "",
    trim: true
  },
  password: {
    type: String,
    required: true,
    minlength: 6,
  },
  bestScore: {
    type: Number,
    default: 0,
  },
}, { timestamps: true });

export default mongoose.model("User", UserSchema);
