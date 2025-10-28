import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import OpenAI from "openai";
import User from "./models/User.js";
import Note from "./models/Note.js";

dotenv.config();
const app = express();
app.use(express.json());
app.use(cors());

const PORT = process.env.PORT || 5000;

// DB connect
mongoose.connect(process.env.MONGO_URI || "mongodb://localhost:27017/ai_notes_assistant")
  .then(()=>console.log("✅ MongoDB Connected"))
  .catch(err=>console.log("MongoDB connection error:", err.message));

// OpenAI client (if key present)
let openai = null;
if (process.env.OPENAI_API_KEY) {
  openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
}

// Simple auth helpers
const authMiddleware = (req, res, next) => {
  const auth = req.headers.authorization;
  if (!auth) return res.status(401).json({ error: "Unauthorized" });
  const token = auth.split(" ")[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || "secretkey");
    req.userId = decoded.id;
    next();
  } catch (e) {
    return res.status(401).json({ error: "Invalid token" });
  }
};

// Routes
app.post("/api/auth/signup", async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) return res.status(400).json({ error: "Missing fields" });
  const exists = await User.findOne({ email });
  if (exists) return res.status(400).json({ error: "User exists" });
  const hash = await bcrypt.hash(password, 10);
  const u = new User({ name, email, password: hash });
  await u.save();
  res.json({ message: "ok" });
});

app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body;
  const u = await User.findOne({ email });
  if (!u) return res.status(400).json({ error: "Invalid credentials" });
  const match = await bcrypt.compare(password, u.password);
  if (!match) return res.status(400).json({ error: "Invalid credentials" });
  const token = jwt.sign({ id: u._id }, process.env.JWT_SECRET || "secretkey", { expiresIn: "7d" });
  res.json({ token, user: { id: u._id, name: u.name, email: u.email } });
});

// AI action: summarize / explain / quiz
app.post("/api/ai-action", authMiddleware, async (req, res) => {
  try {
    const { action, text } = req.body;
    if (!text) return res.status(400).json({ error: "No text provided" });
    // If OpenAI available, use it; else fallback
    if (openai) {
      const promptMap = {
        summarize: `Summarize the following text into 5 concise bullet points:\n\n${text}`,
        explain: `Explain the following text in simple terms for a student:\n\n${text}`,
        quiz: `Generate 5 short quiz questions (with answers) based on the following text:\n\n${text}`
      };
      const prompt = promptMap[action] || promptMap.summarize;
      const completion = await openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [{ role: "user", content: prompt }],
        max_tokens: 400
      });
      const out = completion.choices[0].message.content.trim();
      return res.json({ result: out });
    } else {
      // fallback simple behavior
      if (action === "summarize") {
        const lines = text.split(/[\.\n]/).filter(Boolean).slice(0,5).map(s=>s.trim());
        return res.json({ result: lines.map((l,i)=>`${i+1}. ${l}`).join("\n") });
      } else if (action === "explain") {
        return res.json({ result: "This is a simplified explanation: " + text.slice(0,200) });
      } else {
        // quiz
        return res.json({ result: "1) What is the main topic? (Ans: ...)" });
      }
    }
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
});

// Notes CRUD
app.get("/api/notes", authMiddleware, async (req, res) => {
  const notes = await Note.find({ user: req.userId }).sort({ updatedAt: -1 });
  res.json(notes);
});

app.post("/api/notes", authMiddleware, async (req, res) => {
  const { title, content, tags } = req.body;
  const n = new Note({ user: req.userId, title, content, tags });
  await n.save();
  res.json(n);
});

app.put("/api/notes/:id", authMiddleware, async (req, res) => {
  const { title, content, tags } = req.body;
  const n = await Note.findOneAndUpdate({ _id: req.params.id, user: req.userId }, { title, content, tags, updatedAt: new Date() }, { new: true });
  res.json(n);
});

app.delete("/api/notes/:id", authMiddleware, async (req, res) => {
  await Note.findOneAndDelete({ _id: req.params.id, user: req.userId });
  res.json({ message: "Deleted" });
});

app.get("/api/ping", (_,res)=>res.json({ ok:true }));

app.listen(PORT, ()=>console.log("🚀 Server running on port", PORT));
