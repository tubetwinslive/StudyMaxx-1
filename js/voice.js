const urlParams = new URLSearchParams(window.location.search);

// Prevent "default" chat confusion (voice must be opened from a chat)
const chatIdRaw = urlParams.get("chatId");
if (!chatIdRaw) {
    alert("Open Voice Mode from a chat.");
    window.location.href = "chat.html";
}
const chatId = chatIdRaw.trim();
console.log("Voice Mode chatId:", chatId);

// RAILWAY URL
const API_BASE = "https://studymaxx-backend-production.up.railway.app";

// ----- Cursor (from global) -----
const dot = document.getElementById("cursor-dot");
const outline = document.getElementById("cursor-outline");

window.addEventListener("mousemove", (e) => {
    const x = e.clientX;
    const y = e.clientY;
    dot.style.left = `${x}px`;
    dot.style.top = `${y}px`;
    outline.style.left = `${x}px`;
    outline.style.top = `${y}px`;
});

// ----- Elements -----
const voiceOrb = document.getElementById("voiceOrb");
const voiceStatus = document.getElementById("voiceStatus");

const backBtn = document.getElementById("backBtn");
const startBtn = document.getElementById("startBtn");
const stopBtn = document.getElementById("stopBtn");
const langBtn = document.getElementById("langBtn");

const muteBtn = document.getElementById("muteBtn");
const muteLabel = document.getElementById("muteLabel");

// ----- State -----
let isMuted = false;
let isBusy = false; // prevents double loops
let currentAudio = null;
let recogLang = "en-US"; // default language for recognition

// ----- Audio unlock -----
let audioUnlocked = false;

async function unlockAudio() {
    if (audioUnlocked) return;

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    try {
        const ctx = new AudioCtx();
        await ctx.resume();
        audioUnlocked = true;
    } catch (err) {
        console.warn("Audio unlock failed:", err);
    }
}

async function ensureMicPermission() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((t) => t.stop());
        return true;
    } catch (err) {
        console.error("getUserMedia blocked:", err);
        setStatus("Microphone blocked. Allow mic permission (lock icon) then reload.");
        return false;
    }
}

// ----- Orb helpers -----
function setOrbSpeaking(on) {
    voiceOrb.classList.toggle("speaking", !!on);
}

function setStatus(text) {
    voiceStatus.style.opacity = "0";
    voiceStatus.style.transform = "scale(0.95)";

    setTimeout(() => {
        voiceStatus.textContent = text;
        voiceStatus.style.opacity = "0.9";
        voiceStatus.style.transform = "scale(1)";
    }, 100);
}

// ----- Sinhala detection for TTS routing -----
function textContainsSinhala(text = "") {
    return /[\u0D80-\u0DFF]/.test(String(text || ""));
}

// ----- Speech Recognition -----
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition = null;

function applyRecognitionLang() {
    if (recognition) recognition.lang = recogLang;

    if (langBtn) {
        const isSi = recogLang.toLowerCase().startsWith("si");
        langBtn.textContent = isSi ? "සිංහල" : "EN";
        langBtn.setAttribute("aria-pressed", isSi ? "true" : "false");
    }
}

function initRecognition() {
    if (!SpeechRecognition) {
        setStatus("Voice recognition is not supported in this browser. Try Chrome.");
        return null;
    }

    const r = new SpeechRecognition();
    r.continuous = false;
    r.interimResults = false;
    r.lang = recogLang;

    r.onstart = () => {
        setOrbSpeaking(true);
        setStatus("🎤 Listening… speak now");
    };

    r.onerror = (e) => {
        console.error("SpeechRecognition error:", e);

        const code = e.error || "unknown";
        setStatus(`❌ Voice error: ${code}. Press Start and speak immediately.`);

        if (code === "no-speech") {
            setStatus("🔇 No speech detected. Press Start and speak clearly (louder).");
        }
        if (code === "not-allowed" || code === "service-not-allowed") {
            setStatus("🔒 Mic blocked. Click the lock icon → Microphone: Allow → reload.");
        }
        if (code === "network") {
            setStatus("🌐 Speech service network error. Disable VPN/adblock and try again.");
        }

        setOrbSpeaking(false);
        isBusy = false;
        startBtn.disabled = false;
        startBtn.style.opacity = "1";
    };

    r.onend = () => {
        setOrbSpeaking(false);
    };

    r.onresult = async (event) => {
        try {
            const userText = event.results?.[0]?.[0]?.transcript?.trim();
            if (!userText) {
                isBusy = false;
                startBtn.disabled = false;
                startBtn.style.opacity = "1";
                setStatus("❌ No speech detected. Press Start and speak clearly.");
                return;
            }

            setStatus(`👤 You: "${userText}"`);
            setOrbSpeaking(true);

            setTimeout(async () => {
                try {
                    setStatus("🤔 Thinking…");

                    const aiText = await sendToChat(userText);

                    if (!aiText) {
                        isBusy = false;
                        setOrbSpeaking(false);
                        setStatus("❌ No response received. Press Start to try again.");
                        startBtn.disabled = false;
                        startBtn.style.opacity = "1";
                        return;
                    }

                    if (isMuted) {
                        isBusy = false;
                        setOrbSpeaking(false);
                        setStatus(`🔇 AI (text only): ${aiText}`);
                        startBtn.disabled = false;
                        startBtn.style.opacity = "1";
                        return;
                    }

                    setStatus("🔊 Speaking…");
                    await speakWithBestAvailableTTS(aiText);

                    isBusy = false;
                    startBtn.disabled = false;
                    startBtn.style.opacity = "1";
                    setStatus("✨ Ready! Tap Start to speak again");
                    setOrbSpeaking(false);
                } catch (err) {
                    console.error(err);
                    isBusy = false;
                    startBtn.disabled = false;
                    startBtn.style.opacity = "1";
                    setOrbSpeaking(false);
                    setStatus("⚠️ Something went wrong. Press Start to try again.");
                }
            }, 200);
        } catch (err) {
            console.error(err);
            isBusy = false;
            startBtn.disabled = false;
            startBtn.style.opacity = "1";
            setOrbSpeaking(false);
            setStatus("⚠️ Something went wrong. Press Start to try again.");
        }
    };

    return r;
}

