const BACKEND_URL = "https://studymaxx-backend-production.up.railway.app";

const state = {
    uploadedFiles: [],
    flashcards: [],
    currentCardIndex: 0
};

const uploadBox = document.getElementById('upload-box');
const fileInput = document.getElementById('file-input');
const chooseFilesBtn = document.getElementById('choose-files-btn');
const uploadedFilesContainer = document.getElementById('uploaded-files');
const generateBtn = document.getElementById('generate-flashcards-btn');
const clearAllBtn = document.getElementById('clear-all-btn');
const statusMessage = document.getElementById('status-message');

const flashcardsEmpty = document.getElementById('flashcards-empty');
const flashcardContainer = document.getElementById('flashcard-container');
const flashcard = document.getElementById('flashcard');
const flashcardQuestion = document.getElementById('flashcard-question');
const flashcardAnswer = document.getElementById('flashcard-answer');
const cardCounter = document.getElementById('card-counter');
const prevCardBtn = document.getElementById('prev-card-btn');
const nextCardBtn = document.getElementById('next-card-btn');
const shuffleBtn = document.getElementById('shuffle-btn');
const downloadBtn = document.getElementById('download-btn');
const flashcardsCountInput = document.getElementById('flashcards-count-input');

function setStatus(msg, error = false) {
    statusMessage.textContent = msg;
    statusMessage.style.color = error ? "#ff4d4d" : "";
}

function updateUploadedFilesUI() {
    uploadedFilesContainer.innerHTML = '';
    state.uploadedFiles.forEach((file, index) => {
        const div = document.createElement('div');
        div.textContent = file.name;
        uploadedFilesContainer.appendChild(div);
    });
}

function showFlashcard(index) {
    const card = state.flashcards[index];
    flashcardQuestion.textContent = card.question;
    flashcardAnswer.textContent = card.answer;
    cardCounter.textContent = `${index + 1} / ${state.flashcards.length}`;
    flashcardsEmpty.style.display = "none";
    flashcardContainer.style.display = "block";
}

chooseFilesBtn.onclick = () => fileInput.click();

fileInput.onchange = (e) => {
    state.uploadedFiles = [...e.target.files];
    updateUploadedFilesUI();
};

generateBtn.onclick = async () => {
    if (!state.uploadedFiles.length) {
        setStatus("Upload files first", true);
        return;
    }

    setStatus("Generating...");
    generateBtn.disabled = true;

    try {
        const formData = new FormData();
        state.uploadedFiles.forEach(f => formData.append("files", f));
        formData.append("count", flashcardsCountInput.value);

        const res = await fetch(`${BACKEND_URL}/api/flashcards`, {
            method: "POST",
            body: formData
        });

        const data = await res.json();

        if (!res.ok) throw new Error(data.error || "Server error");

        state.flashcards = data.flashcards;
        state.currentCardIndex = 0;

        showFlashcard(0);
        setStatus(`Generated ${state.flashcards.length} flashcards`);

    } catch (err) {
        setStatus(err.message, true);
    } finally {
        generateBtn.disabled = false;
    }
};

flashcard.onclick = () => flashcard.classList.toggle("flipped");

prevCardBtn.onclick = () => {
    state.currentCardIndex =
        (state.currentCardIndex - 1 + state.flashcards.length) % state.flashcards.length;
    showFlashcard(state.currentCardIndex);
};

nextCardBtn.onclick = () => {
    state.currentCardIndex =
        (state.currentCardIndex + 1) % state.flashcards.length;
    showFlashcard(state.currentCardIndex);
};

clearAllBtn.onclick = () => {
    state.uploadedFiles = [];
    state.flashcards = [];
    updateUploadedFilesUI();
    flashcardsEmpty.style.display = "block";
    flashcardContainer.style.display = "none";
    setStatus("");
};
