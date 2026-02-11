const express = require("express");
const axios = require("axios");
const cors = require("cors");
const mongoose = require("mongoose");
const { requireAuth } = require("./middleware/clerkAuth");

// ✅ NEW: file upload + parsing
const multer = require("multer");
const pdfParse = require("pdf-parse");
const mammoth = require("mammoth");

const app = express();
const PORT = process.env.PORT || 3000;
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

// Debug: Check if key is loaded
console.log("[v0] Starting server...");
console.log("[v0] OPENAI_API_KEY exists:", !!OPENAI_API_KEY);
console.log("[v0] MONGO_URI exists:", !!process.env.MONGO_URI);
if (!OPENAI_API_KEY) {
    console.warn("[v0] ⚠️ WARNING: OPENAI_API_KEY is not set! Flashcards will fail.");
}

app.use(cors({
    origin: "*",
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
}));

app.use(express.json());
app.get("/api/protected", requireAuth, (req, res) => {
    res.json({
        message: "✅ Auth OK",
        userId: req.auth.userId
    });
});

console.log("MONGO_URI exists:", !!process.env.MONGO_URI);

// ================= CHAT =================
app.post("/api/chat", requireAuth, async (req, res) => {
    const { message } = req.body;

    if (!message) return res.status(400).json({ error: "Message required" });
    if (!OPENAI_API_KEY) return res.status(500).json({ error: "Server API key not configured." });

    const SYSTEM = "You are StudyMaxx AI.\n" +
        "Help users understand concepts clearly, step-by-step, using simple explanations and examples. " +
        "Only answer educational related questions and questions based on user uploaded materials. If user ask anything not related to them kindly deny" +
        "Be patient, encouraging, and supportive. Focus on learning, not just giving answers. " +
        "Support both English and Sinhala when requested, and always promote ethical, stress-free studying." +
        "Always format answers with clear spacing, headings, bullet points, and step-by-step structure. Never present information as a dense block of text.\n";

    try {
        const openaiResponse = await axios.post(
            "https://api.openai.com/v1/chat/completions",
            {
                model: "gpt-4o-mini",
                messages: [
                    { role: "system", content: SYSTEM },
                    { role: "user", content: message }
                ]
            },
            {
                headers: {
                    Authorization: `Bearer ${OPENAI_API_KEY}`,
                    "Content-Type": "application/json"
                }
            }
        );

        const reply = openaiResponse.data.choices?.[0]?.message?.content ?? "";
        res.json({ response: reply || "No response text returned." });
    } catch (err) {
        console.error("Chat Error:", err.response?.data || err.message);
        res.status(500).json({ error: "Chat failed" });
    }
});

// ================= TTS =================
app.post("/api/tts", requireAuth, async (req, res) => {
    const { text } = req.body;

    if (!text) {
        return res.status(400).json({ error: "Text required" });
    }

    try {
        const tts = await axios.post(
            "https://api.openai.com/v1/audio/speech",
            {
                model: "tts-1",
                voice: "alloy",
                input: text
            },
            {
                headers: {
                    Authorization: `Bearer ${OPENAI_API_KEY}`,
                    "Content-Type": "application/json"
                },
                responseType: "arraybuffer"
            }
        );

        res.setHeader("Content-Type", "audio/mpeg");
        res.send(Buffer.from(tts.data));
    } catch (err) {
        console.error("TTS Error:", err.response ? err.response.data : err.message);
        res.status(500).json({ error: "TTS failed" });
    }
});

// ================= HEALTH CHECK =================
app.get("/api/health", (req, res) => {
    console.log("[v0] Health check requested");
    res.json({
        status: "✅ Backend is running",
        openaiKeyExists: !!OPENAI_API_KEY,
        mongoUriExists: !!process.env.MONGO_URI,
        timestamp: new Date().toISOString()
    });
});

// ================= FLASHCARDS (NEW) =================

// Store uploads in memory (simplest)
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 15 * 1024 * 1024 } // 15MB per file
});

