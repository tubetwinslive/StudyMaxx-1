const express = require("express");
const axios = require("axios");
const cors = require("cors");
const mongoose = require("mongoose");
const { requireAuth } = require("./middleware/clerkAuth");
const multer = require('multer');
const path = require('path');
const pdfParse = require('pdf-parse');

const app = express();
const PORT = process.env.PORT || 3000;
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

app.use(cors({
    origin: [
        "http://localhost:5500",
        "https://studymaxx.pages.dev"
    ],
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
}));

app.use(express.json());

// ================= PROTECTED ROUTE =================
app.get("/api/protected", requireAuth, (req, res) => {
    res.json({
        message: "✅ Auth OK",
        userId: req.auth.userId
    });
});

console.log("MONGO_URI exists:", !!process.env.MONGO_URI);

// ================= FILE UPLOAD SETUP =================
const upload = multer({ storage: multer.memoryStorage() });

// Helper function to extract text from PDF
async function extractTextFromPDF(buffer) {
    try {
        const data = await pdfParse(buffer);
        return data.text;
    } catch (error) {
        throw new Error('Failed to parse PDF');
    }
}

// Helper function to extract text from DOCX
async function extractTextFromDOCX(buffer) {
    try {
        const docx = require('docx-parser');
        const doc = new docx();
        await doc.load(buffer);
        return doc.getFullText();
    } catch (error) {
        throw new Error('Failed to parse DOCX');
    }
}

// Helper function to extract text from TXT
function extractTextFromTXT(buffer) {
    return buffer.toString('utf-8');
}

// Helper function to extract text based on file type
async function extractTextFromFile(file) {
    const ext = path.extname(file.originalname).toLowerCase();

    if (ext === '.pdf') {
        return await extractTextFromPDF(file.buffer);
    } else if (ext === '.docx' || ext === '.doc') {
        return await extractTextFromDOCX(file.buffer);
    } else if (ext === '.txt') {
        return extractTextFromTXT(file.buffer);
    } else if (ext === '.ppt' || ext === '.pptx') {
        throw new Error('PowerPoint extraction not yet implemented. Use PDF or DOCX.');
    } else {
        throw new Error(`Unsupported file type: ${ext}`);
    }
}

// ================= FLASHCARD GENERATION =================
app.post('/api/generate-flashcards', upload.array('files'), async (req, res) => {
    try {
        const { cardCount, difficulty, format } = req.body;

        if (!req.files || req.files.length === 0) {
            return res.status(400).json({ error: 'No files uploaded' });
        }

        if (!OPENAI_API_KEY) {
            return res.status(500).json({ error: 'Server API key not configured' });
        }

        console.log(`[Flashcard API] Processing ${req.files.length} files...`);

        // Extract text from all uploaded files
        let combinedText = '';
        for (const file of req.files) {
            console.log(`[Flashcard API] Extracting text from: ${file.originalname}`);
            const text = await extractTextFromFile(file);
            combinedText += `\n--- From ${file.originalname} ---\n${text}`;
        }

        // Truncate to reasonable size (ChatGPT context limit)
        const maxTokens = 8000;
        const textToUse = combinedText.substring(0, maxTokens * 4);

        // Create the prompt for ChatGPT
        const prompt = `Based on the following text, generate ${cardCount} flashcards with ${difficulty} difficulty level in ${format} format.

Format: 
- Return a JSON array with flashcards
- Each flashcard must have: "question", "answer", and "category"
- Make questions clear and answers concise

Text:
${textToUse}

Return ONLY valid JSON array, no extra text:`;

        console.log('[Flashcard API] Calling ChatGPT API...');

        // Call OpenAI API
        const openaiResponse = await axios.post(
            'https://api.openai.com/v1/chat/completions',
            {
                model: 'gpt-4o-mini',
                messages: [
                    {
                        role: 'system',
                        content: 'You are a helpful study assistant that creates flashcards from educational materials. Always return valid JSON.'
                    },
                    {
                        role: 'user',
                        content: prompt
                    }
                ],
                temperature: 0.7,
                max_tokens: 2000
            },
            {
                headers: {
                    Authorization: `Bearer ${OPENAI_API_KEY}`,
                    'Content-Type': 'application/json'
                }
            }
        );

        // Extract the response
        const responseText = openaiResponse.data.choices?.[0]?.message?.content ?? '';
        console.log('[Flashcard API] ChatGPT response received');

        // Parse JSON from response
        let flashcards = [];
        try {
            const jsonMatch = responseText.match(/\[[\s\S]*\]/);
            if (jsonMatch) {
                flashcards = JSON.parse(jsonMatch[0]);
            } else {
                flashcards = JSON.parse(responseText);
            }
        } catch (parseError) {
            console.error('[Flashcard API] Failed to parse JSON response:', responseText);
            return res.status(500).json({
                error: 'Failed to parse ChatGPT response. Please try again.',
                details: responseText.substring(0, 200)
            });
        }

        // Validate flashcards structure
        if (!Array.isArray(flashcards)) {
            flashcards = [];
        }

        flashcards = flashcards.filter(
            card => card.question && card.answer
        ).slice(0, parseInt(cardCount) || 5);

        // Add default category if missing
        flashcards = flashcards.map(card => ({
            question: card.question || '',
            answer: card.answer || '',
            category: card.category || 'Study Material'
        }));

        console.log(`[Flashcard API] Successfully generated ${flashcards.length} flashcards`);

        res.json({
            success: true,
            flashcards: flashcards,
            count: flashcards.length
        });

    } catch (error) {
        console.error('[Flashcard API] Error:', error.message);
        res.status(500).json({
            error: error.message || 'Failed to generate flashcards',
            type: error.constructor.name
        });
    }
});

// ================= CHAT =================
app.post("/api/chat", requireAuth, async (req, res) => {
    const { message } = req.body;

    if (!message) return res.status(400).json({ error: "Message required" });
    if (!OPENAI_API_KEY) return res.status(500).json({ error: "Server API key not configured." });

    const SYSTEM = "You are StudyMaxx AI.\n" +
        "Help users understand concepts clearly, step-by-step, using simple explanations and examples. " +
        "Only answer educational related questions and questions based on user uploaded materials. If user ask anything not related to them kindly deny "+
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

// ================= START SERVER =================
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
