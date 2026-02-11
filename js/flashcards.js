// Flashcards Page Functionality


const BACKEND_URL = "https://studymaxx-backend-production.up.railway.app";

// Test function: call this in console to check if backend is healthy
window.testBackend = async function() {
    console.log("[v0] Testing backend health...");
    try {
        const res = await fetch(`${BACKEND_URL}/api/health`);
        const data = await res.json();
        console.log("[v0] ✅ Backend response:", data);
        if (!data.openaiKeyExists) {
            console.error("[v0] ❌ OPENAI_API_KEY not set in Railway!");
        }
        return data;
    } catch (err) {
        console.error("[v0] ❌ Backend test failed:", err.message);
        return null;
    }
};

// State Management
const state = {
    uploadedFiles: [],
    flashcards: [],
    currentCardIndex: 0
};

// DOM Elements
const uploadBox = document.getElementById('upload-box');
const fileInput = document.getElementById('file-input');
const chooseFilesBtn = document.getElementById('choose-files-btn');
const generateBtn = document.getElementById('generate-btn');
const flashcardCountSelect = document.getElementById('flashcard-count');
const difficultySelect = document.getElementById('difficulty-level');
const cardFormatSelect = document.getElementById('card-format');
const filesList = document.getElementById('files-list');
const filesSection = document.getElementById('files-section');
const flashcardsDisplay = document.getElementById('flashcards-display');
const flashcardsGrid = document.getElementById('flashcards-grid');
const emptyState = document.getElementById('empty-state');
const downloadBtn = document.getElementById('download-btn');
const printBtn = document.getElementById('print-btn');
const resetBtn = document.getElementById('reset-btn');
const progressText = document.getElementById('progress-text');
const progressFill = document.getElementById('progress-fill');

// File Upload Handlers
chooseFilesBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    fileInput.click();
});

uploadBox.addEventListener('click', (e) => {
    if (e.target !== chooseFilesBtn && !chooseFilesBtn.contains(e.target)) {
        fileInput.click();
    }
});

fileInput.addEventListener('change', (e) => {
    handleFiles(e.target.files);
});

uploadBox.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadBox.classList.add('dragover');
});

uploadBox.addEventListener('dragleave', () => {
    uploadBox.classList.remove('dragover');
});

uploadBox.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadBox.classList.remove('dragover');
    handleFiles(e.dataTransfer.files);
});

function handleFiles(files) {
    for (let file of files) {
        // Validate file type
        const validTypes = [
            'application/pdf',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'text/plain'
            // NOTE: ppt/pptx skipped in backend "simple" mode
        ];

        if (validTypes.includes(file.type) || file.name.match(/\.(pdf|docx?|txt)$/i)) {
            state.uploadedFiles.push(file);
        }
    }

    updateFilesList();
    generateBtn.disabled = state.uploadedFiles.length === 0;
}

function updateFilesList() {
    const filesSection = document.getElementById('files-section');

    if (state.uploadedFiles.length === 0) {
        filesSection.style.display = 'none';
        return;
    }

    filesSection.style.display = 'block';
    filesList.innerHTML = '';

    state.uploadedFiles.forEach((file, index) => {
        const fileSize = (file.size / 1024).toFixed(2); // KB

        const fileItem = document.createElement('div');
        fileItem.className = 'file-item';
        fileItem.innerHTML = `
            <div class="file-icon">📄</div>
            <div class="file-info">
                <div class="file-name">${file.name}</div>
                <div class="file-size">${fileSize} KB</div>
            </div>
            <button class="file-remove" data-index="${index}">✕</button>
        `;

        filesList.appendChild(fileItem);
    });

    // Add remove event listeners
    document.querySelectorAll('.file-remove').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const index = parseInt(e.target.dataset.index);
            state.uploadedFiles.splice(index, 1);
            updateFilesList();
            generateBtn.disabled = state.uploadedFiles.length === 0;
        });
    });
}

// Generate Flashcards
generateBtn.addEventListener('click', generateFlashcards);

async function generateFlashcards() {
    if (state.uploadedFiles.length === 0) {
        alert('Please upload at least one file');
        return;
    }

    // Show loading state
    generateBtn.disabled = true;
    const btnText = generateBtn.querySelector('.btn-text');
    const btnLoader = generateBtn.querySelector('.btn-loader');
    btnText.style.display = 'none';
    btnLoader.style.display = 'inline-block';

    const cardCount = flashcardCountSelect.value;
    const difficulty = difficultySelect.value;
    const format = cardFormatSelect.value;

    try {
        state.flashcards = await generateFlashcardsFromAPI(cardCount, difficulty, format);

        if (!state.flashcards || state.flashcards.length === 0) {
            alert("No flashcards returned. Try a different file or upload PDF/DOCX/TXT.");
            return;
        }

        displayFlashcards();

        // Hide upload section and show flashcards
        document.getElementById('upload-section').style.display = 'none';
        flashcardsDisplay.style.display = 'block';
        emptyState.style.display = 'none';

    } catch (error) {
        console.error('Error generating flashcards:', error);
        alert('Error generating flashcards. Please try again.');
    } finally {
        // Reset button state
        generateBtn.disabled = false;
        btnText.style.display = 'inline-block';
        btnLoader.style.display = 'none';
    }
}

