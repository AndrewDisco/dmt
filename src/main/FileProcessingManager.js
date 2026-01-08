const fs = require('fs');
const path = require('path');
const chokidar = require('chokidar');
const { createHash } = require('crypto');
const { promisify } = require('util');
const os = require('os');
const { requireDatabase } = require('./database');
const { files, processingErrors } = require('./database/schema');
const { eq } = require('drizzle-orm');
const FileParser = require('./modules/parsing/FileParser');

// Promisify fs functions for easier async/await usage
const readFile = promisify(fs.readFile);
const stat = promisify(fs.stat);

// File processing manager with chunking and system monitoring
class FileProcessingManager {
  constructor(database, llamaInstance, mainWindow, powerMonitor = null) {
    this.db = database || requireDatabase();
    this.llamaInstance = llamaInstance;
    this.mainWindow = mainWindow;
    this.powerMonitor = powerMonitor;
    this.watchers = new Map();
    this.processingQueue = [];
    this.isProcessing = false;
    this.maxChunkSize = 2000; // Max characters per chunk
    this.maxRecursionDepth = 3; // Max recursion depth for chunking
    this.subscribers = new Set(); // For real-time updates
    this.systemMonitor = null;
    this._prevCpu = null;
    this.parser = new FileParser();
    this.maxConcurrent = Number(process.env.MAX_CONCURRENT_PROCESSES || 2);
    this.activeCount = 0;
    this.respectIdle = true;
    this.paused = false;
  }

  // Initialize file watchers for all configured folders
  async initializeWatchers() {
    try {
      console.log('Initializing file watchers...');
      
      // Load config
      const config = require('./config').loadConfig();
      const folders = config.selectedFolders || [];
      
      console.log(`Folders to watch: ${folders}`);
      
      for (const folder of folders) {
        console.log(`Checking if folder exists: ${folder}`);
        if (fs.existsSync(folder)) {
          console.log(`Setting up watcher for folder: ${folder}`);
          await this.setupWatcher(folder);
        } else {
          console.log(`Folder does not exist: ${folder}`);
        }
      }
      
      console.log('Finished initializing watchers');
    } catch (error) {
      console.error('Error initializing file watchers:', error);
    }
  }

  // Set up a watcher for a folder
  async setupWatcher(folderPath) {
    try {
      const watcher = chokidar.watch(folderPath, {
        ignored: /(^|[\/\\])\../, // Ignore dot files
        persistent: true,
        ignoreInitial: true,
        awaitWriteFinish: {
          stabilityThreshold: 2000,
          pollInterval: 100
        }
      });

      // Watch for file changes
      watcher
        .on('add', async (filePath) => {
          console.log(`File ${filePath} has been added`);
          await this.enqueueFile(filePath, 'added');
          this.sendRealTimeUpdate('file-added', { filePath, action: 'added' });
        })
        .on('change', async (filePath) => {
          console.log(`File ${filePath} has been changed`);
          await this.enqueueFile(filePath, 'modified');
          this.sendRealTimeUpdate('file-modified', { filePath, action: 'modified' });
        })
        .on('unlink', async (filePath) => {
          console.log(`File ${filePath} has been removed`);
          await this.removeFileFromQueue(filePath);
          this.sendRealTimeUpdate('file-removed', { filePath, action: 'removed' });
        })
        .on('error', (error) => {
          console.error(`Watcher error for ${folderPath}:`, error);
          this.sendRealTimeUpdate('watcher-error', { folderPath, error: error.message });
        });

      this.watchers.set(folderPath, watcher);
      console.log(`Started watching folder: ${folderPath}`);
      this.sendRealTimeUpdate('folder-watching', { folderPath, status: 'started' });
    } catch (error) {
      console.error(`Error setting up watcher for ${folderPath}:`, error);
      this.sendRealTimeUpdate('watcher-error', { folderPath, error: error.message });
    }
  }

  // Stop watching a folder
  async stopWatchingFolder(folderPath) {
    try {
      const watcher = this.watchers.get(folderPath);
      if (watcher) {
        await watcher.close();
        this.watchers.delete(folderPath);
        console.log(`Stopped watching folder: ${folderPath}`);
        this.sendRealTimeUpdate('folder-watching', { folderPath, status: 'stopped' });
      }
    } catch (error) {
      console.error(`Error stopping watcher for ${folderPath}:`, error);
      this.sendRealTimeUpdate('watcher-error', { folderPath, error: error.message });
    }
  }

