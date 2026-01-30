
// Custom cursor (global)

const dot = document.getElementById("cursor-dot");
const outline = document.getElementById("cursor-outline");

window.addEventListener("mousemove", (e) => {
    dot.style.left = `${e.clientX}px`;
    dot.style.top = `${e.clientY}px`;
    outline.style.left = `${e.clientX}px`;
    outline.style.top = `${e.clientY}px`;
});


// Elements

const voiceOrb = document.getElementById("voiceOrb");
const backBtn = document.getElementById("backBtn");
const stopBtn = document.getElementById("stopBtn");


// Backend connect

const API_BASE = "https://studymaxx-backend-production.up.railway.app";


// Speech Recognition Setup

const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

if (!SpeechRecognition) {
    alert("Your browser does not support voice recognition.");
}

const recognition = new SpeechRecognition();
recognition.continuous = false;
recognition.interimResults = false;
recognition.lang = "en-US"; // change to "si-LK" later

let isListening = false;


// Orb State Helper

function setSpeaking(state) {
    voiceOrb.classList.toggle("speaking", state);
}


// Start Listening

window.addEventListener("load", startListening);

function startListening() {
    if (isListening) return;

    try {
        recognition.start();
        isListening = true;
        setSpeaking(true);
    } catch (err) {
        console.error(err);
    }
}


// Speech Recognition Events

recognition.onresult = async (event) => {
    const userText = event.results[0][0].transcript;
    isListening = false;
    setSpeaking(true); // thinking

    try {
        const response = await fetch(`${API_BASE}/api/chat`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ message: userText })
        });

        const data = await response.json();

        if (data.response) {
            speakText(data.response);
        } else {
            speakText("Sorry, I couldn't understand that.");
        }

    } catch (error) {
        console.error(error);
        speakText("Something went wrong. Please try again.");
    }
};

recognition.onerror = () => {
    isListening = false;
    setSpeaking(false);
};

recognition.onend = () => {
    isListening = false;
};


// OpenAI Text-to-Speech (BACKEND)

async function speakText(text) {
    setSpeaking(true);

    try {
        const res = await fetch(`${API_BASE}/api/tts`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text })
        });

        const audioBlob = await res.blob();
        const audioUrl = URL.createObjectURL(audioBlob);
        const audio = new Audio(audioUrl);

        audio.onended = () => {
            setSpeaking(false);
            startListening(); // continuous conversation
        };

        audio.play();

    } catch (err) {
        console.error(err);
        setSpeaking(false);
    }
}


// Buttons

backBtn.addEventListener("click", () => {
    recognition.stop();
    window.location.href = "chat.html";
});

stopBtn.addEventListener("click", () => {
    recognition.stop();
    setSpeaking(false);
});


// Keyboard Shortcuts

document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") backBtn.click();
    if (e.key.toLowerCase() === "s") stopBtn.click();
});
