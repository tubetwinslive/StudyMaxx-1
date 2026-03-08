const minutesDisplay = document.getElementById('minutes');
const secondsDisplay = document.getElementById('seconds');
const timerLabel = document.getElementById('timerLabel');
const startBtn = document.getElementById('startBtn');
const pauseBtn = document.getElementById('pauseBtn');
const resetBtn = document.getElementById('resetBtn');
const presetBtns = document.querySelectorAll('.preset-btn');
const customMinutesInput = document.getElementById('customMinutes');
const customSecondsInput = document.getElementById('customSeconds');
const setCustomBtn = document.getElementById('setCustomBtn');
const sessionCount = document.getElementById('sessionCount');
const progressCircle = document.querySelector('.progress-ring-circle');
const timerCircle = document.querySelector('.timer-circle');
const sessionResetBtn = document.getElementById('session-reset');

let totalSeconds = 25 * 60;
let initialSeconds = 25 * 60;
let remainingSeconds = totalSeconds;
let timerInterval = null;
let isRunning = false;
let sessions = 0;

const circumference = 2 * Math.PI * 90;

if (progressCircle) {
    progressCircle.style.strokeDasharray = String(circumference);
}

const API_BASE = "https://studymaxx-backend-production.up.railway.app";

function sleep(ms) {
    return new Promise((r) => setTimeout(r, ms));
}

async function ensureClerkReady() {
    const start = Date.now();
    while (!window.Clerk && Date.now() - start < 5000) {
        await sleep(50);
    }
    if (!window.Clerk) throw new Error("Clerk not loaded");
    if (!window.Clerk.loaded) await window.Clerk.load();
    if (!window.Clerk.session) throw new Error("No active Clerk session");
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
        if (sessionCount) sessionCount.textContent = String(sessions);
    } catch (e) {
        console.warn("Failed to load pomodoro sessions:", e);
    }
}

function formatTime(time) {
    return time < 10 ? '0' + time : String(time);
}

function updateDisplay() {
    const minutes = Math.floor(remainingSeconds / 60);
    const seconds = remainingSeconds % 60;

    if (minutesDisplay) minutesDisplay.textContent = formatTime(minutes);
    if (secondsDisplay) secondsDisplay.textContent = formatTime(seconds);

    document.title = `${formatTime(minutes)}:${formatTime(seconds)} - Pomodoro Timer`;
}

function updateProgress() {
    if (!progressCircle) return;
    const progress = initialSeconds > 0 ? (remainingSeconds / initialSeconds) : 0;
    const offset = circumference * (1 - progress);
    progressCircle.style.strokeDashoffset = String(offset);
}

function startTimer() {
    if (isRunning) return;

    isRunning = true;
    if (timerCircle) timerCircle.classList.add('running');
    if (startBtn) startBtn.disabled = true;
    if (pauseBtn) pauseBtn.disabled = false;

    timerInterval = setInterval(() => {
        remainingSeconds--;
        updateDisplay();
        updateProgress();

        if (remainingSeconds === 0) {
            clearInterval(timerInterval);
            completeTimer();
        }
    }, 1000);
}

function pauseTimer() {
    if (!isRunning) return;

    isRunning = false;
    if (timerCircle) timerCircle.classList.remove('running');
    clearInterval(timerInterval);
    if (startBtn) startBtn.disabled = false;
    if (pauseBtn) pauseBtn.disabled = true;
}

function resetTimer() {
    pauseTimer();
    remainingSeconds = initialSeconds;
    updateDisplay();
    updateProgress();
    if (startBtn) startBtn.disabled = false;
    if (pauseBtn) pauseBtn.disabled = true;
}

async function completeTimer() {
    pauseTimer();

    remainingSeconds = 0;
    updateDisplay();
    updateProgress();

    playNotificationSound();

    try {
        const data = await apiFetch("/api/sessions/increment", { method: "POST" });
        sessions = Number(data.sessions || (sessions + 1));
        if (sessionCount) sessionCount.textContent = String(sessions);
    } catch (e) {
        sessions++;
        if (sessionCount) sessionCount.textContent = String(sessions);
        console.warn("Failed to increment session in DB, used local fallback:", e);
    }

    if ('Notification' in window && Notification.permission === 'granted') {
        try {
            new Notification('Pomodoro Timer', {
                body: 'Time is up!'
            });
        } catch (_) {}
    }

    remainingSeconds = initialSeconds;
    updateDisplay();
    updateProgress();
}

