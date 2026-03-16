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
const langBtn = $("langBtn");
const loadingScreen = $("loadingScreen");
const appContent = $("appContent");

// ===============================
// STATE
// ===============================
let currentSessionId = null;
let currentAudio = null;
let isMuted = false;
let isBusy = false;

// language mode: "en" | "si"
let currentLang = localStorage.getItem("voice_lang") || "en";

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
    setStatus(currentLang === "si" ? "⏹️ නවතා ඇත." : "⏹️ Stopped.");
}

function updateLangUI() {
    if (!langBtn) return;

    const isSinhala = currentLang === "si";
    langBtn.textContent = isSinhala ? "සි" : "EN";
    langBtn.setAttribute("aria-pressed", String(isSinhala));
    langBtn.title = isSinhala ? "Switch to English" : "සිංහලට මාරු වන්න";

    if (!isBusy) {
        setStatus(isSinhala ? "ආරම්භ කිරීමට Start ඔබන්න" : "Tap Start to begin");
    }
}

function toggleLanguage() {
    if (isBusy) return;
    currentLang = currentLang === "en" ? "si" : "en";
    localStorage.setItem("voice_lang", currentLang);
    updateLangUI();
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
        setStatus(currentLang === "si"
            ? "මයික්‍රෆෝනයට අවසර දෙන්න."
            : "Microphone blocked. Allow access.");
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
    let stopped = false;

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

    function safeStop() {
        if (stopped) return;
        stopped = true;
        if (recorder.state === "recording") recorder.stop();
    }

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
            if (Date.now() - silenceStart > silenceMs) safeStop();
        } else {
            silenceStart = null;
        }

        if (Date.now() - startTime > maxDuration) safeStop();
        if (recorder.state === "recording") requestAnimationFrame(detect);
    }

    requestAnimationFrame(detect);
    return stopPromise;
}

// ===============================
// BACKEND
// ===============================
async function getToken() {
    await window.__clerkScriptLoaded;

    if (!window.Clerk?.loaded) {
        await Clerk.load();
    }

    if (!window.Clerk?.session) {
        throw new Error("Not signed in");
    }

    return await window.Clerk.session.getToken();
}

async function transcribe(blob, lang = "en") {
    const token = await getToken();
    const fd = new FormData();
    fd.append("audio", blob);
    fd.append("lang", lang);

    const res = await fetch(`${API_BASE}/api/transcribe`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: fd
    });

    if (!res.ok) throw new Error("Transcription failed");
    const data = await res.json();
    return (data.text || "").trim();
}

async function chat(message, lang = "en") {
    const token = await getToken();
    const res = await fetch(`${API_BASE}/api/chat`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ message, chatId, lang })
    });

    if (!res.ok) throw new Error("Chat failed");
    const data = await res.json();
    return (data.response || "").trim();
}

async function speak(text, lang = "en") {
    if (isMuted) return;
    const token = await getToken();

    const res = await fetch(`${API_BASE}/api/tts`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ text, lang })
    });

    if (!res.ok) throw new Error("TTS failed");

    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    stopAudio();

    currentAudio = new Audio(url);
    await new Promise((resolve, reject) => {
        currentAudio.onended = () => {
            URL.revokeObjectURL(url);
            resolve();
        };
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
            setStatus(currentLang === "si" ? "🎤 අසමින්..." : "🎤 Listening...");

            const audioBlob = await recordWithSilence();
            if (currentSessionId !== sessionId) return;

            setOrb("thinking");
            setStatus(currentLang === "si" ? "📝 වචන හඳුනාගනිමින්..." : "📝 Transcribing...");
            const userText = await transcribe(audioBlob, currentLang);

            if (!userText) {
                throw new Error("No speech detected");
            }

            setStatus(`👤 ${userText}`);
            setOrb("thinking");

            const aiText = await chat(userText, currentLang);
            if (!aiText) throw new Error("No AI response");

            setOrb("speaking");
            setStatus(currentLang === "si" ? "🔊 කතා කරමින්..." : "🔊 Speaking...");
            await speak(aiText, currentLang);

            setOrb("idle");
            setStatus(currentLang === "si" ? "✨ සූදානම්!" : "✨ Ready!");
        } catch (err) {
            if (currentSessionId === sessionId) {
                console.error(err);
                setOrb("idle");
                setStatus(
                    currentLang === "si"
                        ? "❌ කරුණාකර පැහැදිලිව කතා කරන්න."
                        : "❌ Try speaking clearly."
                );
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
        if (muteBtn) muteBtn.classList.toggle("muted", isMuted);
        if (isMuted) stopAudio();
    });
}

if (langBtn) {
    langBtn.addEventListener("click", toggleLanguage);
}

// ===============================
// SAFE LOADING SCREEN
// ===============================
window.addEventListener("load", async () => {
    if (loadingScreen) loadingScreen.style.opacity = "0";
    if (appContent) appContent.style.display = "block";

    try {
        await window.__clerkScriptLoaded;
        await Clerk.load();

        if (!Clerk.user) {
            alert("Please sign in first");
            window.location.href = "index.html";
            return;
        }
    } catch (err) {
        console.error("Clerk load failed", err);
        alert("Error loading authentication.");
        window.location.href = "index.html";
        return;
    }

    updateLangUI();

    setTimeout(() => {
        if (loadingScreen) loadingScreen.style.display = "none";
    }, 300);
});

const dot = document.getElementById("cursor-dot");
const outline = document.getElementById("cursor-outline");

const interactables = document.querySelectorAll("a, button, .js-3d-card, .how-card");

interactables.forEach((el) => {
    el.addEventListener("mouseenter", () => {
        if (!outline) return;
        outline.style.width = "60px";
        outline.style.height = "60px";
        outline.style.backgroundColor = "rgba(147, 51, 234, 0.1)";
    });

    el.addEventListener("mouseleave", () => {
        if (!outline) return;
        outline.style.width = "40px";
        outline.style.height = "40px";
        outline.style.backgroundColor = "transparent";
    });
});


window.addEventListener("mousemove", (e) => {
    const x = e.clientX;
    const y = e.clientY;

    if (dot) {
        dot.style.left = x + "px";
        dot.style.top = y + "px";
    }

    if (outline) {
        outline.style.left = x + "px";
        outline.style.top = y + "px";
    }
});

// ===============================
// KEYBOARD SHORTCUTS
// ===============================
window.addEventListener("keydown", e => {
    if (e.key === "S" || e.key === "s") stopBtn?.click();
    if (e.key === "Escape") backBtn?.click();
});