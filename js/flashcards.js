// Flashcards Page Functionality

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
        const validTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain', 'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation'];

        if (validTypes.includes(file.type) || file.name.match(/\.(pdf|docx?|txt|ppt|pptx)$/i)) {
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
        const fileSize = (file.size / 1024).toFixed(2); // Convert to KB
        const fileType = file.name.split('.').pop().toUpperCase();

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
        // Simulate API call to ChatGPT (will be replaced with actual API call)
        state.flashcards = await simulateFlashcardGeneration(cardCount, difficulty, format);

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

// Simulate Flashcard Generation (Will be replaced with ChatGPT API call)
async function simulateFlashcardGeneration(cardCount, difficulty, format) {
    return new Promise((resolve) => {
        setTimeout(() => {
            const sampleFlashcards = [
                {
                    question: 'What is photosynthesis?',
                    answer: 'Photosynthesis is the process by which plants use sunlight to synthesize foods from carbon dioxide and water.',
                    category: 'Biology'
                },
                {
                    question: 'What is the capital of France?',
                    answer: 'Paris',
                    category: 'Geography'
                },
                {
                    question: 'Who wrote "Romeo and Juliet"?',
                    answer: 'William Shakespeare',
                    category: 'Literature'
                },
                {
                    question: 'What is the chemical formula for water?',
                    answer: 'H2O',
                    category: 'Chemistry'
                },
                {
                    question: 'What is 15 × 8?',
                    answer: '120',
                    category: 'Mathematics'
                },
                {
                    question: 'Define photosynthesis in simple terms.',
                    answer: 'The process where plants convert light energy into chemical energy to fuel growth.',
                    category: 'Biology'
                },
                {
                    question: 'What are the three states of matter?',
                    answer: 'Solid, Liquid, and Gas',
                    category: 'Physics'
                },
                {
                    question: 'Who was the first President of the United States?',
                    answer: 'George Washington',
                    category: 'History'
                },
                {
                    question: 'What does DNA stand for?',
                    answer: 'Deoxyribonucleic Acid',
                    category: 'Biology'
                },
                {
                    question: 'What is the largest planet in our solar system?',
                    answer: 'Jupiter',
                    category: 'Astronomy'
                }
            ];

            const numCards = Math.min(parseInt(cardCount), sampleFlashcards.length);
            resolve(sampleFlashcards.slice(0, numCards));
        }, 1500);
    });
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
                            <strong>${card.question}</strong>
                        </div>
                        <div class="flashcard-footer">
                            <span>${card.category}</span>
                            <span style="font-size: 0.8rem; color: var(--text-secondary);">Click to reveal answer</span>
                        </div>
                    </div>
                </div>
                <div class="flashcard-back">
                    <div class="flashcard-content">
                        <span class="flashcard-label">Card ${index + 1} - Answer</span>
                        <div class="flashcard-text">
                            <strong>${card.answer}</strong>
                        </div>
                        <div class="flashcard-footer">
                            <span>${card.category}</span>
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

    // Create CSV content
    let csvContent = 'data:text/csv;charset=utf-8,';
    csvContent += 'Card Number,Question,Answer,Category\n';

    state.flashcards.forEach((card, index) => {
        csvContent += `${index + 1},"${card.question}","${card.answer}","${card.category}"\n`;
    });

    // Download CSV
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

    // Create a new window for printing
    const printWindow = window.open('', '', 'height=600,width=800');

    let printContent = `
        <html>
            <head>
                <title>StudyMaxx Flashcards</title>
                <style>
                    body {
                        font-family: Arial, sans-serif;
                        margin: 20px;
                        background: #fff;
                    }
                    h1 {
                        text-align: center;
                        color: #9333ea;
                    }
                    .flashcard {
                        page-break-inside: avoid;
                        border: 1px solid #ddd;
                        padding: 20px;
                        margin-bottom: 20px;
                        border-radius: 8px;
                    }
                    .flashcard strong {
                        color: #9333ea;
                    }
                    .category {
                        color: #666;
                        font-size: 12px;
                        margin-top: 10px;
                    }
                </style>
            </head>
            <body>
                <h1>StudyMaxx Flashcards</h1>
    `;

    state.flashcards.forEach((card, index) => {
        printContent += `
            <div class="flashcard">
                <p><strong>Card ${index + 1}</strong></p>
                <p><strong>Q: ${card.question}</strong></p>
                <p><strong>A: ${card.answer}</strong></p>
                <p class="category">${card.category}</p>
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

// Initialize on page load
window.addEventListener('DOMContentLoaded', () => {
    generateBtn.disabled = true;
    emptyState.style.display = 'block';
    flashcardsDisplay.style.display = 'none';
    document.getElementById('upload-section').style.display = 'block';
});
