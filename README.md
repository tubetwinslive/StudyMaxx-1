# StudyMaxx AI

StudyMaxx AI is an AI-powered educational platform that helps students learn smarter through an interactive AI assistant.  
The platform includes secure authentication, AI chat, voice mode, and study material uploads.

---

## Features

- Secure user authentication (Clerk)
- AI-powered chat assistant
- Voice interaction mode
- Flashcard and Quizz generation
- Upload and analyze study materials (PDF/DOCX)
- Cloud-hosted backend

---

## Tech Stack

**Frontend**
- HTML
- CSS
- JavaScript
- React

**Backend**
- Node.js
- Express.js
- MongoDB
- Mongoose

**Other Tools**
- OpenAI API
- Clerk Authentication
- Multer (file uploads)
- Cloudflare (frontend deployment)
- Railway (backend deployment)

---

##  Setup Instructions

1. Clone the repository:
   ```bash
   git clone https://github.com/your-username/studymaxx.git
   
2. Install dependencies:
   ```bash
   npm install
   
4. Create a .env file and add:
   ```bash
   OPENAI_API_KEY=your_openai_key
   MONGO_URI=your_mongo_uri
   CLERK_SECRET_KEY=your_clerk_secret_key
   CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key

6. Start the server
   ```bash
   npm start