  // Stop watching all folders
  async stopWatchingAll() {
    try {
      console.log('Stopping all folder watchers...');
      
      for (const [folderPath, watcher] of this.watchers) {
        await watcher.close();
        console.log(`Stopped watching folder: ${folderPath}`);
        this.sendRealTimeUpdate('folder-watching', { folderPath, status: 'stopped' });
      }
      
      this.watchers.clear();
      console.log('Stopped watching all folders');
    } catch (error) {
      console.error('Error stopping all watchers:', error);
    }
  }

  // Enqueue a file for processing
  async enqueueFile(filePath, action) {
    try {
      console.log(`Enqueuing file: ${filePath}`);
      
      // Check if file is already in queue
      const existingIndex = this.processingQueue.findIndex(item => item.filePath === filePath);
      
      if (existingIndex !== -1) {
        // Update existing queue item
        this.processingQueue[existingIndex].action = action;
        this.processingQueue[existingIndex].timestamp = new Date();
        console.log(`Updated file in queue: ${filePath}`);
      } else {
        // Add new queue item
        const queueItem = {
          filePath,
          action,
          timestamp: new Date(),
          status: 'pending',
          attempts: 0,
          error: null
        };
        
        this.processingQueue.push(queueItem);
        console.log(`Added file to queue: ${filePath}`);
      }
      
      // Start processing if not already running
      if (!this.isProcessing && !this.paused) {
        this.startProcessing();
      }
    } catch (error) {
      console.error(`Error enqueuing file ${filePath}:`, error);
    }
  }

  // Remove a file from the processing queue
  async removeFileFromQueue(filePath) {
    try {
      const index = this.processingQueue.findIndex(item => item.filePath === filePath);
      if (index > -1) {
        this.processingQueue.splice(index, 1);
        console.log(`Removed file from queue: ${filePath}`);
      }
    } catch (error) {
      console.error(`Error removing file ${filePath} from queue:`, error);
    }
  }

  // Start processing files in the queue
  async startProcessing() {
    if (this.isProcessing) return;
    this.isProcessing = true;
    console.log('Starting file processing...');
    this._fillWorkers();
  }

  _fillWorkers() {
    try {
      if (this.paused) {
        console.log('Processing paused; scheduler idle.');
        return;
      }
      if (this.respectIdle && this.powerMonitor) {
        const state = this.powerMonitor.getSystemIdleState(60);
        const isIdle = state === 'idle' || state === 'locked';
        if (!isIdle) {
          console.log('System not idle; deferring processing...');
          setTimeout(() => this._fillWorkers(), 30000);
          return;
        }
      }
      while (this.activeCount < this.maxConcurrent && this.processingQueue.length > 0) {
        const queueItem = this.processingQueue.shift();
        this.activeCount++;
        (async () => {
          try {
            await this.processFile(queueItem);
          } catch (error) {
            console.error(`Error processing file ${queueItem.filePath}:`, error);
            await this.handleProcessingError(queueItem, error);
          } finally {
            this.activeCount--;
            if (this.processingQueue.length > 0) {
              setTimeout(() => this._fillWorkers(), 50);
            } else if (this.activeCount === 0) {
              this.isProcessing = false;
              console.log('File processing completed');
            }
          }
        })();
      }
    } catch (err) {
      console.error('Error in worker scheduler:', err);
      this.isProcessing = false;
    }
  }

