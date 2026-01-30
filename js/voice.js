// CURSOR
const dot = document.getElementById("cursor-dot");
const outline = document.getElementById("cursor-outline");

window.addEventListener("mousemove", (e) => {
    dot.style.left = `${e.clientX}px`;
    dot.style.top = `${e.clientY}px`;
    outline.style.left = `${e.clientX}px`;
    outline.style.top = `${e.clientY}px`;
});


//  ELEMENTS
const voiceOrb = document.getElementById("voiceOrb");
const backBtn = document.getElementById("backBtn");
const stopBtn = document.getElementById("stopBtn");

const API_BASE = "https://studymaxx-backend-production.up.railway.app";


//  SPEECH RECOGNITION
const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

if (!SpeechRecognition) {
    alert("Speech recognition not supported");
}

const recognition = new SpeechRecognition();
recognition.continuous = false;
recognition.interimResults = false;
recognition.lang = "en-GB"; // IMPORTANT

let isListening = false;
let userActivated = false;


//  USER GESTURE FIX
document.body.addEventListener("click", () => {
    if (!userActivated) {
        userActivated = true;
        startListening();
    }
}, { once: true });


//  ORB
function setSpeaking(state) {
    voiceOrb.classList.toggle("speaking", state);
}


//  LISTEN
function startListening() {
    if (isListening) return;

    try {
        recognition.start();
        isListening = true;
        setSpeaking(true);
        console.log("Listening...");
    } catch (err) {
        console.error(err);
    }
}


//  SPEECH EVENTS
recognition.onresult = async (event) => {
    const userText = event.results[0][0].transcript;
    console.log("User:", userText);

    isListening = false;
    setSpeaking(true);

    try {
        const res = await fetch(`${API_BASE}/api/chat`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ message: userText })
        });

        const data = await res.json();
        speakText(data.response || "I didn't understand.");

    } catch (err) {
        console.error(err);
        speakText("Something went wrong.");
    }
};

recognition.onerror = () => {
    isListening = false;
    setSpeaking(false);
};

recognition.onend = () => {
    isListening = false;
};


// TEXT TO SPEECH
async function speakText(text) {
    if (!userActivated) return;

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
            startListening();
        };

        audio.play();

    } catch (err) {
        console.error(err);
        setSpeaking(false);
    }
}


// CONTROLS
backBtn.addEventListener("click", () => {
    recognition.stop();
    window.location.href = "chat.html";
});

stopBtn.addEventListener("click", () => {
    recognition.stop();
    setSpeaking(false);
});

document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") backBtn.click();
    if (e.key.toLowerCase() === "s") stopBtn.click();
});
