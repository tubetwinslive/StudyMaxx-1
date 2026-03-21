const BACKEND_URL = "https://studymaxx-backend-production.up.railway.app";

const fileInput = document.getElementById("file-input");
const chooseFilesBtn = document.getElementById("choose-files-btn");
const generateBtn = document.getElementById("generate-btn");
const flashcardCount = document.getElementById("flashcard-count");
const filesList = document.getElementById("files-list");
const filesSection = document.getElementById("files-section");

const flashcardsDisplay = document.getElementById("flashcards-display");
const flashcardsGrid = document.getElementById("flashcards-grid");
const emptyState = document.getElementById("empty-state");

let uploadedFiles = [];

chooseFilesBtn.addEventListener("click", () => {
    fileInput.click();
});

fileInput.addEventListener("change", (e) => {
    uploadedFiles = [...e.target.files];

    filesList.innerHTML = "";
    uploadedFiles.forEach(file => {
        const div = document.createElement("div");
        div.className = "file-item";
        div.innerHTML = `
            <div class="file-icon">📄</div>
            <div class="file-info">
                <div class="file-name">${file.name}</div>
                <div class="file-size">${(file.size / 1024).toFixed(1)} KB</div>
            </div>
        `;
        filesList.appendChild(div);
    });

    filesSection.style.display = uploadedFiles.length ? "block" : "none";
    generateBtn.disabled = uploadedFiles.length === 0;
});

generateBtn.addEventListener("click", async () => {
    if (!uploadedFiles.length) return;

    generateBtn.disabled = true;
    generateBtn.querySelector(".btn-text").textContent = "Generating...";

    try {
        const formData = new FormData();
        uploadedFiles.forEach(f => formData.append("files", f));

        const difficulty = document.getElementById("difficulty-level").value;
        const format = document.getElementById("card-format").value;

        formData.append("count", flashcardCount.value);
        formData.append("difficulty", difficulty);
        formData.append("format", format);

        const res = await fetch(`${BACKEND_URL}/api/flashcards`, {
            method: "POST",
            body: formData
        });

        const text = await res.text();
        console.log("RAW RESPONSE:", text);

        let data = {};
        try {
            data = JSON.parse(text);
        } catch (_) {}

        if (!res.ok) {
            throw new Error(data.error || text || "Server error");
        }

        renderFlashcards(data.flashcards);

    } catch (err) {
        console.error("FLASHCARD FETCH ERROR:", err);
        alert(err.message);
    } finally {
        generateBtn.disabled = false;
        generateBtn.querySelector(".btn-text").textContent = "Generate Flashcards";
    }
});

/* --------------------------
   Improved Flashcard Output
---------------------------*/

function escapeHtml(str) {
    return String(str ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}

function updateProgress(current, total) {
    const progressText = document.getElementById("progress-text");
    const progressFill = document.getElementById("progress-fill");

    if (!progressText || !progressFill) return;

    progressText.textContent = `${current} of ${total}`;
    const percent = total ? Math.round((current / total) * 100) : 0;
    progressFill.style.width = percent + "%";
}

function renderFlashcards(cards) {
    flashcardsGrid.innerHTML = "";

    const total = cards.length;
    updateProgress(total, total);

    cards.forEach((card, index) => {
        const question = escapeHtml(card.question);
        const answer = escapeHtml(card.answer);
        const category = escapeHtml(card.category || "General");
        const options = Array.isArray(card.options) ? card.options : [];
        const optionsHtml = options.length
            ? `<div class="flashcard-options">
        ${options.map(opt => `<div class="flashcard-option">${escapeHtml(opt)}</div>`).join("")}
       </div>`
            : "";

        const cardDiv = document.createElement("div");
        cardDiv.className = "flashcard-item";
        cardDiv.setAttribute("tabindex", "0");

        cardDiv.innerHTML = `
            <div class="flashcard-inner">
                <!-- FRONT -->
                <div class="flashcard-front">
                    <div class="flashcard-content">
                        <span class="flashcard-label">Question</span>
                        <div class="flashcard-text">
                        ${question}
                        ${optionsHtml}
                        </div>
                        <div class="flashcard-footer">
                            <span>${category}</span>
                            <span>${index + 1} / ${total} • Click to flip</span>
                        </div>
                    </div>
                </div>

                <!-- BACK -->
                <div class="flashcard-back">
                    <div class="flashcard-content">
                        <span class="flashcard-label">Answer</span>
                        <div class="flashcard-text">${answer}</div>
                        <div class="flashcard-footer">
                            <span>${category}</span>
                            <span>${index + 1} / ${total} • Click to flip</span>
                        </div>
                    </div>
                </div>
            </div>
        `;

        cardDiv.addEventListener("click", () => {
            cardDiv.classList.toggle("flipped");
        });

        cardDiv.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                cardDiv.classList.toggle("flipped");
            }
        });

        flashcardsGrid.appendChild(cardDiv);
    });

    emptyState.style.display = "none";
    flashcardsDisplay.style.display = "block";
    flashcardsDisplay.scrollIntoView({ behavior: "smooth" });
}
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
