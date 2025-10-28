import mongoose from "mongoose";

const NoteSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  title: String,
  content: String,
  tags: [String]
}, { timestamps: true });

export default mongoose.model("Note", NoteSchema);
