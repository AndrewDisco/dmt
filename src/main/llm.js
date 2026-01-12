const path = require('path');
const { getAppDataPath, getModelsPath } = require('./utils');
const fs = require('fs');

// Check if model file exists
function getModelPath() {
  // First check the standard location
  const modelPath = path.join(getModelsPath(), 'llm', 'LFM2-350M-UD-Q2_K_XL.gguf');
  
  // Check if the model file exists
  if (fs.existsSync(modelPath)) {
    return modelPath;
  }
  
  // If not, check if there's a model in the models/llm directory
  const modelsDir = path.join(getModelsPath(), 'llm');
  if (fs.existsSync(modelsDir)) {
    const files = fs.readdirSync(modelsDir);
    const ggufFiles = files.filter(file => file.endsWith('.gguf'));
    if (ggufFiles.length > 0) {
      return path.join(modelsDir, ggufFiles[0]);
    }
  }
  
  return null;
}

// Function to initialize Llama
async function initializeLlama() {
  try {
    console.log('Initializing Llama...');

    // Check if model file exists
    const modelPath = getModelPath();

    if (!modelPath) {
      console.log('No LLM model found. LLM processing will be disabled.');
      return null;
    }

    console.log(`Using LLM model: ${modelPath}`);

    // TEMPORARY: Skip LLM initialization due to native module crash in Electron
    // The node-llama-cpp native module crashes during ES module import in Electron
    // TODO: Fix native module compatibility with Electron
    console.log('LLM initialization temporarily disabled - native module compatibility issue');
    return null;

    // Dynamically import node-llama-cpp
    // Use a child process to test if the module can be loaded
    console.log('Importing node-llama-cpp...');

    let getLlamaModule;
    try {
      // Set environment variable to help with library loading
      const nodeLlamaCppPath = require('path').join(__dirname, '../../node-llama-cpp');
      const libPath = require('path').join(nodeLlamaCppPath, 'llama/build/bin');
      if (process.env.LD_LIBRARY_PATH) {
        process.env.LD_LIBRARY_PATH = `${libPath}:${process.env.LD_LIBRARY_PATH}`;
      } else {
        process.env.LD_LIBRARY_PATH = libPath;
      }

      getLlamaModule = await import('node-llama-cpp');
    } catch (importErr) {
      console.error('Failed to import node-llama-cpp:', importErr.message || importErr);
      console.log('LLM processing will be disabled.');
      return null;
    }

    const { getLlama } = getLlamaModule;
    console.log('node-llama-cpp imported successfully');

    // Initialize Llama
    console.log('Getting Llama instance...');
    const llama = await getLlama();
    console.log('Llama instance obtained, loading model...');
    const model = await llama.loadModel({
      modelPath: modelPath
    });

    console.log('Llama initialized successfully');
    return { llama, model };
  } catch (error) {
    console.error('Failed to initialize Llama:', error.message || error);
    return null;
  }
}

// Function to process text with LLM
async function processTextWithLLM(text, llamaInstance) {
  try {
    // If LLM is not initialized, return a default score
    if (!llamaInstance) {
      console.log('LLM not initialized. Returning default score.');
      return 0.5;
    }
    
    console.log('Processing text with LLM...');
    
    // Dynamically import node-llama-cpp
    const { LlamaChatSession } = await import('node-llama-cpp');
    
    // Create a chat session
    const { model, llama } = llamaInstance;
    const context = await model.createContext();
    const session = new LlamaChatSession({
      contextSequence: context.getSequence()
    });
    
    // Create a prompt to evaluate the quality of the text
    const prompt = `Evaluate the quality of the following text on a scale from 0 to 1, where 0 is poor quality and 1 is excellent quality. Consider factors like grammar, coherence, structure, and overall readability. Respond only with a single decimal number between 0 and 1.

Text:
${text.substring(0, 1000)} // Limit text to 1000 characters to avoid token limits

Quality score:`;
    
    // Get the response
    const response = await session.prompt(prompt);
    
    // Extract the quality score from the response
    const scoreMatch = response.match(/0\.\d+/);
    if (scoreMatch) {
      const score = parseFloat(scoreMatch[0]);
      return Math.max(0, Math.min(1, score)); // Ensure score is between 0 and 1
    }
    
    // If we can't extract a score, return a default
    console.log('Could not extract quality score from LLM response. Returning default score.');
    return 0.5;
  } catch (error) {
    console.error('Failed to process text with LLM:', error);
    return 0.5; // Default score
  }
}

module.exports = {
  initializeLlama,
  processTextWithLLM,
  getModelPath
};