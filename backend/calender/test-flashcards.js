// Simple test script to verify flashcards API works
// Usage: node test-flashcards.js

const fs = require('fs');
const path = require('path');
const FormData = require('form-data');
const axios = require('axios');

// Configuration
const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:3000';
const TEST_FILE = './test-document.txt'; // Create a test file first

async function testFlashcardsAPI() {
    console.log('[TEST] Starting flashcards API test...\n');

    // Check if test file exists
    if (!fs.existsSync(TEST_FILE)) {
        console.log('❌ Test file not found. Creating sample test-document.txt...\n');
        const sampleContent = `
Biology Notes: Photosynthesis

Photosynthesis is the process by which plants convert light energy into chemical energy.

Key Concepts:
1. Light Reaction - occurs in thylakoids, produces ATP and NADPH
2. Calvin Cycle - occurs in stroma, produces glucose
3. Chlorophyll absorbs light energy
4. Water is split to release oxygen
5. Carbon dioxide is fixed into glucose

Important Equations:
- 6CO2 + 6H2O + light energy → C6H12O6 + 6O2

Steps:
1. Light hits chlorophyll in Photosystem II
2. Water molecules are split (photolysis)
3. Electrons move through electron transport chain
4. Energy creates ATP and NADPH
5. In Calvin Cycle, CO2 is fixed using ATP and NADPH
6. Glucose is formed as final product

Factors affecting photosynthesis:
- Light intensity (more light = more photosynthesis)
- Temperature (optimal around 25-30°C)
- CO2 concentration (more CO2 = more photosynthesis)
- Water availability (essential raw material)
        `;
        fs.writeFileSync(TEST_FILE, sampleContent.trim());
        console.log('✅ Created test-document.txt\n');
    }

    try {
        // Create FormData
        const formData = new FormData();
        formData.append('files', fs.createReadStream(TEST_FILE));
        formData.append('cardCount', '5');
        formData.append('difficulty', 'intermediate');
        formData.append('format', 'q-a');

        console.log(`📤 Sending request to ${BACKEND_URL}/api/flashcards\n`);
        console.log('Request details:');
        console.log('- File:', TEST_FILE);
        console.log('- Card Count: 5');
        console.log('- Difficulty: intermediate');
        console.log('- Format: q-a\n');

        const response = await axios.post(`${BACKEND_URL}/api/flashcards`, formData, {
            headers: formData.getHeaders()
        });

        console.log('✅ Response received!\n');
        console.log('Flashcards generated:');
        console.log(JSON.stringify(response.data, null, 2));

        if (response.data.flashcards && response.data.flashcards.length > 0) {
            console.log(`\n✅ SUCCESS! Generated ${response.data.flashcards.length} flashcards`);
        } else {
            console.log('\n⚠️ No flashcards returned');
        }

    } catch (error) {
        console.error('❌ Test failed:');
        if (error.response) {
            console.error('Status:', error.response.status);
            console.error('Error:', error.response.data);
        } else {
            console.error('Error:', error.message);
        }
        process.exit(1);
    }
}

testFlashcardsAPI();
