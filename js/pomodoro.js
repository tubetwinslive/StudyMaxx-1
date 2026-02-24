const dot = document.querySelector(".cursor-dot");
const outline = document.querySelector(".cursor-outline");

window.addEventListener("mousemove", (e) => {
    if (!dot || !outline) return;
    const x = e.clientX;
    const y = e.clientY;
    dot.style.left = `${x}px`;
    dot.style.top = `${y}px`;
    outline.style.left = `${x}px`;
    outline.style.top = `${y}px`;
});

// DOM Elements
const minutesDisplay = document.getElementById('minutes');
const secondsDisplay = document.getElementById('seconds');
const timerLabel = document.getElementById('timerLabel');
const startBtn = document.getElementById('startBtn');
const pauseBtn = document.getElementById('pauseBtn');
const resetBtn = document.getElementById('resetBtn');
const presetButtons = document.querySelectorAll('.preset-btn');
const customMinutes = document.getElementById('customMinutes');
const customSeconds = document.getElementById('customSeconds');
const setCustomBtn = document.getElementById('setCustomBtn');
const progressCircle = document.querySelector('.progress-ring-circle');
const sessionCount = document.getElementById("sessionCount");
const sessionResetBtn = document.getElementById("session-reset");

// Timer variables
let timerInterval;
let totalSeconds = 25 * 60;
let remainingSeconds = totalSeconds;
let isRunning = false;

// Session counter
let sessions = 0;

// Progress ring circumference calculation
const radius = 140;
const circumference = 2 * Math.PI * radius;

// Set up progress ring
if (progressCircle) {
    progressCircle.style.strokeDasharray = `${circumference}`;
    progressCircle.style.strokeDashoffset = "0";
}

// ---- API ----
const API_BASE = "https://studymaxx-backend-production.up.railway.app"; // change if needed

async function ensureClerkReady() {
    // Wait up to 5s for Clerk script to be available (production race-condition fix)
    const start = Date.now();
    while (!window.Clerk && (Date.now() - start) < 5000) {
        await new Promise(r => setTimeout(r, 50));
    }

    if (!window.Clerk) throw new Error("Clerk not loaded");

    if (!window.Clerk.loaded) {
        await window.Clerk.load();
    }

    if (!window.Clerk.session) {
        throw new Error("No active Clerk session");
    }
}

async function getClerkToken() {
    await ensureClerkReady();
    return await window.Clerk.session.getToken();
}