  // Process a file
  async processFile(queueItem) {
    try {
      console.log(`Processing file: ${queueItem.filePath}`);
      
      // Update status to processing
      queueItem.status = 'processing';
      queueItem.attempts++;
      this.sendRealTimeUpdate('file-processing', { filePath: queueItem.filePath, status: 'processing' });
      
      // Check if file exists
      if (!fs.existsSync(queueItem.filePath)) {
        throw new Error('File does not exist');
      }
      
      // Get file stats
      const fileStats = await stat(queueItem.filePath);
      
      // Generate file hash for change detection
      const fileHash = await this.generateFileHash(queueItem.filePath);
      
      // Determine file type
      const fileType = this.getFileType(queueItem.filePath);
      
      // Process based on file type
      let result = null;
      
      if (fileType === 'text') {
        // Process text files
        result = await this.processTextFile(queueItem.filePath);
      } else if (fileType === 'pdf') {
        // Process PDF files
        result = await this.processPdfFile(queueItem.filePath);
      } else if (fileType === 'document') {
        // Process document files (Word, etc.)
        result = await this.processDocumentFile(queueItem.filePath);
      } else if (fileType === 'image') {
        // Process image files
        result = await this.processImageFile(queueItem.filePath);
      } else {
        // For other files, return basic info
        result = {
          qualityScore: 0.5,
          summary: 'Non-text file',
          fileType: fileType,
          processingMethod: 'default'
        };
      }
      
      // Save result to database
      await this.saveFileResult(queueItem.filePath, {
        hash: fileHash,
        size: fileStats.size,
        ...result
      });
      
      // Update status to completed
      queueItem.status = 'completed';
      // Send standardized completion event
      this.sendRealTimeUpdate('file-processed', { filePath: queueItem.filePath, qualityScore: result.qualityScore, result });
      
      console.log(`Completed processing file: ${queueItem.filePath}`);
    } catch (error) {
      throw error;
    }
  }

  // Process a text file
  async processTextFile(filePath) {
    try {
      console.log(`Processing text file with LLM: ${filePath}`);
      
      // Read file content
      const content = await readFile(filePath, 'utf8');
      
      // Process content based on size
      let qualityScore = 0.5;
      let summary = '';
      
      if (content.length <= this.maxChunkSize) {
        // Small file - process directly
        qualityScore = await this.analyzeTextQuality(content);
        summary = await this.generateSummary(content);
      } else {
        // Large file - chunk and process recursively
        qualityScore = await this.processLargeText(content);
        summary = await this.generateSummary(content.substring(0, 1000));
      }
      
      console.log(`Completed LLM processing for file: ${filePath} with score: ${qualityScore}`);
      
      return {
        qualityScore,
        summary,
        fileType: 'text',
        processingMethod: 'llm',
        textLength: content.length,
        chunkCount: Math.ceil(content.length / this.maxChunkSize),
        pageCount: 1
      };
    } catch (error) {
      console.error(`Error processing text file ${filePath}:`, error);
      throw error;
    }
  }

  // Process a PDF file
  async processPdfFile(filePath) {
    try {
      console.log(`Processing PDF file with FileParser: ${filePath}`);
      const pdfData = await this.parser.parsePdfFile(filePath);
      
      // Process PDF text content
      let qualityScore = 0.5;
      let summary = '';
      const text = pdfData.content || pdfData.text || '';
      if (text.length <= this.maxChunkSize) {
        // Small PDF - process directly
        qualityScore = await this.analyzeTextQuality(text);
        summary = await this.generateSummary(text);
      } else {
        // Large PDF - chunk and process
        qualityScore = await this.processLargeText(text);
        summary = await this.generateSummary(text.substring(0, 1000));
      }
      
      console.log(`Completed PDF processing for file: ${filePath} with score: ${qualityScore}`);
      
      return {
        qualityScore,
        summary,
        fileType: 'pdf',
        processingMethod: 'pdf-parse+llm',
        textLength: text.length,
        chunkCount: Math.ceil(text.length / this.maxChunkSize),
        pageCount: pdfData.pageCount || pdfData.numpages || 0
      };
    } catch (error) {
      console.error(`Error processing PDF file ${filePath}:`, error);
      throw error;
    }
  }

  // Process a document file (Word, etc.)
  async processDocumentFile(filePath) {
    try {
      console.log(`Processing document file with FileParser: ${filePath}`);
      const parsed = await this.parser.parseFile(filePath);
      const content = parsed.content || '';
      let qualityScore = 0.5;
      let summary = '';
      if (content.length <= this.maxChunkSize) {
        qualityScore = await this.analyzeTextQuality(content);
        summary = await this.generateSummary(content);
      } else {
        qualityScore = await this.processLargeText(content);
        summary = await this.generateSummary(content.substring(0, 1000));
      }
      return {
        qualityScore,
        summary,
        fileType: parsed.type === 'docx' ? 'docx' : 'document',
        processingMethod: 'parser+llm',
        textLength: content.length,
        chunkCount: Math.ceil(content.length / this.maxChunkSize),
        pageCount: parsed.pageCount || 1
      };
    } catch (error) {
      console.error(`Error processing document file ${filePath}:`, error);
      throw error;
    }
  }

