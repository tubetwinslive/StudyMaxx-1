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
        div.textContent = file.name;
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
        formData.append("count", flashcardCount.value);

        const res = await fetch(`${BACKEND_URL}/api/flashcards`, {
            method: "POST",
            body: formData
        });

        const data = await res.json();

        if (!res.ok) throw new Error(data.error || "Server error");

        renderFlashcards(data.flashcards);

    } catch (err) {
        alert(err.message);
    } finally {
        generateBtn.disabled = false;
        generateBtn.querySelector(".btn-text").textContent = "Generate Flashcards";
    }
});

function renderFlashcards(cards) {
    flashcardsGrid.innerHTML = "";

    cards.forEach(card => {
        const cardDiv = document.createElement("div");
        cardDiv.className = "flashcard-item";

        cardDiv.innerHTML = `
      <div class="flashcard-inner">
        <div class="flashcard-front">
          <h4>Question</h4>
          <p>${card.question}</p>
        </div>
        <div class="flashcard-back">
          <h4>Answer</h4>
          <p>${card.answer}</p>
        </div>
      </div>
    `;

        cardDiv.addEventListener("click", () => {
            cardDiv.classList.toggle("flipped");
        });

        flashcardsGrid.appendChild(cardDiv);
    });

    emptyState.style.display = "none";
    flashcardsDisplay.style.display = "block";
}
