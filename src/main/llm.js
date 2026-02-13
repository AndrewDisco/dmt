/**
 * LLM Initialization Module
 *
 * Provides initialization for the local LLM using node-llama-cpp.
 * This is the entry point for LLM capabilities in the application.
 */
const path = require('path');
const fs = require('fs');
const fsPromises = fs.promises;

<<<<<<< HEAD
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
=======
async function readGgufHeaderAsync(filePath) {
  let fd;
  try {
    fd = await fsPromises.open(filePath, 'r');
    const buf = Buffer.alloc(4);
    const { bytesRead } = await fd.read(buf, 0, 4, 0);
    if (bytesRead < 4) {
      return null;
    }
    return buf.toString('utf8');
  } catch (error) {
    return null;
  } finally {
    if (fd) await fd.close();
  }
}

// Sync version kept for compatibility with other modules
function readGgufHeader(filePath) {
  try {
    const fd = fs.openSync(filePath, 'r');
    const buf = Buffer.alloc(4);
    const bytesRead = fs.readSync(fd, buf, 0, 4, 0);
    fs.closeSync(fd);
    if (bytesRead < 4) {
      return null;
    }
    return buf.toString('utf8');
  } catch (error) {
    return null;
  }
}

async function isGitLfsPointerAsync(filePath) {
  try {
    const content = await fsPromises.readFile(filePath, 'utf8');
    const firstLine = content.split('\n')[0];
    return firstLine.trim() === 'version https://git-lfs.github.com/spec/v1';
  } catch (error) {
    return false;
  }
}

// Sync version kept for compatibility
function isGitLfsPointer(filePath) {
  try {
    const firstLine = fs.readFileSync(filePath, 'utf8').split('\n')[0];
    return firstLine.trim() === 'version https://git-lfs.github.com/spec/v1';
  } catch (error) {
    return false;
  }
}