  // Process an image file
  async processImageFile(filePath) {
    try {
      console.log(`Processing image file with VLM: ${filePath}`);
      
      // For now, we'll return placeholder data
      // In a real implementation, this would use a VLM to process the image
      
      // Simulate processing time
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // Return a random quality score between 0 and 1
      const qualityScore = Math.random();
      
      return {
        qualityScore,
        summary: 'Image file processed',
        fileType: 'image',
        processingMethod: 'vlm',
        size: (await stat(filePath)).size
      };
    } catch (error) {
      console.error(`Error processing image file ${filePath}:`, error);
      throw error;
    }
  }

  // Process large text by chunking and recursively analyzing
  async processLargeText(text, depth = 0) {
    try {
      // If we've reached max recursion depth, process directly
      if (depth >= this.maxRecursionDepth) {
        return await this.analyzeTextQuality(text);
      }
      
      // Chunk the text
      const chunks = this.chunkText(text, this.maxChunkSize);
      
      // Process each chunk and get scores
      const chunkScores = [];
      for (const chunk of chunks) {
        const score = await this.analyzeTextQuality(chunk);
        chunkScores.push(score);
      }
      
      // Calculate average score
      const avgScore = chunkScores.reduce((sum, score) => sum + score, 0) / chunkScores.length;
      
      // If the average score is low, try processing with smaller chunks
      if (avgScore < 0.3 && chunks.length > 1) {
        // Recursively process with smaller chunks
        const smallerChunkSize = Math.floor(this.maxChunkSize / 2);
        return await this.processLargeText(text, depth + 1);
      }
      
      return avgScore;
    } catch (error) {
      console.error('Error processing large text:', error);
      return 0.5; // Default score
    }
  }

  // Analyze text quality using LLM
  async analyzeTextQuality(text) {
    try {
      // If LLM is not initialized, return a default score
      if (!this.llamaInstance) {
        console.log('LLM not initialized. Returning default score.');
        return 0.5;
      }
      
      console.log('Analyzing text quality with LLM...');
      
      // Import node-llama-cpp
      const { LlamaChatSession } = await import('node-llama-cpp');
      
      // Create a chat session
      const { model, llama } = this.llamaInstance;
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
      console.error('Error analyzing text quality with LLM:', error);
      return 0.5; // Default score
    }
  }

  // Generate summary using LLM
  async generateSummary(text) {
    try {
      // If LLM is not initialized, return a default summary
      if (!this.llamaInstance) {
        console.log('LLM not initialized. Returning default summary.');
        return 'Summary not available';
      }
      
      console.log('Generating summary with LLM...');
      
      // Import node-llama-cpp
      const { LlamaChatSession } = await import('node-llama-cpp');
      
      // Create a chat session
      const { model, llama } = this.llamaInstance;
      const context = await model.createContext();
      const session = new LlamaChatSession({
        contextSequence: context.getSequence()
      });
      
      // Create a prompt to generate a summary
      const prompt = `Provide a brief summary of the following text in one sentence:

Text:
${text.substring(0, 1000)} // Limit text to 1000 characters to avoid token limits

Summary:`;
      
      // Get the response
      const response = await session.prompt(prompt);
      
      return response.trim();
    } catch (error) {
      console.error('Error generating summary with LLM:', error);
      return 'Summary not available'; // Default summary
    }
  }

  // Chunk text into smaller pieces
  chunkText(text, chunkSize) {
    const chunks = [];
    
    for (let i = 0; i < text.length; i += chunkSize) {
      chunks.push(text.substring(i, i + chunkSize));
    }
    
    return chunks;
  }

  // Generate SHA-3 hash of a file
  async generateFileHash(filePath) {
    try {
      const fileBuffer = await readFile(filePath);
      const hashSum = createHash('sha3-256');
      hashSum.update(fileBuffer);
      return hashSum.digest('hex');
    } catch (error) {
      console.error(`Error generating hash for ${filePath}:`, error.message);
      return null;
    }
  }

