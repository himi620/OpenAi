import React, { useState } from 'react';
import axios from 'axios';

function App() {
  const [image, setImage] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [ingredients, setIngredients] = useState('');
  const [recipe, setRecipe] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState('');

  const handleImageCapture = (event) => {
    const file = event.target.files[0];
    if (file) {
      setImage(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const identifyIngredients = async () => {
    if (!image) return;

    setLoading(true);
    setLoadingStep('Analyzing image...');
    const formData = new FormData();
    formData.append('image', image);

    try {
      const response = await axios.post('http://localhost:3001/api/process-image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 30000
      });
      setIngredients(response.data.ingredients);
    } catch (error) {
      console.error('Error identifying ingredients:', error);
      if (error.code === 'ECONNABORTED') {
        alert('Image processing timed out. Please try again.');
      } else {
        alert('Failed to identify ingredients');
      }
    } finally {
      setLoading(false);
      setLoadingStep('');
    }
  };

  const generateRecipe = async () => {
    if (!ingredients) return;

    setLoading(true);
    setLoadingStep('Generating recipe...');
    try {
      const response = await axios.post('http://localhost:3001/api/generate-recipe', {
        ingredients
      }, {
        timeout: 30000
      });
      setRecipe(response.data.recipe);
    } catch (error) {
      console.error('Error generating recipe:', error);
      if (error.code === 'ECONNABORTED') {
        alert('Recipe generation timed out. Please try again.');
      } else {
        alert('Failed to generate recipe');
      }
    } finally {
      setLoading(false);
      setLoadingStep('');
    }
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>🧑‍🍳 LocalLlama Chef</h1>
        <p>Your offline kitchen assistant</p>
      </header>

      <div className="container">
        {/* Image Upload Section */}
        <div className="section">
          <h2>1. Snap Your Ingredients</h2>
          <input
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleImageCapture}
          />
          {previewUrl && (
            <div className="image-preview">
              <img src={previewUrl} alt="Preview" />
            </div>
          )}
          <button onClick={identifyIngredients} disabled={!image || loading}>
            {loading && loadingStep === 'Analyzing image...' ? loadingStep : 'Identify Ingredients'}
          </button>
        </div>

        {/* Ingredients Section */}
        <div className="section">
          <h2>2. Identified Ingredients</h2>
          <textarea
            value={ingredients}
            onChange={(e) => setIngredients(e.target.value)}
            placeholder="Ingredients will appear here..."
            rows="3"
          />
        </div>

        {/* Recipe Section */}
        <div className="section">
          <h2>3. Generate Recipe</h2>
          <button onClick={generateRecipe} disabled={!ingredients || loading}>
            {loading && loadingStep === 'Generating recipe...' ? loadingStep : 'Generate Recipe'}
          </button>
          {recipe && (
            <div className="recipe-output">
              <h3>Your Recipe:</h3>
              <pre>{recipe}</pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;