function playNotificationSound() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    const audioContext = new AudioCtx();
    const beepDuration = 0.5;
    const delayBetweenBeeps = 0.3;
    const totalBeeps = 3;

    for (let i = 0; i < totalBeeps; i++) {
        const startTime = audioContext.currentTime + (i * (beepDuration + delayBetweenBeeps));

        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);

        oscillator.frequency.value = 700;
        oscillator.type = 'triangle';

        gainNode.gain.setValueAtTime(0.3, startTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, startTime + beepDuration);

        oscillator.start(startTime);
        oscillator.stop(startTime + beepDuration);
    }
}

function setTimer(minutes, seconds = 0, label = 'Focus Time') {
    pauseTimer();
    totalSeconds = minutes * 60 + seconds;
    initialSeconds = totalSeconds;
    remainingSeconds = totalSeconds;
    if (timerLabel) timerLabel.textContent = label;
    updateDisplay();
    updateProgress();
}

if (startBtn) startBtn.addEventListener('click', startTimer);
if (pauseBtn) pauseBtn.addEventListener('click', pauseTimer);
if (resetBtn) resetBtn.addEventListener('click', resetTimer);

if (sessionResetBtn) {
    sessionResetBtn.addEventListener("click", async () => {
        try {
            const data = await apiFetch("/api/sessions/reset", { method: "PUT" });
            sessions = Number(data.sessions || 0);
            if (sessionCount) sessionCount.textContent = String(sessions);
        } catch (e) {
            sessions = 0;
            if (sessionCount) sessionCount.textContent = String(sessions);
            console.warn("Failed to reset DB sessions, used local fallback:", e);
        }
    });
}

presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
        presetBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');

        const minutes = parseInt(btn.dataset.minutes, 10);
        const label = btn.dataset.label;
        setTimer(minutes, 0, label);
    });
});

if (setCustomBtn) {
    setCustomBtn.addEventListener('click', () => {
        const minutes = parseInt(customMinutesInput?.value || "0", 10) || 0;
        const seconds = parseInt(customSecondsInput?.value || "0", 10) || 0;

        if (minutes === 0 && seconds === 0) {
            alert('Please enter a valid time');
            return;
        }

        if (minutes > 120) {
            alert('Maximum time is 120 minutes');
            return;
        }

        presetBtns.forEach((b) => b.classList.remove('active'));
        setTimer(minutes, seconds, 'Custom Timer');
    });
}

if (customMinutesInput) {
    customMinutesInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' && setCustomBtn) setCustomBtn.click();
    });
}

if (customSecondsInput) {
    customSecondsInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' && setCustomBtn) setCustomBtn.click();
    });
}

if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission();
}

document.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && e.target.tagName !== 'INPUT') {
        e.preventDefault();
        if (isRunning) pauseTimer();
        else startTimer();
    }

    if (e.code === 'KeyR' && e.target.tagName !== 'INPUT') {
        e.preventDefault();
        resetTimer();
    }
});

const cursorDot = document.querySelector('.cursor-dot');
const cursorOutline = document.querySelector('.cursor-outline');

if (cursorDot && cursorOutline) {
    document.addEventListener('mousemove', (e) => {
        cursorDot.style.left = e.clientX + 'px';
        cursorDot.style.top = e.clientY + 'px';
        cursorOutline.style.left = e.clientX + 'px';
        cursorOutline.style.top = e.clientY + 'px';
    });

    document.addEventListener('mouseenter', () => {
        cursorDot.style.opacity = '1';
        cursorOutline.style.opacity = '1';
    });

    document.addEventListener('mouseleave', () => {
        cursorDot.style.opacity = '0';
        cursorOutline.style.opacity = '0';
    });
}

const body = document.body;
const themeToggle = document.getElementById('theme-toggle');

if (body) {
    const savedTheme = localStorage.getItem('theme') || 'dark';
    body.setAttribute('data-theme', savedTheme);
}

// if (themeToggle) {
//     themeToggle.addEventListener('click', () => {
//         const currentTheme = body.getAttribute('data-theme');
//         const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
//         body.setAttribute('data-theme', newTheme);
//         localStorage.setItem('theme', newTheme);
//     });
// }

updateDisplay();
updateProgress();

window.addEventListener("load", async () => {
    try {
        await ensureClerkReady();
        await loadSessionCount();
    } catch (e) {
        console.warn("Pomodoro init failed:", e);
    }
});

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