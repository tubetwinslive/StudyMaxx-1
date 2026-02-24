// Pomodoro Timer JavaScript

// DOM Elements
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


// Timer State
let totalSeconds = 25 * 60;
let initialSeconds = 25 * 60;
let remainingSeconds = totalSeconds;
let timerInterval = null;
let isRunning = false;
let sessions = 0;

// Progress Ring Setup
const circumference = 2 * Math.PI * 90; // radius = 90
progressCircle.style.strokeDasharray = circumference;

async function ensureClerkReady() {
    if (!window.Clerk) throw new Error("Clerk not loaded");
    if (!window.Clerk.loaded) await window.Clerk.load();
    if (!window.Clerk.session) throw new Error("No active Clerk session");
}

async function getClerkToken() {
    await ensureClerkReady();
    return await window.Clerk.session.getToken();
}


// Initialize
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

// Custom Cursor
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

// ---- API ----
const API_BASE = "https://studymaxx-backend-production.up.railway.app"; // change if needed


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
        sessionCount.textContent = sessions;
    } catch (e) {
        console.warn("Failed to load pomodoro sessions:", e);
        // keep local sessions=0, UI stays 0
    }
}

// Format time with leading zeros
function formatTime(time) {
    return time < 10 ? '0' + time : time;
}

// Update the display
function updateDisplay() {
    const minutes = Math.floor(remainingSeconds / 60);
    const seconds = remainingSeconds % 60;
    minutesDisplay.textContent = formatTime(minutes);
    secondsDisplay.textContent = formatTime(seconds);
    
    // Update page title
    document.title = `${formatTime(minutes)}:${formatTime(seconds)} - Pomodoro Timer`;
}

// Update progress ring
function updateProgress() {
    const progress = remainingSeconds / initialSeconds;
    const offset = circumference * (1 - progress);
    progressCircle.style.strokeDashoffset = offset;
}

// Start Timer
function startTimer() {
    if (isRunning) return;

    isRunning = true;
    timerCircle.classList.add('running');
    startBtn.disabled = true;
    pauseBtn.disabled = false;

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

// Pause Timer
function pauseTimer() {
    if (!isRunning) return;
    
    isRunning = false;
    timerCircle.classList.remove('running');
    clearInterval(timerInterval);
    startBtn.disabled = false;
    pauseBtn.disabled = true;
}

// Reset Timer
function resetTimer() {
    pauseTimer();
    remainingSeconds = initialSeconds;
    updateDisplay();
    updateProgress();
    startBtn.disabled = false;
    pauseBtn.disabled = true;
}

// Complete Timer
async function completeTimer() {
    console.log("Timer completed");

    pauseTimer();

    remainingSeconds = 0;
    updateDisplay();
    updateProgress();

    playNotificationSound(); // beep immediately

    try {
        const data = await apiFetch("/api/sessions/increment", { method: "POST" });
        sessions = Number(data.sessions || (sessions + 1));
        sessionCount.textContent = sessions;
    } catch (e) {
        // fallback if API fails
        sessions++;
        sessionCount.textContent = sessions;
        console.warn("Failed to increment session in DB, used local fallback:", e);
    }

    if (Notification.permission === 'granted') {
        new Notification('Pomodoro Timer', {
            body: 'Time is up!',
            icon: '🍅'
        });
    }

    remainingSeconds = initialSeconds;
    updateDisplay();
    updateProgress();
}

// Play notification sound
function playNotificationSound() {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const beepDuration = 0.5; // Duration of each beep
    const delayBetweenBeeps = 0.3; // Delay between beeps
    const totalBeeps = 3; // Number of times to repeat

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

// Set Timer
function setTimer(minutes, seconds = 0, label = 'Focus Time') {
    pauseTimer();
    totalSeconds = minutes * 60 + seconds;
    initialSeconds = totalSeconds;
    remainingSeconds = totalSeconds;
    timerLabel.textContent = label;
    updateDisplay();
    updateProgress();
}

// Event Listeners
startBtn.addEventListener('click', startTimer);
pauseBtn.addEventListener('click', pauseTimer);
resetBtn.addEventListener('click', resetTimer);
sessionResetBtn.addEventListener("click", async () => {
    try {
        const data = await apiFetch("/api/sessions/reset", { method: "PUT" });
        sessions = Number(data.sessions || 0);
        sessionCount.textContent = sessions;
    } catch (e) {
        sessions = 0;
        sessionCount.textContent = sessions;
        console.warn("Failed to reset DB sessions, used local fallback:", e);
    }
});

// Preset Buttons
    presetBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            // Remove active class from all buttons
            presetBtns.forEach(b => b.classList.remove('active'));
            // Add active class to clicked button
            btn.classList.add('active');

            const minutes = parseInt(btn.dataset.minutes);
            const label = btn.dataset.label;
            setTimer(minutes, 0, label);
        });
    });

// Custom Time Input
    setCustomBtn.addEventListener('click', () => {
        const minutes = parseInt(customMinutesInput.value) || 0;
        const seconds = parseInt(customSecondsInput.value) || 0;

        if (minutes === 0 && seconds === 0) {
            alert('Please enter a valid time');
            return;
        }

        if (minutes > 120) {
            alert('Maximum time is 120 minutes');
            return;
        }

        // Remove active class from preset buttons
        presetBtns.forEach(b => b.classList.remove('active'));

        setTimer(minutes, seconds, 'Custom Timer');
    });

// Allow Enter key to set custom time
    customMinutesInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') setCustomBtn.click();
    });

    customSecondsInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') setCustomBtn.click();
    });

// Request notification permission
    if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission();
    }

// Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        // Space to start/pause
        if (e.code === 'Space' && e.target.tagName !== 'INPUT') {
            e.preventDefault();
            if (isRunning) {
                pauseTimer();
            } else {
                startTimer();
            }
        }

        // R to reset
        if (e.code === 'KeyR' && e.target.tagName !== 'INPUT') {
            e.preventDefault();
            resetTimer();
        }
    });

// Theme toggle

    const body = document.body;
    const themeToggle = document.getElementById('theme-toggle');
    const savedTheme = localStorage.getItem('theme') || 'dark';
    body.setAttribute('data-theme', savedTheme);

    themeToggle.addEventListener('click', () => {
        const currentTheme = body.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        body.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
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