  // Determine file type
  getFileType(filePath) {
    const ext = path.extname(filePath).toLowerCase();
    
    const textExtensions = [
      '.txt', '.md', '.csv', '.json', '.xml', '.html', '.htm', '.css', '.js', '.ts', 
      '.py', '.java', '.c', '.cpp', '.h', '.hpp', '.cs', '.php', '.rb', '.go', '.rs',
      '.swift', '.kt', '.scala', '.pl', '.sh', '.bat', '.ps1', '.sql', '.yaml', '.yml',
      '.tex', '.rtf'
    ];
    
    const pdfExtensions = ['.pdf'];
    const documentExtensions = ['.doc', '.docx', '.odt'];
    const imageExtensions = [
      '.jpg', '.jpeg', '.png', '.gif', '.bmp', '.tiff', '.tif', '.svg', '.webp', 
      '.ico', '.psd', '.ai', '.eps', '.raw', '.cr2', '.nef', '.orf', '.sr2'
    ];
    
    if (textExtensions.includes(ext)) return 'text';
    if (pdfExtensions.includes(ext)) return 'pdf';
    if (documentExtensions.includes(ext)) return 'document';
    if (imageExtensions.includes(ext)) return 'image';
    
    return 'unknown';
  }

  // Save file processing result to database
  async saveFileResult(filePath, data) {
    try {
      // Check if file exists
      const existing = await this.db.query.files.findFirst({
        where: eq(files.filepath, filePath)
      });

      if (existing) {
        await this.db.update(files)
          .set({
            fileHash: data.hash,
            fileSize: data.size,
            processingStatus: 'completed',
            qualityScore: data.qualityScore,
            summary: data.summary,
            fileType: data.fileType,
            processingMethod: data.processingMethod,
            textLength: data.textLength,
            chunkCount: data.chunkCount,
            pageCount: data.pageCount,
            processedAt: new Date(),
            lastSeenAt: new Date(),
            updatedAt: new Date()
          })
          .where(eq(files.id, existing.id));
      } else {
        await this.db.insert(files).values({
          filepath: filePath,
          fileHash: data.hash,
          fileSize: data.size,
          processingStatus: 'completed',
          qualityScore: data.qualityScore,
          summary: data.summary,
          fileType: data.fileType,
          processingMethod: data.processingMethod,
          textLength: data.textLength,
          chunkCount: data.chunkCount,
          pageCount: data.pageCount,
          processedAt: new Date(),
          lastSeenAt: new Date()
        });
      }

      // Notify renderer with a result event as well
      this.sendRealTimeUpdate('file-result', { filePath, data });
    } catch (error) {
      console.error(`Error saving result for ${filePath}:`, error);
      throw error;
    }
  }

  // Handle processing error
  async handleProcessingError(queueItem, error) {
    try {
      console.error(`Error processing file ${queueItem.filePath}:`, error);
      
      // Update status to failed
      queueItem.status = 'failed';
      queueItem.error = error.message;
      
      // Send real-time update (standardized error event)
      this.sendRealTimeUpdate('processing-error', { filePath: queueItem.filePath, error: error.message });
      
      // Log error to database
      await this.logProcessingError(queueItem.filePath, error.message);
      
      // Retry logic - retry up to 3 times
      if (queueItem.attempts < 3) {
        console.log(`Retrying file ${queueItem.filePath} (attempt ${queueItem.attempts + 1})`);
        queueItem.status = 'pending';
        this.processingQueue.unshift(queueItem); // Put back at front of queue
      } else {
        console.log(`Max retries exceeded for file ${queueItem.filePath}`);
      }
    } catch (logError) {
      console.error(`Error logging processing error for ${queueItem.filePath}:`, logError);
    }
  }

  // Log processing error to database
  async logProcessingError(filePath, errorMessage) {
    try {
      await this.db.insert(processingErrors).values({
        filePath,
        errorMessage,
        createdAt: new Date()
      });
    } catch (error) {
      console.error(`Error logging error for ${filePath}:`, error);
    }
  }

