const express = require("express");
const axios = require("axios");
const cors = require("cors");
const mongoose = require("mongoose");
const multer = require("multer");
const pdfParse = require("pdf-parse");
const mammoth = require("mammoth");
const { requireAuth } = require("./middleware/clerkAuth");

const app = express();
const PORT = process.env.PORT || 3000;
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

app.use(
    cors({
      origin: ["http://localhost:5500", "https://studymaxx.pages.dev"],
      methods: ["GET", "POST", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"],
    })
);

app.use(express.json());


const documentSchema = new mongoose.Schema(
    {
      userId: String,
      filename: String,
      content: String,
      questions: String,
    },
    { timestamps: true }
);

const Document = mongoose.model("Document", documentSchema);


const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
});


async function extractText(file) {
  if (file.mimetype === "application/pdf") {
    const data = await pdfParse(file.buffer);
    return data.text;
  }

  if (
      file.mimetype ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    const result = await mammoth.extractRawText({ buffer: file.buffer });
    return result.value;
  }

  if (file.mimetype === "text/plain") {
    return file.buffer.toString("utf-8");
  }

  throw new Error("Unsupported file type");
}


async function generateQuestions(text) {
  const response = await axios.post(
      "https://api.openai.com/v1/chat/completions",
      {
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content:
                "You are StudyMaxx AI. Generate clear, exam-focused study questions.",
          },
          {
            role: "user",
            content: `
Generate 10 study questions (easy → critical thinking)
based on the document below.

DOCUMENT:
${text.substring(0, 12000)}
          `,
          },
        ],
      },
      {
        headers: {
          Authorization: `Bearer ${OPENAI_API_KEY}`,
          "Content-Type": "application/json",
        },
      }
  );

  return response.data.choices?.[0]?.message?.content || "";
}


app.get("/api/protected", requireAuth, (req, res) => {
  res.json({
    message: "✅ Auth OK",
    userId: req.auth.userId,
  });
});


app.post("/api/chat", requireAuth, async (req, res) => {
  const { message } = req.body;

  if (!message) return res.status(400).json({ error: "Message required" });
  if (!OPENAI_API_KEY)
    return res.status(500).json({ error: "Server API key not configured." });

  const SYSTEM =
      "You are StudyMaxx AI.\n" +
      "Help users understand concepts clearly, step-by-step, using simple explanations and examples. " +
      "Only answer educational related questions and questions based on user uploaded materials. " +
      "Be patient, encouraging, and supportive. " +
      "Always format answers clearly.\n";

  try {
    const openaiResponse = await axios.post(
        "https://api.openai.com/v1/chat/completions",
        {
          model: "gpt-4o-mini",
          messages: [
            { role: "system", content: SYSTEM },
            { role: "user", content: message },
          ],
        },
        {
          headers: {
            Authorization: `Bearer ${OPENAI_API_KEY}`,
            "Content-Type": "application/json",
          },
        }
    );

    const reply =
        openaiResponse.data.choices?.[0]?.message?.content ?? "";
    res.json({ response: reply || "No response text returned." });
  } catch (err) {
    console.error("Chat Error:", err.response?.data || err.message);
    res.status(500).json({ error: "Chat failed" });
  }
});


app.post("/api/tts", requireAuth, async (req, res) => {
  const { text } = req.body;
  if (!text) return res.status(400).json({ error: "Text required" });

  try {
    const tts = await axios.post(
        "https://api.openai.com/v1/audio/speech",
        {
          model: "tts-1",
          voice: "alloy",
          input: text,
        },
        {
          headers: {
            Authorization: `Bearer ${OPENAI_API_KEY}`,
            "Content-Type": "application/json",
          },
          responseType: "arraybuffer",
        }
    );

    res.setHeader("Content-Type", "audio/mpeg");
    res.send(Buffer.from(tts.data));
  } catch (err) {
    console.error("TTS Error:", err.response?.data || err.message);
    res.status(500).json({ error: "TTS failed" });
  }
});


app.post(
    "/api/documents/generate-questions",
    requireAuth,
    upload.single("file"),
    async (req, res) => {
      try {
        if (!req.file)
          return res.status(400).json({ error: "No file uploaded" });

        const text = await extractText(req.file);
        const questions = await generateQuestions(text);

        const doc = await Document.create({
          userId: req.auth.userId,
          filename: req.file.originalname,
          content: text,
          questions,
        });

        res.json({
          success: true,
          documentId: doc._id,
          questions,
        });
      } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
      }
    }
);


async function startServer() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("✅ MongoDB connected");

    app.listen(PORT, () => {
      console.log("Server running on port", PORT);
    });
  } catch (err) {
    console.error("❌ MongoDB connection failed:", err.message);
    process.exit(1);
  }
}

startServer();
