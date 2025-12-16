/**
 * LLM Initialization Module
 *
 * Provides initialization for the local LLM using node-llama-cpp.
 * This is the entry point for LLM capabilities in the application.
 */
const path = require('path');
const fs = require('fs');

/**
 * Get the path to the LLM model file
 */
function getLLMModelPath() {
  const possiblePaths = [
    path.join(process.cwd(), 'models', 'llm', 'Llama-3.2-1B-Instruct-Q4_K_M.gguf'),
    path.join(process.cwd(), 'models', 'llm', 'llama-3.2-1b-instruct-q4_k_m.gguf'),
    path.join(__dirname, '..', '..', 'models', 'llm', 'Llama-3.2-1B-Instruct-Q4_K_M.gguf'),
    path.join(process.resourcesPath || process.cwd(), 'models', 'llm', 'Llama-3.2-1B-Instruct-Q4_K_M.gguf')
  ];

  for (const modelPath of possiblePaths) {
    if (fs.existsSync(modelPath)) {
      return modelPath;
    }
  }

  // Check for any .gguf file in the models/llm directory
  const llmDir = path.join(process.cwd(), 'models', 'llm');
  if (fs.existsSync(llmDir)) {
    const files = fs.readdirSync(llmDir);
    const ggufFile = files.find(f => f.endsWith('.gguf'));
    if (ggufFile) {
      return path.join(llmDir, ggufFile);
    }
  }

  return null;
}

/**
 * Initialize the LLM using node-llama-cpp
 * @returns {Promise<{llama: Object, model: Object}|null>} LLM instance or null if initialization fails
 */
async function initializeLlama() {
  try {
    console.log('Initializing LLM...');

    // Dynamic import of node-llama-cpp
    const { getLlama, LlamaModel } = await import('node-llama-cpp');

    // Get model path
    const modelPath = getLLMModelPath();
    if (!modelPath) {
      console.log('LLM model not found. LLM features will be disabled.');
      return null;
    }

    console.log(`Loading LLM model: ${path.basename(modelPath)}`);

    // Get Llama instance
    const llama = await getLlama();

    // Load the model
    const model = await llama.loadModel({
      modelPath: modelPath,
      gpuLayers: -1 // Use GPU if available
    });

    console.log('LLM initialized successfully');

    return {
      llama,
      model
    };
  } catch (error) {
    console.error('Failed to initialize LLM:', error);
    return null;
  }
}

/**
 * Process text with LLM for quality analysis
 * @param {string} text - Text to analyze
 * @param {Object} llamaInstance - LLM instance from initializeLlama
 * @returns {Promise<number>} Quality score between 0 and 1
 */
async function processTextWithLLM(text, llamaInstance) {
  if (!llamaInstance || !llamaInstance.model) {
    console.log('LLM not initialized. Returning default score.');
    return 0.5;
  }

  try {
    const { LlamaChatSession } = await import('node-llama-cpp');
    const { model } = llamaInstance;

    const context = await model.createContext();
    const session = new LlamaChatSession({
      contextSequence: context.getSequence()
    });

    const prompt = `Evaluate the quality of the following text on a scale from 0 to 1. Consider grammar, coherence, and readability. Respond with just a number.

Text: ${text.substring(0, 1000)}

Quality score:`;

    const response = await session.prompt(prompt);

    const scoreMatch = response.match(/0\.\d+|1\.0|0|1/);
    if (scoreMatch) {
      return Math.max(0, Math.min(1, parseFloat(scoreMatch[0])));
    }

    return 0.5;
  } catch (error) {
    console.error('Error processing text with LLM:', error);
    return 0.5;
  }
}

module.exports = {
  initializeLlama,
  processTextWithLLM,
  getLLMModelPath
};
