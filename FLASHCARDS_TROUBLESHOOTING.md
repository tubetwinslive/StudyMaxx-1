# Flashcards Generation - Troubleshooting Guide

## ❌ Error: "Error generating flashcards. Please try again."

### Step 1: Check Your Browser Console
1. Open your browser DevTools (F12 or Right-click → Inspect)
2. Go to the **Console** tab
3. Look for `[v0]` messages - they show exactly what's happening

---

## Common Issues & Fixes

### Issue 1: OPENAI_API_KEY Not Set
**Console Message:** `[v0] ❌ OPENAI_API_KEY is missing!`

**Fix:**
- Go to Railway dashboard → Your Project
- Click "Variables" tab
- Add a new variable:
  - **Key:** `OPENAI_API_KEY`
  - **Value:** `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`
- Deploy/restart your Railway service

---

### Issue 2: Invalid API Key
**Console Message:** `[v0] API Key Error - Check OPENAI_API_KEY`

**Fix:**
- Double-check your API key in Railway
- Make sure there are **no extra spaces** before/after the key
- Test the key at: https://platform.openai.com/account/api-keys
- If expired, generate a new one

---

### Issue 3: Backend URL Wrong
**Console Message:** `[v0] Backend URL: https://studymaxx-backend-production.up.railway.app`

**If this URL is wrong or giving CORS errors:**

1. Find your actual Railway backend URL
2. Update `BACKEND_URL` in `/js/flashcards.js`:
   ```javascript
   const BACKEND_URL = "https://your-actual-railway-url.up.railway.app";
   ```

---

### Issue 4: Missing Dependencies
**Console Message:** Backend errors about missing modules

**Fix:**
The `package.json` has been updated to include:
- ✅ `mammoth` - for DOCX files
- ✅ `axios` - for API calls
- ✅ `form-data` - for multipart uploads

Make sure you:
1. Committed and pushed the updated `package.json`
2. Redeployed on Railway (it auto-installs dependencies)
3. Waited for deployment to complete

---

### Issue 5: CORS Error
**Console Message:** `Access to XMLHttpRequest blocked by CORS`

**Fix:**
This is already configured in `server.js`. If still happening:
1. Check backend is accepting requests from your domain
2. Check `CORS` config includes your frontend URL

---

## How to Debug Properly

### Step 1: Open Browser DevTools
Press `F12` and go to **Console**

### Step 2: Upload a file and generate flashcards
Watch the `[v0]` messages in order:
1. `[v0] Starting flashcard generation...`
2. `[v0] Files to upload: X`
3. `[v0] Added file: ...`
4. `[v0] Sending request to backend...`
5. `[v0] Response status: 200` ← Should be 200, not 500
6. `[v0] Received X flashcards` ← Success!

### Step 3: If it fails, note the error message
Share the exact error with your team:
- What was the response status? (200, 401, 500, etc)
- What error message is shown?
- Are `[v0]` logs appearing?

---

## Quick Checklist Before Testing

- [ ] Updated `package.json` with dependencies
- [ ] Committed changes to git
- [ ] Redeployed backend on Railway
- [ ] OPENAI_API_KEY set in Railway Variables
- [ ] Backend URL in `flashcards.js` is correct
- [ ] Backend is running (check Railway dashboard)

---

## Need More Help?

1. **Check Railway Logs:**
   - Go to Railway → Your Project → Logs
   - Look for `[v0]` messages and errors

2. **Test the backend directly:**
   - Use `backend/calender/test-flashcards.js`
   - This sends a request directly without frontend overhead

3. **Verify API Key works:**
   - Go to https://platform.openai.com/account/api-keys
   - Check if your key is active and not expired