async function apiFetch(path, options = {}) {
    const token = await getClerkToken();
    const res = await fetch(`${API_BASE}${path}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...(options.headers || {}),
            "Authorization": `Bearer ${token}`,
        },
    });
    if (!res.ok) {
        const txt = await res.text().catch(() => "");
        throw new Error(`API ${res.status}: ${txt}`);
    }
    return res.json();
}

async function loadSessionCount() {
    try {
        const data = await apiFetch("/api/sessions", { method: "GET" });
        sessions = Number(data.sessions || 0);
        if (sessionCount) sessionCount.textContent = sessions;
    } catch (e) {
        console.warn("Failed to load pomodoro sessions:", e);
    }
}

// Update timer display
function updateDisplay() {
    const minutes = Math.floor(remainingSeconds / 60);
    const seconds = remainingSeconds % 60;

    if (minutesDisplay) minutesDisplay.textContent = minutes.toString().padStart(2, '0');
    if (secondsDisplay) secondsDisplay.textContent = seconds.toString().padStart(2, '0');
}

// Update progress ring
function updateProgress() {
    if (!progressCircle) return;
    const progress = remainingSeconds / totalSeconds;
    const offset = circumference * (1 - progress);
    progressCircle.style.strokeDashoffset = offset;
}

// Start timer
function startTimer() {
    if (isRunning) return;

    isRunning = true;
    if (startBtn) startBtn.disabled = true;
    if (pauseBtn) pauseBtn.disabled = false;

    timerInterval = setInterval(() => {
        remainingSeconds--;

        if (remainingSeconds <= 0) {
            completeTimer();
        } else {
            updateDisplay();
            updateProgress();
        }
    }, 1000);
}

// Pause timer
function pauseTimer() {
    if (!isRunning) return;

    isRunning = false;
    if (startBtn) startBtn.disabled = false;
    if (pauseBtn) pauseBtn.disabled = true;

    clearInterval(timerInterval);
}

// Reset timer
function resetTimer() {
    pauseTimer();
    remainingSeconds = totalSeconds;
    updateDisplay();
    updateProgress();
}

// Set timer duration
function setTimer(minutes, seconds = 0, label = 'FOCUS TIME') {
    pauseTimer();
    totalSeconds = (minutes * 60) + seconds;
    remainingSeconds = totalSeconds;

    if (timerLabel) timerLabel.textContent = label;
    updateDisplay();
    updateProgress();

    // Update active preset button
    presetButtons.forEach(btn => btn.classList.remove('active'));
}

// Handle preset button clicks
presetButtons.forEach(button => {
    button.addEventListener('click', () => {
        const minutes = parseInt(button.dataset.minutes);
        const label = button.dataset.label;
        setTimer(minutes, 0, label);

        button.classList.add('active');

        if (customMinutes) customMinutes.value = minutes;
        if (customSeconds) customSeconds.value = 0;
    });
});

// Handle custom time setting
if (setCustomBtn) {
    setCustomBtn.addEventListener('click', () => {
        let minutes = parseInt(customMinutes.value) || 0;
        let seconds = parseInt(customSeconds.value) || 0;

        minutes = Math.max(0, Math.min(999, minutes));
        seconds = Math.max(0, Math.min(59, seconds));

        if (customMinutes) customMinutes.value = minutes;
        if (customSeconds) customSeconds.value = seconds;

        setTimer(minutes, seconds, 'CUSTOM TIMER');
    });
}

// Timer completion
async function completeTimer() {
    console.log("Timer completed");

    pauseTimer();

    remainingSeconds = 0;
    updateDisplay();
    updateProgress();

    playNotificationSound(); // beep immediately

    //  increment in DB
    try {
        const data = await apiFetch("/api/sessions/increment", { method: "POST" });
        sessions = Number(data.sessions || (sessions + 1));
        if (sessionCount) sessionCount.textContent = sessions;
    } catch (e) {
        sessions++;
        if (sessionCount) sessionCount.textContent = sessions;
        console.warn("Failed to increment session in DB, used local fallback:", e);
    }

    // Flash effect
    document.body.classList.add('timer-complete');
    setTimeout(() => {
        document.body.classList.remove('timer-complete');
        resetTimer();
    }, 3000);
}

// Play notification sound
function playNotificationSound() {
    const audio = new Audio('sounds/notification.mp3');
    audio.play().catch(err => console.log('Audio play failed:', err));
}

// Event listeners
if (startBtn) startBtn.addEventListener('click', startTimer);
if (pauseBtn) pauseBtn.addEventListener('click', pauseTimer);
if (resetBtn) resetBtn.addEventListener('click', resetTimer);

// Reset sessions (DB)
if (sessionResetBtn) {
    sessionResetBtn.addEventListener("click", async () => {
        try {
            const data = await apiFetch("/api/sessions/reset", { method: "PUT" });
            sessions = Number(data.sessions || 0);
            if (sessionCount) sessionCount.textContent = sessions;
        } catch (e) {
            sessions = 0;
            if (sessionCount) sessionCount.textContent = sessions;
            console.warn("Failed to reset DB sessions, used local fallback:", e);
        }
    });
}

// Initialize UI immediately
updateDisplay();
updateProgress();

//  Load sessions when page is ready + Clerk is ready
window.addEventListener("load", async () => {
    try {
        await ensureClerkReady();
        await loadSessionCount();
    } catch (e) {
        console.warn("Pomodoro init failed:", e);
    }
});

// Theme toggle
const themeToggle = document.getElementById('theme-toggle');
if (themeToggle) {
    themeToggle.addEventListener('click', () => {
        const body = document.body;
        const currentTheme = body.getAttribute('data-theme') || 'dark';
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        body.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
    });
}

// Loading screen
window.addEventListener("load", function () {
    const loading = document.getElementById("loadingScreen");
    const content = document.getElementById("appContent");

    if (!loading) return;

    setTimeout(() => {
        loading.style.opacity = "0";

        setTimeout(() => {
            loading.style.display = "none";
            if (content) content.style.display = "block";
        }, 300);
    }, 500);
});