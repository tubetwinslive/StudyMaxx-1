const urlParams = new URLSearchParams(window.location.search);
const chatId = (urlParams.get("chatId") || "default").trim();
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
        stream.getTracks().forEach(t => t.stop());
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
    // Add smooth animation when status changes
    voiceStatus.style.opacity = "0";
    voiceStatus.style.transform = "scale(0.95)";

    setTimeout(() => {
        voiceStatus.textContent = text;
        voiceStatus.style.opacity = "0.9";
        voiceStatus.style.transform = "scale(1)";
    }, 100);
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
        // show the error code in UI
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
                setStatus("❌ No speech detected. Press Start and speak clearly.");
                return;
            }

            setStatus(`👤 You: "${userText}"`);
            setOrbSpeaking(true);

            setTimeout(async () => {
                try {
                    setStatus("Thinking…");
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
            "Authorization": `Bearer ${token}` //
        },
        body: JSON.stringify({
            message: userText,
            chatId // links voice to the same chat + uploaded materials
        })
    });

    // Helpful debug if backend fails
    if (!res.ok) {
        const text = await res.text().catch(() => "");
        console.error("Chat failed:", res.status, text);
        throw new Error(`Chat failed: ${res.status}`);
    }

    const data = await res.json();

    return (data.response || "").trim();
}

// ----- Backend: TTS  -----
async function speakViaOpenAITTS(text) {
    const token = await window.Clerk.session.getToken();

    const res = await fetch(`${API_BASE}/api/tts`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ text })
    });


    if (!res.ok) {
        const t = await res.text().catch(() => "");
        console.error("TTS failed:", res.status, t);
        throw new Error(`TTS failed: ${res.status}`);
    }

    const blob = await res.blob();
    const url = URL.createObjectURL(blob);

    // stop any previous audio
    if (currentAudio) {
        currentAudio.pause();
        currentAudio = null;
    }

    currentAudio = new Audio(url);

    return new Promise((resolve, reject) => {
        currentAudio.onended = () => resolve();
        currentAudio.onerror = (e) => reject(e);
        currentAudio.play().catch(reject);
    });
}

function textContainsSinhala(text = "") {
    return /[\u0D80-\u0DFF]/.test(String(text || ""));
}

function pickBestVoiceForLang(targetLang) {
    const voices = speechSynthesis.getVoices?.() || [];
    if (!voices.length) return null;

    // Exact match first
    let v = voices.find(x =>
        (x.lang || "").toLowerCase() === targetLang.toLowerCase()
    );
    if (v) return v;

    // Prefix match (si-LK → si)
    const prefix = targetLang.split("-")[0].toLowerCase();
    v = voices.find(x =>
        (x.lang || "").toLowerCase().startsWith(prefix)
    );

    return v || null;
}

// ----- Browser TTS fallback -----
function speakViaBrowserTTS(text) {
    return new Promise((resolve) => {
        speechSynthesis.cancel();

        const u = new SpeechSynthesisUtterance(text);

        const wantSi = textContainsSinhala(text);
        u.lang = wantSi ? "si-LK" : "en-US";

        const chosenVoice = pickBestVoiceForLang(u.lang);
        if (chosenVoice) u.voice = chosenVoice;

        u.rate = 1;
        u.pitch = 1;

        u.onend = () => resolve();
        u.onerror = () => resolve();

        speechSynthesis.speak(u);
    });
}

// Try OpenAI TTS first; if endpoint not there or fails, fallback to browser TTS
async function speakWithBestAvailableTTS(text) {
    setOrbSpeaking(true);

    try {
        await speakViaOpenAITTS(text);
    } catch (e) {
        console.warn("OpenAI TTS not available, using browser TTS.", e);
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
    window.location.href = `chat.html?chatId=${encodeURIComponent(chatId)}`;});

stopBtn.addEventListener("click", () => {
    stopEverything();
});

muteBtn.addEventListener("click", () => {
    isMuted = !isMuted;
    muteBtn.classList.toggle("muted", isMuted);
    muteBtn.setAttribute("aria-pressed", isMuted.toString());
    muteLabel.textContent = isMuted ? "Unmute" : "Mute";

    if (isMuted) {
        // stop only TTS, don't stop recognition UI/state
        try { speechSynthesis.cancel(); } catch (_) {}
        if (currentAudio) { currentAudio.pause(); currentAudio = null; }

        setOrbSpeaking(false);
        setStatus("🔇 Muted. AI responses will be text-only.");
    } else {
        setStatus("🔊 Unmuted. Tap Start to begin.");
    }
});

startBtn.addEventListener("click", async () => {
    if (isBusy) return;

    if (!recognition) recognition = initRecognition();
    applyRecognitionLang();
    if (!recognition) return;

    const ok = await ensureMicPermission();
    if (!ok) return;

    await unlockAudio();

    if (currentAudio) {
        currentAudio.pause();
        currentAudio = null;
    }
    speechSynthesis.cancel();

    isBusy = true;
    startBtn.disabled = true;
    startBtn.style.opacity = "0.6";
    setStatus("🎤 Listening… speak now");

    setTimeout(() => {
        try {
            recognition.start();
        } catch (err) {
            console.error("recognition.start failed:", err);
            isBusy = false;
            startBtn.disabled = false;
            startBtn.style.opacity = "1";
            setStatus("❌ Couldn't start mic. Check permissions, then press Start.");
        }
    }, 300);
});

langBtn?.addEventListener("click", () => {
    // Toggle between English and Sinhala
    recogLang = recogLang.toLowerCase().startsWith("si") ? "en-US" : "si-LK";

    // Apply to recognition instance
    applyRecognitionLang();

    setStatus(`🌐 Language: ${recogLang.toLowerCase().startsWith("si") ? "Sinhala" : "English"}`);
});

// Keyboard shortcuts
document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") backBtn.click();
    if (e.key.toLowerCase() === "s") stopBtn.click();
});

window.addEventListener("load", function () {
    const loading = document.getElementById("loadingScreen");
    const content = document.getElementById("appContent");

    // Small delay for smoother UX (optional)
    setTimeout(() => {
        loading.style.opacity = "0";

        setTimeout(() => {
            loading.style.display = "none";
            content.style.display = "block";
        }, 300);
    }, 500);
});