// ----- Backend: chat -----
async function sendToChat(userText) {
    if (!window.Clerk?.session) {
        setStatus("Please sign in first.");
        throw new Error("Not signed in");
    }

    const token = await window.Clerk.session.getToken();

    const res = await fetch(`${API_BASE}/api/chat`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
            message: userText,
            chatId, // links voice to same chat + uploaded materials
        }),
    });

    if (!res.ok) {
        const text = await res.text().catch(() => "");
        console.error("Chat failed:", res.status, text);
        throw new Error(`Chat failed: ${res.status}`);
    }

    const data = await res.json();
    return (data.response || "").trim();
}

// ----- Chunking (makes voice sound better) -----
function splitIntoChunks(text, maxLen = 280) {
    const s = String(text || "").replace(/\s+/g, " ").trim();
    if (s.length <= maxLen) return [s];

    const sentences = s.split(/(?<=[.!?])\s+/);
    const chunks = [];
    let cur = "";

    for (const sent of sentences) {
        const next = (cur ? cur + " " : "") + sent;
        if (next.length <= maxLen) {
            cur = next;
        } else {
            if (cur) chunks.push(cur);
            cur = sent;
        }
    }
    if (cur) chunks.push(cur);

    return chunks;
}

// ----- Backend: OpenAI TTS -----
async function speakViaOpenAITTS(text) {
    const token = await window.Clerk.session.getToken();

    const chunks = splitIntoChunks(text, 280);

    for (const chunk of chunks) {
        const res = await fetch(`${API_BASE}/api/tts`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ text: chunk }),
        });

        if (!res.ok) {
            const t = await res.text().catch(() => "");
            console.error("TTS failed:", res.status, t);
            throw new Error(`TTS failed: ${res.status}`);
        }

        const blob = await res.blob();
        const url = URL.createObjectURL(blob);

        if (currentAudio) {
            currentAudio.pause();
            currentAudio = null;
        }

        currentAudio = new Audio(url);

        await new Promise((resolve, reject) => {
            currentAudio.onended = resolve;
            currentAudio.onerror = reject;
            currentAudio.play().catch(reject);
        });
    }
}


// ----- Record audio once (for reliable Sinhala detection) -----
async function recordOnce(ms = 6000) {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const rec = new MediaRecorder(stream);
    const chunks = [];

    rec.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    const done = new Promise((resolve) => {
        rec.onstop = () => {
            stream.getTracks().forEach((t) => t.stop());
            resolve(new Blob(chunks, { type: rec.mimeType || "audio/webm" }));
        };
    });

    rec.start();
    await new Promise((r) => setTimeout(r, ms));
    rec.stop();

    return done;
}

async function transcribeViaBackend(audioBlob) {
    if (!window.Clerk?.session) throw new Error("Not signed in");
    const token = await window.Clerk.session.getToken();

    const fd = new FormData();
    fd.append("audio", audioBlob, "speech.webm");

    const res = await fetch(`${API_BASE}/api/transcribe`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
    });

    if (!res.ok) {
        const t = await res.text().catch(() => "");
        console.error("Transcribe failed:", res.status, t);
        throw new Error(`Transcribe failed: ${res.status}`);
    }

    const data = await res.json();
    return (data.text || "").trim();
}

