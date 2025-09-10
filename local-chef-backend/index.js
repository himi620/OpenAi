const express = require('express');
const cors = require('cors');
const multer = require('multer');
const axios = require('axios');
const fs = require('fs');
const path = require('path');

const app = express();
const port = 3001;

// Middleware
app.use(cors());
app.use(express.json());


const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

// Function to call Ollama API
const callOllama = async (model, prompt, imageBase64 = null) => {
  const requestBody = {
    model: model,
    messages: [
      {
        role: 'user',
        content: prompt,
        ...(imageBase64 && { images: [imageBase64] }) // Conditionally add image
      }
    ],
    stream: false,
    options: {
      temperature: 0.7,
      top_p: 0.9,
      max_tokens: 1000 // Limit response length for faster generation
    }
  };

  try {
    const response = await axios.post('http://localhost:11434/api/chat', requestBody, {
      timeout: 30000 // 30 second timeout
    });
    return response.data.message.content;
  } catch (error) {
    if (error.code === 'ECONNABORTED') {
      throw new Error('Request timeout - model is taking too long to respond');
    }
    console.error("Ollama API Error:", error.response?.data || error.message);
    throw new Error(`Ollama API call failed: ${error.message}`);
  }
};

// 1. Route to process image and get ingredients
app.post('/api/process-image', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No image file provided' });
    }

    // Convert image to base64
    const imageBuffer = req.file.buffer;
    const base64Image = imageBuffer.toString('base64');

    // Prompt for LLaVA model
    const prompt = "List all the food items, fruits, vegetables, and ingredients you see in this image. Be concise, just list them separated by commas. If you see packaged food, try to identify the main ingredient.";

    // Call LLaVA model
    const ingredients = await callOllama('llava', prompt, base64Image);

    res.json({ ingredients });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 2. Route to generate recipe from ingredients
app.post('/api/generate-recipe', async (req, res) => {
  try {
    const { ingredients } = req.body;

    if (!ingredients) {
      return res.status(400).json({ error: 'No ingredients provided' });
    }

    // Optimized prompt for faster generation
    const prompt = `Create a simple recipe using these ingredients: ${ingredients}

Format:
Recipe Name: [Dish name]
Ingredients: [List ingredients + basic staples]
Instructions: [3-5 simple steps]
Calories: [per serving]`;

    // Call faster 3B model for recipe generation
    const recipe = await callOllama('llama3.2:3b', prompt);

    res.json({ recipe });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(port, () => {
  console.log(`Backend server running on http://localhost:${port}`);
});