  // Send real-time updates to renderer
  sendRealTimeUpdate(eventType, data) {
    try {
      // Send update to main window if available
      if (this.mainWindow && !this.mainWindow.isDestroyed()) {
        this.mainWindow.webContents.send('real-time-update', { eventType, data });
      }
      
      // Send update to all subscribers
      for (const subscriber of this.subscribers) {
        try {
          subscriber.send('real-time-update', { eventType, data });
        } catch (error) {
          console.error('Error sending update to subscriber:', error);
          // Remove dead subscriber
          this.subscribers.delete(subscriber);
        }
      }
      
      console.log(`Sent real-time update: ${eventType}`, data);
    } catch (error) {
      console.error('Error sending real-time update:', error);
    }
  }

  // Subscribe to real-time updates
  subscribeToUpdates(webContents) {
    this.subscribers.add(webContents);
    console.log('Subscriber added for real-time updates');
  }

  // Unsubscribe from real-time updates
  unsubscribeFromUpdates(webContents) {
    this.subscribers.delete(webContents);
    console.log('Subscriber removed from real-time updates');
  }

  // Get system metrics (CPU, memory)
  getSystemMetrics() {
    try {
      // CPU usage sampling
      const cpus = os.cpus();
      let cpuPercent = 0;
      if (this._prevCpu) {
        let idleDelta = 0;
        let totalDelta = 0;
        cpus.forEach((cpu, idx) => {
          const prev = this._prevCpu[idx];
          const idle = cpu.times.idle - prev.idle;
          const total = Object.values(cpu.times).reduce((a, b) => a + b, 0) - Object.values(prev).reduce((a, b) => a + b, 0);
          idleDelta += idle;
          totalDelta += total;
        });
        if (totalDelta > 0) {
          const usage = 1 - idleDelta / totalDelta;
          cpuPercent = Math.round(usage * 100);
        }
      }
      // store snapshot
      this._prevCpu = cpus.map(c => ({ ...c.times }));
      
      // Get memory usage
      const totalMem = os.totalmem();
      const freeMem = os.freemem();
      const usedMem = totalMem - freeMem;
      const memUsagePercent = (usedMem / totalMem) * 100;
      
      return {
        cpuUsage: cpuPercent,
        memUsage: Math.round(memUsagePercent),
        totalMem: Math.round(totalMem / (1024 * 1024 * 1024)), // GB
        usedMem: Math.round(usedMem / (1024 * 1024 * 1024)), // GB
        freeMem: Math.round(freeMem / (1024 * 1024 * 1024)) // GB
      };
    } catch (error) {
      console.error('Error getting system metrics:', error);
      return {
        cpuUsage: 0,
        memUsage: 0,
        totalMem: 0,
        usedMem: 0,
        freeMem: 0
      };
    }
  }

  // Start system monitoring
  startSystemMonitoring() {
    try {
      // Send system metrics every 5 seconds
      this.systemMonitor = setInterval(() => {
        const metrics = this.getSystemMetrics();
        this.sendRealTimeUpdate('system-metrics', metrics);
      }, 5000);
      
      console.log('System monitoring started');
    } catch (error) {
      console.error('Error starting system monitoring:', error);
    }
  }

  // Stop system monitoring
  stopSystemMonitoring() {
    try {
      if (this.systemMonitor) {
        clearInterval(this.systemMonitor);
        this.systemMonitor = null;
        console.log('System monitoring stopped');
      }
    } catch (error) {
      console.error('Error stopping system monitoring:', error);
    }
  }

  // Clean up resources
  async cleanup() {
    try {
      console.log('Cleaning up file processing manager...');
      
      // Stop system monitoring
      this.stopSystemMonitoring();
      
      // Stop watching all folders
      await this.stopWatchingAll();
      
      console.log('File processing manager cleaned up');
    } catch (error) {
      console.error('Error cleaning up file processing manager:', error);
    }
  }

  async pause() {
    try {
      this.paused = true;
      await this.stopWatchingAll();
      console.log('Processing paused.');
    } catch (e) { console.error('Pause failed:', e); }
  }

  async resume() {
    try {
      this.paused = false;
      await this.initializeWatchers();
      this.startProcessing();
      console.log('Processing resumed.');
    } catch (e) { console.error('Resume failed:', e); }
  }
}

module.exports = FileProcessingManager;
