// Example Node.js/Express Server Setup

const express = require('express');
const bodyParser = require('body-parser');
const axios = require('axios'); // Use axios for HTTP requests

const app = express();
const PORT = 3000;

//API Key
const OPENAI_API_KEY = process.env.OPENAI_API_KEY || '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';

// NOTE: You must set up your hosting environment to serve index.html, styles.css, etc.,
// from a 'public' directory, or modify the static middleware path accordingly.

app.use(bodyParser.json());
// Assuming your client files are in a 'public' directory for this example
// app.use(express.static('public'));

// Secure Endpoint to handle OpenAI Chat Requests
app.post('/api/chat', async (req, res) => {
  const userMessage = req.body.message;

  if (!userMessage) {
    return res.status(400).json({ error: 'Message content is required.' });
  }

  if (OPENAI_API_KEY === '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') {
    return res.status(503).json({ error: 'API key is missing or set to placeholder. Check server.js.' });
  }

  try {
    const openaiResponse = await axios.post(
        'https://api.openai.com/v1/chat/completions',
        {
          model: 'gpt-3.5-turbo',
          messages: [
            { role: 'system', content: 'You are a helpful and encouraging AI study assistant specifically for Sri Lankan university students. Keep responses brief and relevant to academics.' },
            { role: 'user', content: userMessage },
          ],
          max_tokens: 150,
        },
        {
          headers: {
            'Authorization': `Bearer ${OPENAI_API_KEY}`,
            'Content-Type': 'application/json',
          },
        }
    );

    const aiText = openaiResponse.data.choices[0].message.content;
    res.json({ response: aiText });

  } catch (error) {
    console.error("OpenAI API Error:", error.response ? error.response.data : error.message);
    res.status(500).json({ error: 'Failed to communicate with OpenAI API.' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running securely on http://localhost:${PORT}`);
  if (OPENAI_API_KEY === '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') {
    console.warn('WARNING: Replace placeholder API key in server.js!');
  }
});