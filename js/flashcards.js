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

    const cardFormat = document.getElementById("card-format")?.value || "q-a";

    try {
        const formData = new FormData();
        uploadedFiles.forEach(f => formData.append("files", f));
        formData.append("count", flashcardCount.value);
        formData.append("format", cardFormat);

        const res = await fetch(`${BACKEND_URL}/api/flashcards`, {
            method: "POST",
            body: formData
        });

        const data = await res.json();

        if (!res.ok) throw new Error(data.error || "Server error");

        if (cardFormat === "fill-blank") {
            renderFillBlankCards(data.flashcards);
        } else if (cardFormat === "multiple-choice") {
            renderMultipleChoiceCards(data.flashcards);
        } else {
            renderFlashcards(data.flashcards);
        }

    } catch (err) {
        alert(err.message);
    } finally {
        generateBtn.disabled = false;
        generateBtn.querySelector(".btn-text").textContent = "Generate Flashcards";
    }
});

/* --------------------------
   Helpers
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

/* --------------------------
   Q&A Flashcards (original)
---------------------------*/

function renderFlashcards(cards) {
    flashcardsGrid.innerHTML = "";

    const total = cards.length;
    updateProgress(total, total);

    cards.forEach((card, index) => {
        const question = escapeHtml(card.question);
        const answer = escapeHtml(card.answer);
        const category = escapeHtml(card.category || "General");

        const cardDiv = document.createElement("div");
        cardDiv.className = "flashcard-item";
        cardDiv.setAttribute("tabindex", "0");

        cardDiv.innerHTML = `
            <div class="flashcard-inner">
                <div class="flashcard-front">
                    <div class="flashcard-content">
                        <span class="flashcard-label">Question</span>
                        <div class="flashcard-text">${question}</div>
                        <div class="flashcard-footer">
                            <span>${category}</span>
                            <span>${index + 1} / ${total} • Click to flip</span>
                        </div>
                    </div>
                </div>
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

/* --------------------------
   Fill in the Blank Cards
---------------------------*/

function renderFillBlankCards(cards) {
    flashcardsGrid.innerHTML = "";
    const total = cards.length;
    updateProgress(total, total);

    cards.forEach((card, index) => {
        const sentence = escapeHtml(card.sentence || card.question || "");
        const answer = escapeHtml(card.answer || "");
        const category = escapeHtml(card.category || "General");

        const displaySentence = sentence.replace(/___+/g, '<span class="blank-placeholder">___________</span>');

        const cardDiv = document.createElement("div");
        cardDiv.className = "flashcard-item fill-blank-card";

        cardDiv.innerHTML = `
            <div class="flashcard-inner">
                <div class="flashcard-front">
                    <div class="flashcard-content">
                        <span class="flashcard-label">Fill in the Blank</span>
                        <div class="flashcard-text fill-sentence">${displaySentence}</div>
                        <div class="fill-input-row">
                            <input type="text" class="fill-input" placeholder="Type your answer..." />
                            <button class="fill-check-btn">Check</button>
                        </div>
                        <div class="fill-feedback" style="display:none;"></div>
                        <div class="flashcard-footer">
                            <span>${category}</span>
                            <span>${index + 1} / ${total}</span>
                        </div>
                    </div>
                </div>
            </div>
        `;

        const input = cardDiv.querySelector(".fill-input");
        const checkBtn = cardDiv.querySelector(".fill-check-btn");
        const feedback = cardDiv.querySelector(".fill-feedback");

        function checkAnswer() {
            const userVal = input.value.trim().toLowerCase();
            const correct = answer.toLowerCase();
            feedback.style.display = "block";
            if (userVal === correct) {
                feedback.textContent = "✅ Correct!";
                feedback.className = "fill-feedback correct";
                input.disabled = true;
                checkBtn.disabled = true;
            } else if (userVal === "") {
                feedback.textContent = "⚠️ Please enter an answer.";
                feedback.className = "fill-feedback warning";
            } else {
                feedback.innerHTML = `❌ Incorrect. Answer: <strong>${answer}</strong>`;
                feedback.className = "fill-feedback incorrect";
            }
        }

        checkBtn.addEventListener("click", checkAnswer);
        input.addEventListener("keydown", (e) => {
            if (e.key === "Enter") checkAnswer();
        });

        flashcardsGrid.appendChild(cardDiv);
    });

    emptyState.style.display = "none";
    flashcardsDisplay.style.display = "block";
    flashcardsDisplay.scrollIntoView({ behavior: "smooth" });
}

/* --------------------------
   Multiple Choice Cards
---------------------------*/

function renderMultipleChoiceCards(cards) {
    flashcardsGrid.innerHTML = "";
    const total = cards.length;
    updateProgress(total, total);

    cards.forEach((card, index) => {
        const question = escapeHtml(card.question || "");
        const options = Array.isArray(card.options) ? card.options : [];
        const correctIndex = typeof card.correctIndex === "number" ? card.correctIndex : 0;
        const category = escapeHtml(card.category || "General");

        const optionsHtml = options.map((opt, i) => `
            <button class="mc-option" data-index="${i}">
                <span class="mc-letter">${String.fromCharCode(65 + i)}</span>
                <span class="mc-text">${escapeHtml(String(opt))}</span>
            </button>
        `).join("");

        const cardDiv = document.createElement("div");
        cardDiv.className = "flashcard-item mc-card";

        cardDiv.innerHTML = `
            <div class="flashcard-inner">
                <div class="flashcard-front">
                    <div class="flashcard-content">
                        <span class="flashcard-label">Multiple Choice</span>
                        <div class="flashcard-text mc-question">${question}</div>
                        <div class="mc-options">${optionsHtml}</div>
                        <div class="mc-feedback" style="display:none;"></div>
                        <div class="flashcard-footer">
                            <span>${category}</span>
                            <span>${index + 1} / ${total}</span>
                        </div>
                    </div>
                </div>
            </div>
        `;

        const optionBtns = cardDiv.querySelectorAll(".mc-option");
        const feedback = cardDiv.querySelector(".mc-feedback");

        optionBtns.forEach((btn) => {
            btn.addEventListener("click", () => {
                if (btn.disabled) return;

                optionBtns.forEach(b => b.disabled = true);

                const chosen = Number(btn.dataset.index);
                feedback.style.display = "block";

                if (chosen === correctIndex) {
                    btn.classList.add("mc-correct");
                    feedback.textContent = "✅ Correct!";
                    feedback.className = "mc-feedback correct";
                } else {
                    btn.classList.add("mc-wrong");
                    optionBtns[correctIndex]?.classList.add("mc-correct");
                    feedback.innerHTML = `❌ Incorrect. Correct answer: <strong>${String.fromCharCode(65 + correctIndex)}</strong>`;
                    feedback.className = "mc-feedback incorrect";
                }
            });
        });

        flashcardsGrid.appendChild(cardDiv);
    });

    emptyState.style.display = "none";
    flashcardsDisplay.style.display = "block";
    flashcardsDisplay.scrollIntoView({ behavior: "smooth" });
}

/* --------------------------
   Loading screen & cursor
---------------------------*/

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