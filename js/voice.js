const urlParams = new URLSearchParams(window.location.search);
const chatIdRaw = urlParams.get("chatId");

if (!chatIdRaw) {
    alert("Open Voice Mode from a chat.");
    window.location.href = "chat.html";
}

const chatId = chatIdRaw.trim();
const API_BASE = "https://studymaxx-backend-production.up.railway.app";

// ===============================
// SAFE ELEMENT GETTER
// ===============================
function $(id) { return document.getElementById(id); }

const voiceOrb = $("voiceOrb");
const voiceStatus = $("voiceStatus");
const backBtn = $("backBtn");
const startBtn = $("startBtn");
const stopBtn = $("stopBtn");
const muteBtn = $("muteBtn");
const muteLabel = $("muteLabel");
const loadingScreen = $("loadingScreen");
const appContent = $("appContent");

// ===============================
// STATE
// ===============================
let currentSessionId = null;
let currentAudio = null;
let isMuted = false;
let isBusy = false;

// ===============================
// UI HELPERS
// ===============================
function setStatus(text) {
    if (voiceStatus) voiceStatus.textContent = text;
}

function setOrb(state) {
    if (!voiceOrb) return;
    voiceOrb.classList.remove("idle", "listening", "thinking", "speaking");
    voiceOrb.classList.add(state);
}

function stopAudio() {
    if (currentAudio) {
        currentAudio.pause();
        currentAudio.src = "";
        currentAudio = null;
    }
    try { speechSynthesis.cancel(); } catch (_) {}
}

function hardStop() {
    currentSessionId = null;
    stopAudio();
    isBusy = false;
    if (startBtn) startBtn.disabled = false;
    setOrb("idle");
    setStatus("⏹️ Stopped.");
}

// ===============================
// MIC PERMISSION
// ===============================
async function ensureMicPermission() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach(t => t.stop());
        return true;
    } catch {
        setStatus("Microphone blocked. Allow access.");
        return false;
    }
}

// ===============================
// SILENCE RECORDING
// ===============================
async function recordWithSilence(maxDuration = 15000, silenceMs = 1200) {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const recorder = new MediaRecorder(stream);

    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 2048;
    source.connect(analyser);

    const data = new Uint8Array(analyser.fftSize);
    const chunks = [];

    let silenceStart = null;
    const startTime = Date.now();

    recorder.ondataavailable = e => {
        if (e.data.size > 0) chunks.push(e.data);
    };

    const stopPromise = new Promise(resolve => {
        recorder.onstop = () => {
            stream.getTracks().forEach(t => t.stop());
            ctx.close();
            resolve(new Blob(chunks, { type: "audio/webm" }));
        };
    });

    recorder.start();

    function detect() {
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) {
            const val = (data[i] - 128) / 128;
            sum += val * val;
        }
        const volume = Math.sqrt(sum / data.length);

        if (volume < 0.02) {
            if (!silenceStart) silenceStart = Date.now();
            if (Date.now() - silenceStart > silenceMs) recorder.stop();
        } else {
            silenceStart = null;
        }

        if (Date.now() - startTime > maxDuration) recorder.stop();
        if (recorder.state === "recording") requestAnimationFrame(detect);
    }

    requestAnimationFrame(detect);
    return stopPromise;
}

// ===============================
// BACKEND
// ===============================
async function getToken() {
    if (!window.Clerk?.session) throw new Error("Not signed in");
    return await window.Clerk.session.getToken();
}

async function transcribe(blob) {
    const token = await getToken();
    const fd = new FormData();
    fd.append("audio", blob);

    const res = await fetch(`${API_BASE}/api/transcribe`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: fd
    });

    if (!res.ok) throw new Error("Transcription failed");
    const data = await res.json();
    return (data.text || "").trim();
}

async function chat(message, lang = "auto") {
    const token = await getToken();
    const res = await fetch(`${API_BASE}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ message, chatId, lang })
    });
    if (!res.ok) throw new Error("Chat failed");
    const data = await res.json();
    return (data.response || "").trim();
}

async function speak(text, lang = "auto") {
    if (isMuted) return;
    const token = await getToken();

    const res = await fetch(`${API_BASE}/api/tts`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ text, lang })
    });

    if (!res.ok) throw new Error("TTS failed");

    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    stopAudio();

    currentAudio = new Audio(url);
    await new Promise((resolve, reject) => {
        currentAudio.onended = () => { URL.revokeObjectURL(url); resolve(); };
        currentAudio.onerror = reject;
        currentAudio.play().catch(reject);
    });
}

// ===============================
// MAIN FLOW
// ===============================
if (startBtn) {
    startBtn.addEventListener("click", async () => {
        if (isBusy) return;
        if (!(await ensureMicPermission())) return;

        hardStop();
        const sessionId = crypto.randomUUID();
        currentSessionId = sessionId;
        isBusy = true;
        startBtn.disabled = true;

        try {
            setOrb("listening");
            setStatus("🎤 Listening...");

            const audioBlob = await recordWithSilence();
            if (currentSessionId !== sessionId) return;

            setOrb("thinking");
            setStatus("📝 Transcribing...");
            const userText = await transcribe(audioBlob);
            if (!userText) throw new Error("No speech detected");

            setStatus(`👤 ${userText}`);
            setOrb("thinking");

            const aiText = await chat(userText, "auto");
            if (!aiText) throw new Error("No AI response");

            setOrb("speaking");
            setStatus("🔊 Speaking...");
            await speak(aiText, "auto");

            setOrb("idle");
            setStatus("✨ Ready!");
        } catch (err) {
            if (currentSessionId === sessionId) {
                console.error(err);
                setOrb("idle");
                setStatus("❌ Try speaking clearly.");
            }
        } finally {
            if (currentSessionId === sessionId) {
                isBusy = false;
                startBtn.disabled = false;
            }
        }
    });
}

// ===============================
// CONTROLS
// ===============================
if (stopBtn) stopBtn.addEventListener("click", hardStop);

if (backBtn) {
    backBtn.addEventListener("click", () => {
        hardStop();
        window.location.href = `chat.html?chatId=${chatId}`;
    });
}

if (muteBtn) {
    muteBtn.addEventListener("click", () => {
        isMuted = !isMuted;
        if (muteLabel) muteLabel.textContent = isMuted ? "Unmute" : "Mute";
        if (isMuted) stopAudio();
    });
}

// ===============================
// SAFE LOADING SCREEN
// ===============================
window.addEventListener("load", async () => {
    if (loadingScreen) loadingScreen.style.opacity = "0";
    if (appContent) appContent.style.display = "block";

    // Clerk load and session check
    try {
        await Clerk.load();
        if (!Clerk.user) {
            alert("Please sign in first");
            window.location.href = "index.html";
        }
    } catch (err) {
        console.error("Clerk load failed", err);
        alert("Error loading authentication.");
        window.location.href = "index.html";
    }

    setTimeout(() => {
        if (loadingScreen) loadingScreen.style.display = "none";
    }, 300);
});

// ===============================
// KEYBOARD SHORTCUTS
// ===============================
window.addEventListener("keydown", e => {
    if (e.key === "S" || e.key === "s") stopBtn.click();
    if (e.key === "Escape") backBtn.click();
});