// ✅ NEW: real API call
async function generateFlashcardsFromAPI(cardCount, difficulty, format) {
    console.log("[v0] Starting flashcard generation...");
    console.log("[v0] Backend URL:", BACKEND_URL);
    console.log("[v0] Files to upload:", state.uploadedFiles.length);
    
    const formData = new FormData();
    formData.append("cardCount", String(cardCount));
    formData.append("difficulty", String(difficulty));
    formData.append("format", String(format));

    for (const f of state.uploadedFiles) {
        formData.append("files", f);
        console.log("[v0] Added file:", f.name, "Size:", f.size, "bytes");
    }

    console.log("[v0] Sending request to backend...");
    const res = await fetch(`${BACKEND_URL}/api/flashcards`, {
        method: "POST",
        body: formData
    });

    console.log("[v0] Response status:", res.status);
    const data = await res.json().catch(() => {
        console.error("[v0] Failed to parse JSON response");
        return {};
    });

    console.log("[v0] Response data:", data);

    if (!res.ok) {
        const errorMsg = data.error || `API Error: ${res.status}`;
        console.error("[v0] ❌ API Error:", errorMsg);
        throw new Error(errorMsg);
    }

    const cards = data.flashcards || [];
    console.log("[v0] ✅ Received", cards.length, "flashcards");
    return cards;
}

function displayFlashcards() {
    flashcardsGrid.innerHTML = '';
    state.currentCardIndex = 0;

    state.flashcards.forEach((card, index) => {
        const flashcardElement = document.createElement('div');
        flashcardElement.className = 'flashcard-item';
        flashcardElement.innerHTML = `
            <div class="flashcard-inner">
                <div class="flashcard-front">
                    <div class="flashcard-content">
                        <span class="flashcard-label">Card ${index + 1} - Question</span>
                        <div class="flashcard-text">
                            <strong>${escapeHtml(card.question)}</strong>
                        </div>
                        <div class="flashcard-footer">
                            <span>${escapeHtml(card.category || "General")}</span>
                            <span style="font-size: 0.8rem; color: var(--text-secondary);">Click to reveal answer</span>
                        </div>
                    </div>
                </div>
                <div class="flashcard-back">
                    <div class="flashcard-content">
                        <span class="flashcard-label">Card ${index + 1} - Answer</span>
                        <div class="flashcard-text">
                            <strong>${escapeHtml(card.answer)}</strong>
                        </div>
                        <div class="flashcard-footer">
                            <span>${escapeHtml(card.category || "General")}</span>
                            <div class="flashcard-actions">
                                <button class="icon-btn" title="Edit">✎</button>
                                <button class="icon-btn" title="Delete">✕</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        flashcardElement.addEventListener('click', (e) => {
            if (!e.target.classList.contains('icon-btn')) {
                flashcardElement.classList.toggle('flipped');
            }
        });

        flashcardsGrid.appendChild(flashcardElement);
    });

    updateProgress();
}

function updateProgress() {
    const total = state.flashcards.length;
    const percentage = total > 0 ? ((state.currentCardIndex + 1) / total) * 100 : 0;

    progressText.textContent = `Card ${state.currentCardIndex + 1} of ${total}`;
    progressFill.style.width = `${percentage}%`;
}

// Action Button Handlers
downloadBtn.addEventListener('click', downloadFlashcards);
printBtn.addEventListener('click', printFlashcards);
resetBtn.addEventListener('click', resetFlashcards);

function downloadFlashcards() {
    if (state.flashcards.length === 0) {
        alert('No flashcards to download');
        return;
    }

    let csvContent = 'data:text/csv;charset=utf-8,';
    csvContent += 'Card Number,Question,Answer,Category\n';

    state.flashcards.forEach((card, index) => {
        csvContent += `${index + 1},"${(card.question || "").replaceAll('"', '""')}","${(card.answer || "").replaceAll('"', '""')}","${(card.category || "General").replaceAll('"', '""')}"\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', 'flashcards.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

function printFlashcards() {
    if (state.flashcards.length === 0) {
        alert('No flashcards to print');
        return;
    }

    const printWindow = window.open('', '', 'height=600,width=800');

    let printContent = `
        <html>
            <head>
                <title>StudyMaxx Flashcards</title>
                <style>
                    body { font-family: Arial, sans-serif; margin: 20px; background: #fff; }
                    h1 { text-align: center; color: #9333ea; }
                    .flashcard { page-break-inside: avoid; border: 1px solid #ddd; padding: 20px; margin-bottom: 20px; border-radius: 8px; }
                    .flashcard strong { color: #9333ea; }
                    .category { color: #666; font-size: 12px; margin-top: 10px; }
                </style>
            </head>
            <body>
                <h1>StudyMaxx Flashcards</h1>
    `;

    state.flashcards.forEach((card, index) => {
        printContent += `
            <div class="flashcard">
                <p><strong>Card ${index + 1}</strong></p>
                <p><strong>Q: ${escapeHtml(card.question)}</strong></p>
                <p><strong>A: ${escapeHtml(card.answer)}</strong></p>
                <p class="category">${escapeHtml(card.category || "General")}</p>
            </div>
        `;
    });

    printContent += `
            </body>
        </html>
    `;

    printWindow.document.write(printContent);
    printWindow.document.close();

    setTimeout(() => {
        printWindow.print();
    }, 250);
}

function resetFlashcards() {
    state.uploadedFiles = [];
    state.flashcards = [];
    state.currentCardIndex = 0;

    fileInput.value = '';
    document.getElementById('upload-section').style.display = 'block';
    flashcardsDisplay.style.display = 'none';
    emptyState.style.display = 'block';

    updateFilesList();
    generateBtn.disabled = true;
}

// Simple HTML escaping (prevents weird injection in cards)
function escapeHtml(str) {
    return String(str || "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}


// Initialize on page load
window.addEventListener('DOMContentLoaded', () => {
    generateBtn.disabled = true;
    emptyState.style.display = 'block';
    flashcardsDisplay.style.display = 'none';
    document.getElementById('upload-section').style.display = 'block';
});
