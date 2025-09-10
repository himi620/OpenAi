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
      max_tokens: 1500 // Increased for GPT 20B
    }
  };

  try {
    const response = await axios.post('http://localhost:11434/api/chat', requestBody, {
      timeout: 60000 // Increased timeout for larger model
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

    // Enhanced prompt for GPT 20B
    const prompt = "Analyze this image and identify all food items, fruits, vegetables, and ingredients you can see. Be detailed and specific. List them separated by commas. If you see packaged food, identify the main ingredients. Also note the quantity or amount if visible.";

    // Call GPT 20B model for better ingredient recognition
    const ingredients = await callOllama('gpt4o:20b', prompt, base64Image);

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

    // Enhanced prompt for GPT 20B
    const prompt = `You are an expert chef. Create a detailed, delicious recipe using these ingredients: ${ingredients}

Please provide:
Recipe Name: [Creative, appetizing dish name]
Cuisine Type: [e.g., Italian, Indian, Mexican, etc.]
Difficulty Level: [Easy/Medium/Hard]
Prep Time: [X minutes]
Cook Time: [X minutes]
Total Time: [X minutes]
Servings: [X people]

Ingredients:
[List all ingredients with specific quantities]

Instructions:
[Detailed step-by-step cooking instructions with cooking tips]

Nutritional Info (per serving):
Calories: [X]
Protein: [Xg]
Carbs: [Xg]
Fat: [Xg]

Chef's Tips:
[Additional cooking advice or variations]`;

    // Call GPT 20B model for superior recipe generation
    const recipe = await callOllama('gpt4o:20b', prompt);

    res.json({ recipe });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(port, () => {
  console.log(`Backend server running on http://localhost:${port}`);
  console.log(`Using GPT 20B model for enhanced AI capabilities`);
});