// ----- Browser TTS fallback (English only recommended) -----
function speakViaBrowserTTS(text) {
    return new Promise((resolve) => {
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = "en-US";
        u.rate = 1;
        u.pitch = 1;
        u.onend = resolve;
        u.onerror = resolve;
        speechSynthesis.speak(u);
    });
}

// Try OpenAI TTS first; if fails: English can fallback, Sinhala should NOT fallback
async function speakWithBestAvailableTTS(text) {
    setOrbSpeaking(true);

    const isSi = textContainsSinhala(text);

    try {
        await speakViaOpenAITTS(text);
    } catch (e) {
        console.warn("OpenAI TTS failed.", e);

        if (isSi) {
            // Sinhala browser voices are usually bad -> don't fallback
            setStatus("❌ Sinhala voice failed (OpenAI TTS). Try again.");
            throw e;
        }

        setStatus("⚠️ OpenAI TTS failed — using browser voice");
        await speakViaBrowserTTS(text);
    } finally {
        setOrbSpeaking(false);
    }
}

// ----- Controls -----
function stopEverything() {
    try {
        if (recognition) recognition.stop();
    } catch (_) {}

    try {
        speechSynthesis.cancel();
    } catch (_) {}

    if (currentAudio) {
        currentAudio.pause();
        currentAudio = null;
    }

    setOrbSpeaking(false);
    isBusy = false;
    startBtn.disabled = false;
    startBtn.style.opacity = "1";
    setStatus("⏹️ Stopped. Tap Start to begin.");
}

backBtn.addEventListener("click", () => {
    stopEverything();
    window.location.href = `chat.html?chatId=${encodeURIComponent(chatId)}`;
});

stopBtn.addEventListener("click", () => {
    stopEverything();
});

muteBtn.addEventListener("click", () => {
    isMuted = !isMuted;
    muteBtn.classList.toggle("muted", isMuted);
    muteBtn.setAttribute("aria-pressed", isMuted.toString());
    muteLabel.textContent = isMuted ? "Unmute" : "Mute";

    if (isMuted) {
        try {
            speechSynthesis.cancel();
        } catch (_) {}
        if (currentAudio) {
            currentAudio.pause();
            currentAudio = null;
        }
        setOrbSpeaking(false);
        setStatus("🔇 Muted. AI responses will be text-only.");
    } else {
        setStatus("🔊 Unmuted. Tap Start to begin.");
    }
});

startBtn.addEventListener("click", async () => {
    if (isBusy) return;

    const ok = await ensureMicPermission();
    if (!ok) return;

    await unlockAudio();

    // Stop any existing audio
    if (currentAudio) {
        currentAudio.pause();
        currentAudio = null;
    }
    try { speechSynthesis.cancel(); } catch (_) {}

    isBusy = true;
    startBtn.disabled = true;
    startBtn.style.opacity = "0.6";
    setOrbSpeaking(true);
    setStatus("🎤 Listening… speak now");

    try {
        // RECORD AUDIO (6 seconds)
        const audioBlob = await recordOnce(6000);

        setStatus("📝 Detecting language…");
        const userText = await transcribeViaBackend(audioBlob);

        if (!userText) {
            throw new Error("No speech detected");
        }

        setStatus(`👤 You: "${userText}"`);
        setStatus("🤔 Thinking…");

        const aiText = await sendToChat(userText);
        if (!aiText) throw new Error("Empty AI response");

        if (isMuted) {
            setStatus(`🔇 AI (text only): ${aiText}`);
        } else {
            setStatus("🔊 Speaking…");
            await speakWithBestAvailableTTS(aiText);
            setStatus("✨ Ready! Tap Start to speak again");
        }
    } catch (err) {
        console.error(err);
        setStatus("❌ Couldn't detect speech clearly. Speak closer and try again.");
    } finally {
        isBusy = false;
        startBtn.disabled = false;
        startBtn.style.opacity = "1";
        setOrbSpeaking(false);
    }
});

langBtn?.addEventListener("click", () => {
    recogLang = recogLang.toLowerCase().startsWith("si") ? "en-US" : "si-LK";
    applyRecognitionLang();
    setStatus(
        `🌐 Language: ${recogLang.toLowerCase().startsWith("si") ? "Sinhala" : "English"}`
    );
});

// Keyboard shortcuts
document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") backBtn.click();
    if (e.key.toLowerCase() === "s") stopBtn.click();
});

// Loading screen
window.addEventListener("load", function () {
    const loading = document.getElementById("loadingScreen");
    const content = document.getElementById("appContent");

    setTimeout(() => {
        loading.style.opacity = "0";

        setTimeout(() => {
            loading.style.display = "none";
            content.style.display = "block";
        }, 300);
    }, 500);
});