const path = require('path');
const { getAppDataPath, getModelsPath } = require('./utils');
const fs = require('fs');
const fsPromises = fs.promises;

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
      return modelPath;
    }
  }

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
    }
  }

  return null;
}

// Function to initialize Llama
async function initializeLlama() {
  try {
    console.log('Initializing Llama...');

    // Yield to event loop so renderer can display loading UI
    await new Promise(resolve => setImmediate(resolve));

    // Check if model file exists (using async version to keep UI responsive)
    const modelPath = await getModelPathAsync();

    if (!modelPath) {
      console.log('No LLM model found. LLM processing will be disabled.');
      return null;
    }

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
    const model = await llama.loadModel({
      modelPath: modelPath
    });

    await runLlmSelfTest({ llama, model });

    console.log('Llama initialized successfully');
    return { llama, model };
  } catch (error) {
    console.error('Failed to initialize Llama:', error.message || error);
    return null;
  }
}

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