// NOTE: simplest = no auth for this endpoint.
// If you want it protected later, add `requireAuth` as middleware.
app.post("/api/flashcards", upload.array("files", 5), async (req, res) => {
    console.log("[v0] Flashcard request received");
    console.log("[v0] Files received:", req.files?.length || 0);
    console.log("[v0] OPENAI_API_KEY is set:", !!OPENAI_API_KEY);
    
    try {
        if (!OPENAI_API_KEY) {
            console.error("[v0] ❌ OPENAI_API_KEY is missing!");
            return res.status(500).json({ error: "Server API key not configured. Please set OPENAI_API_KEY environment variable." });
        }

        const files = req.files || [];
        if (files.length === 0) {
            console.error("[v0] ❌ No files uploaded");
            return res.status(400).json({ error: "No files uploaded" });
        }

        const cardCount = Number(req.body.cardCount || 10);
        const difficulty = String(req.body.difficulty || "intermediate");
        const format = String(req.body.format || "q-a");

        // Extract text from each file
        const extractedParts = [];
        for (const f of files) {
            const name = f.originalname || "file";
            const lower = name.toLowerCase();

            let text = "";

            if (lower.endsWith(".pdf")) {
                const pdf = await pdfParse(f.buffer);
                text = pdf.text || "";
            } else if (lower.endsWith(".doc") || lower.endsWith(".docx")) {
                const docx = await mammoth.extractRawText({ buffer: f.buffer });
                text = docx.value || "";
            } else if (lower.endsWith(".txt")) {
                text = f.buffer.toString("utf-8");
            } else {
                // Keep it simple: skip ppt/pptx for now (you can add later)
                continue;
            }

            text = (text || "").replace(/\s+/g, " ").trim();
            if (text) extractedParts.push(`SOURCE: ${name}\n${text}`);
        }

        if (extractedParts.length === 0) {
            return res.status(400).json({ error: "No readable text found. Try PDF/DOCX/TXT." });
        }

        // Limit text so requests don't explode
        const combined = extractedParts.join("\n\n---\n\n").slice(0, 25000);

        const system = `
You generate study flashcards from provided notes.
Return ONLY valid JSON (no markdown).
Output must be an array of objects like:
[
  { "question": "...", "answer": "...", "category": "..." }
]
Rules:
- Make exactly ${cardCount} cards (or fewer if not enough info).
- Difficulty: ${difficulty}
- Format: ${format} (q-a | fill-blank | multiple-choice)
- Keep answers short and clear.
`;

        const user = `Create flashcards from this content:\n\n${combined}`;

        console.log("[v0] Calling OpenAI API...");
        console.log("[v0] Combined text length:", combined.length);
        console.log("[v0] Card count requested:", cardCount);
        
        const openaiResponse = await axios.post(
            "https://api.openai.com/v1/chat/completions",
            {
                model: "gpt-4o-mini",
                messages: [
                    { role: "system", content: system },
                    { role: "user", content: user }
                ],
                temperature: 0.5
            },
            {
                headers: {
                    Authorization: `Bearer ${OPENAI_API_KEY}`,
                    "Content-Type": "application/json"
                }
            }
        );

        console.log("[v0] ✅ OpenAI response received");
        const raw = openaiResponse.data.choices?.[0]?.message?.content ?? "[]";

        // Parse JSON safely
        let cards = [];
        try {
            cards = JSON.parse(raw);
        } catch {
            // If model returns extra text, try to salvage JSON array
            const start = raw.indexOf("[");
            const end = raw.lastIndexOf("]");
            if (start !== -1 && end !== -1 && end > start) {
                cards = JSON.parse(raw.slice(start, end + 1));
            } else {
                throw new Error("Model did not return valid JSON");
            }
        }

        // Basic validation
        if (!Array.isArray(cards)) cards = [];
        cards = cards
            .filter(c => c && typeof c === "object")
            .map(c => ({
                question: String(c.question || "").trim(),
                answer: String(c.answer || "").trim(),
                category: String(c.category || "General").trim()
            }))
            .filter(c => c.question && c.answer);

        console.log("[v0] ✅ Flashcards generated successfully:", cards.length, "cards");
        res.json({ flashcards: cards });
    } catch (err) {
        console.error("[v0] ❌ Flashcards Error:", err.message);
        
        if (err.response?.status === 401 || err.response?.status === 403) {
            console.error("[v0] API Key Error - Check OPENAI_API_KEY");
            return res.status(500).json({ error: "Invalid OpenAI API key. Check server configuration." });
        }
        
        if (err.response?.data) {
            console.error("[v0] OpenAI Response Error:", err.response.data);
        }
        
        res.status(500).json({ error: "Flashcards generation failed: " + err.message });
    }
});

async function startServer() {
    try {
        // Try to connect to MongoDB, but don't crash if it fails
        if (process.env.MONGO_URI) {
            try {
                await mongoose.connect(process.env.MONGO_URI);
                console.log("[v0] ✅ MongoDB connected");
            } catch (mongoErr) {
                console.warn("[v0] ⚠️ MongoDB connection failed, but server will continue:", mongoErr.message);
            }
        } else {
            console.warn("[v0] ⚠️ MONGO_URI not set, skipping MongoDB");
        }

        app.listen(PORT, () => {
            console.log("[v0] ✅ Server running on port", PORT);
        });

    } catch (err) {
        console.error("[v0] ❌ Unexpected startup error:", err.message);
        process.exit(1);
    }
}

startServer();
