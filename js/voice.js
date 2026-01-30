// Voice Mode Page JavaScript

// Custom cursor logic (inherited from global)
const dot = document.getElementById("cursor-dot");
const outline = document.getElementById("cursor-outline");

window.addEventListener("mousemove", (e) => {
    const posX = e.clientX;
    const posY = e.clientY;

    dot.style.left = `${posX}px`;
    dot.style.top = `${posY}px`;

    outline.style.left = `${posX}px`;
    outline.style.top = `${posY}px`;
});

// Voice Orb State Management
const voiceOrb = document.getElementById("voiceOrb");
let isSpeaking = false;

// Simulate AI speaking (toggle between idle and speaking)
function toggleSpeakingState() {
    isSpeaking = !isSpeaking;
    if (isSpeaking) {
        voiceOrb.classList.add("speaking");
    } else {
        voiceOrb.classList.remove("speaking");
    }
}

// Auto-simulate AI speaking for demo (simulate AI talking for 3 seconds on page load)
setTimeout(() => {
    toggleSpeakingState();
}, 500);

setTimeout(() => {
    toggleSpeakingState();
}, 3500);

// Back Button
const backBtn = document.getElementById("backBtn");
backBtn.addEventListener("click", () => {
    window.location.href = "chat.html";
});

// Stop Button
const stopBtn = document.getElementById("stopBtn");
stopBtn.addEventListener("click", () => {
    isSpeaking = false;
    voiceOrb.classList.remove("speaking");
    window.location.href = "chat.html";
});

// Mute Button
/*const muteBtn = document.getElementById("muteBtn");
let isMuted = false;

muteBtn.addEventListener("click", () => {
    isMuted = !isMuted;
    muteBtn.classList.toggle("muted");

    const unmuteIcon = muteBtn.querySelector(".icon-unmuted");
    const muteIcon = muteBtn.querySelector(".icon-muted");

    if (isMuted) {
        unmuteIcon.style.display = "none";
        muteIcon.style.display = "block";
    } else {
        unmuteIcon.style.display = "block";
        muteIcon.style.display = "none";
    }
});*/

// Keyboard shortcuts
document.addEventListener("keydown", (e) => {
    // Press 'S' to stop
    if (e.key.toLowerCase() === "s") {
        stopBtn.click();
    }

    // Press 'M' to mute
    if (e.key.toLowerCase() === "m") {
        muteBtn.click();
    }

    // Press 'Escape' to go back
    if (e.key === "Escape") {
        backBtn.click();
    }
});