// Async version - Check if model file exists
async function getModelPathAsync() {
  const modelsDir = path.join(getModelsPath(), 'llm');

  try {
    await fsPromises.access(modelsDir);
  } catch {
    return null;
  }

  const files = await fsPromises.readdir(modelsDir);
  const ggufFiles = files
    .filter((file) => file.toLowerCase().endsWith('.gguf'))
    .map((file) => path.join(modelsDir, file));

  for (const modelPath of ggufFiles) {
    // Yield between file checks to keep UI responsive
    await new Promise(resolve => setImmediate(resolve));

    if (await isGitLfsPointerAsync(modelPath)) {
      continue;
    }
    const header = await readGgufHeaderAsync(modelPath);
    if (header === 'GGUF') {
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
      return modelPath;
    }
  }

<<<<<<< HEAD
  // Check for any .gguf file in the models/llm directory
  const llmDir = path.join(process.cwd(), 'models', 'llm');
  if (fs.existsSync(llmDir)) {
    const files = fs.readdirSync(llmDir);
    const ggufFile = files.find(f => f.endsWith('.gguf'));
    if (ggufFile) {
      return path.join(llmDir, ggufFile);
=======
  return null;
}

// Sync version kept for compatibility
function getModelPath() {
  const modelsDir = path.join(getModelsPath(), 'llm');
  if (!fs.existsSync(modelsDir)) {
    return null;
  }

  const ggufFiles = fs.readdirSync(modelsDir)
    .filter((file) => file.toLowerCase().endsWith('.gguf'))
    .map((file) => path.join(modelsDir, file));

  for (const modelPath of ggufFiles) {
    if (isGitLfsPointer(modelPath)) {
      continue;
    }
    const header = readGgufHeader(modelPath);
    if (header === 'GGUF') {
      return modelPath;
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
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
<<<<<<< HEAD
    console.log('Initializing LLM...');

    // Dynamic import of node-llama-cpp
    const { getLlama, LlamaModel } = await import('node-llama-cpp');

    // Get model path
    const modelPath = getLLMModelPath();
=======
    console.log('Initializing Llama...');

    // Yield to event loop so renderer can display loading UI
    await new Promise(resolve => setImmediate(resolve));

    // Check if model file exists (using async version to keep UI responsive)
    const modelPath = await getModelPathAsync();

>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
    if (!modelPath) {
      console.log('LLM model not found. LLM features will be disabled.');
      return null;
    }

<<<<<<< HEAD
    console.log(`Loading LLM model: ${path.basename(modelPath)}`);

    // Get Llama instance
    const llama = await getLlama();

    // Load the model
=======
    console.log(`Using LLM model: ${modelPath}`);

    // Yield again before validation checks
    await new Promise(resolve => setImmediate(resolve));

    if (await isGitLfsPointerAsync(modelPath)) {
      console.error('LLM model is a Git LFS pointer. Download the actual GGUF model file (e.g., run `git lfs pull` or replace the file).');
      return null;
    }

    const header = await readGgufHeaderAsync(modelPath);
    if (header !== 'GGUF') {
      console.error(`LLM model file does not appear to be a valid GGUF file. Header: ${header || 'unknown'}`);
      return null;
    }

    // Dynamically import node-llama-cpp
    // Use a child process to test if the module can be loaded
    console.log('Importing node-llama-cpp...');

    let getLlamaModule;
    try {
      // Set environment variable to help with library loading
      const nodeLlamaCppPath = require('path').join(__dirname, '../../node-llama-cpp');
      const libPath = require('path').join(nodeLlamaCppPath, 'llama/build/bin');
      if (fs.existsSync(libPath)) {
        if (process.env.LD_LIBRARY_PATH) {
          process.env.LD_LIBRARY_PATH = `${libPath}:${process.env.LD_LIBRARY_PATH}`;
        } else {
          process.env.LD_LIBRARY_PATH = libPath;
        }
      }

      getLlamaModule = await import('node-llama-cpp');
    } catch (importErr) {
      console.error('Failed to import node-llama-cpp:', importErr.message || importErr);
      console.log('LLM processing will be disabled.');
      return null;
    }

    const { getLlama } = getLlamaModule;
    console.log('node-llama-cpp imported successfully');

    // Yield before Llama initialization
    await new Promise(resolve => setImmediate(resolve));

    // Initialize Llama
    console.log('Getting Llama instance...');
    const llama = await getLlama({
      build: 'never',
      usePrebuiltBinaries: true,
      skipDownload: true,
      progressLogs: true
    });

    // Yield before model loading (the heaviest operation)
    await new Promise(resolve => setImmediate(resolve));

    console.log('Llama instance obtained, loading model...');
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
    const model = await llama.loadModel({
      modelPath: modelPath,
      gpuLayers: -1 // Use GPU if available
    });

<<<<<<< HEAD
    console.log('LLM initialized successfully');

    return {
      llama,
      model
    };
  } catch (error) {
    console.error('Failed to initialize LLM:', error);
=======
    await runLlmSelfTest({ llama, model });

    console.log('Llama initialized successfully');
    return { llama, model };
  } catch (error) {
    console.error('Failed to initialize Llama:', error.message || error);
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
    return null;
  }
}

<<<<<<< HEAD
/**
 * Process text with LLM for quality analysis
 * @param {string} text - Text to analyze
 * @param {Object} llamaInstance - LLM instance from initializeLlama
 * @returns {Promise<number>} Quality score between 0 and 1
 */
=======
async function runLlmSelfTest({ llama, model }) {
  const { LlamaChatSession } = await import('node-llama-cpp');
  const context = await model.createContext({ contextSize: 256 });
  try {
    const session = new LlamaChatSession({ contextSequence: context.getSequence() });
    const reply = await session.prompt('Reply with OK.');
    if (typeof reply !== 'string' || reply.trim().length === 0) {
      throw new Error('Empty self-test response');
    }
  } finally {
    if (context && typeof context.dispose === 'function') {
      await context.dispose();
    }
  }
}

// Function to process text with LLM
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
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
<<<<<<< HEAD
  getLLMModelPath
=======
  getModelPath
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
};
