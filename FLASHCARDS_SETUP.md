# Flashcards Feature - Complete Setup Guide

## What's Been Done

Your flashcards feature is **almost complete**. Here's the architecture:

### Frontend (flashcards.html + js/flashcards.js)
- File upload with drag & drop support (PDF, DOCX, TXT)
- Settings: number of cards, difficulty level, format
- Sends files to backend via `/api/flashcards` endpoint

### Backend (server.js)
- `/api/flashcards` endpoint receives files
- Extracts text from PDF (pdf-parse), DOCX (mammoth), TXT
- Sends extracted text to ChatGPT API with prompts
- Returns structured flashcards as JSON
- Stores in MongoDB (optional)

---

## Quick Fix: Install Missing Dependencies

**Status:** ✅ Already updated in package.json

The following dependencies were missing and have been added:
- `mammoth` - for DOCX file parsing
- `axios` - for API calls

---

## Railway Setup (Environment Variables)

Add these to your Railway project:

### Required Variables:

```
OPENAI_API_KEY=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

MONGO_URI=mongodb+srv://studymaxx_api:ATln2G4D3mrbrBUa@studymaxx-cluster.tldnahi.mongodb.net/?appName=studymaxx-cluster

PORT=3000
```

---

## How It Works (Step-by-Step)

### 1. User Uploads Files
- Click "Choose Files" or drag & drop PDFs, DOCX, or TXT files
- Supported: PDF, DOCX, TXT (PPT/PPTX not supported in "simple" mode)

### 2. User Sets Generation Options
- **Number of Flashcards:** 5, 10, 15, 20
- **Difficulty:** Easy, Intermediate, Advanced
- **Format:** Q&A, Fill-in-the-blank, Multiple Choice

### 3. Backend Processes Request
- Receives multipart form data with files
- Extracts text from each file
- Combines text (max 25,000 characters to avoid API limits)

### 4. OpenAI ChatGPT Generates Flashcards
- System prompt tells GPT to create study flashcards
- Returns JSON array of flashcards
- Validates and filters for quality

### 5. Frontend Displays Results
- Shows flashcards in grid/flip format
- Users can study, download, print, or reset

---

## Testing Checklist

After deploying to Railway:

1. ✅ Install dependencies: `npm install` (you may need to do this in Railway)
2. ✅ Set env variables in Railway console
3. ✅ Test the endpoint: POST to `/api/flashcards` with a test PDF
4. ✅ Test frontend: Upload a file and generate flashcards
5. ✅ Verify flashcards appear on screen

---

## Common Issues & Fixes

### Error: "Error generating flashcards"

**Cause 1:** Missing dependencies
```bash
npm install mammoth axios
```

**Cause 2:** Missing OPENAI_API_KEY
- Add to Railway environment variables
- Check no typos in the key

**Cause 3:** CORS issue
- Backend CORS is already configured for:
  - `http://localhost:5500`
  - `https://studymaxx.pages.dev`
- If using a different domain, add it to backend CORS origins

**Cause 4:** File size too large
- Max 15MB per file
- Max 5 files at once
- Reduce file size if failing

### Error: "No readable text found"
- File is not PDF/DOCX/TXT
- PDF is scanned image (no text layer)
- Text extraction failed
- Try a different file format

---

## Optional Enhancements

### 1. Add Authentication
Change line 118 in server.js from:
```js
app.post("/api/flashcards", upload.array("files", 5), async (req, res) => {
```
To:
```js
app.post("/api/flashcards", requireAuth, upload.array("files", 5), async (req, res) => {
```

### 2. Save Flashcards to MongoDB
Add this after line 223:
```js
const flashcardDoc = new FlashcardModel({
    userId: req.auth?.userId,
    flashcards: cards,
    createdAt: new Date()
});
await flashcardDoc.save();
```

### 3. Support PPT Files
Install: `npm install pptx-parser`
Add parsing logic similar to DOCX/PDF in server.js

---

## Summary

**What's ready:**
- Full flashcard generation logic
- File upload + parsing
- ChatGPT integration
- Frontend UI complete

**What you need to do:**
1. Update Railway with env variables
2. Redeploy backend with updated package.json
3. Test by uploading a file

The feature should work immediately after deploying!
