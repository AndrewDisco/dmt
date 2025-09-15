const fs = require('fs');
const path = require('path');
const chokidar = require('chokidar');
const { createHash } = require('crypto');
const { promisify } = require('util');

// Promisify fs functions for easier async/await usage
const readFile = promisify(fs.readFile);
const stat = promisify(fs.stat);

// File processing manager
class FileProcessingManager {
  constructor(database, llamaInstance, mainWindow) {
    this.db = database;
    this.llamaInstance = llamaInstance;
    this.mainWindow = mainWindow; // Add mainWindow reference
    this.watchers = new Map();
    this.processingQueue = [];
    this.isProcessing = false;
    this.maxChunkSize = 2000; // Max characters per chunk
    this.maxRecursionDepth = 3; // Max recursion depth for chunking
    this.subscribers = new Set(); // For real-time updates
  }

  // Initialize file watchers for all configured folders
  async initializeWatchers() {
    try {
      console.log('Loading config...');
      const config = require('./config').loadConfig();
      console.log('Config loaded:', config);
      const folders = config.selectedFolders || [];
      console.log('Folders to watch:', folders);
      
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
          // Send real-time update to renderer
          this.sendRealTimeUpdate('file-added', { filePath, action: 'added' });
        })
        .on('change', async (filePath) => {
          console.log(`File ${filePath} has been changed`);
          await this.enqueueFile(filePath, 'modified');
          // Send real-time update to renderer
          this.sendRealTimeUpdate('file-modified', { filePath, action: 'modified' });
        })
        .on('unlink', async (filePath) => {
          console.log(`File ${filePath} has been removed`);
          await this.removeFileFromQueue(filePath);
          // Send real-time update to renderer
          this.sendRealTimeUpdate('file-removed', { filePath, action: 'removed' });
        })
        .on('error', (error) => {
          console.error(`Watcher error for ${folderPath}:`, error);
          // Send real-time update to renderer
          this.sendRealTimeUpdate('watcher-error', { folderPath, error: error.message });
        });

      this.watchers.set(folderPath, watcher);
      console.log(`Started watching folder: ${folderPath}`);
      
      // Send real-time update to renderer
      this.sendRealTimeUpdate('folder-watching', { folderPath, status: 'started' });
    } catch (error) {
      console.error(`Error setting up watcher for ${folderPath}:`, error);
      // Send real-time update to renderer
      this.sendRealTimeUpdate('watcher-error', { folderPath, error: error.message });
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

  // Enqueue a file for processing
  async enqueueFile(filePath, action) {
    try {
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
      if (!this.isProcessing) {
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
      if (index !== -1) {
        this.processingQueue.splice(index, 1);
        console.log(`Removed file from queue: ${filePath}`);
      }
    } catch (error) {
      console.error(`Error removing file from queue ${filePath}:`, error);
    }
  }

  // Start processing the queue
  async startProcessing() {
    if (this.isProcessing) {
      return;
    }
    
    this.isProcessing = true;
    console.log('Starting file processing queue...');
    
    while (this.processingQueue.length > 0) {
      const queueItem = this.processingQueue.shift();
      
      try {
        await this.processFile(queueItem);
      } catch (error) {
        console.error(`Error processing file ${queueItem.filePath}:`, error);
        await this.handleProcessingError(queueItem, error);
      }
      
      // Small delay to prevent blocking
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    
    this.isProcessing = false;
    console.log('File processing queue completed');
  }

  // Process a single file
  async processFile(queueItem) {
    try {
      console.log(`Processing file: ${queueItem.filePath}`);
      
      // Update status to processing
      queueItem.status = 'processing';
      queueItem.attempts++;
      
      // Check if file exists
      if (!fs.existsSync(queueItem.filePath)) {
        throw new Error('File does not exist');
      }
      
      // Get file stats
      const fileStats = await stat(queueItem.filePath);
      
      // Generate file hash for change detection
      const fileHash = await this.generateFileHash(queueItem.filePath);
      
      // Check if file has been processed before and hasn't changed
      const existingRecord = await this.getFileRecord(queueItem.filePath);
      if (existingRecord && existingRecord.hash === fileHash) {
        console.log(`File ${queueItem.filePath} unchanged, skipping processing`);
        queueItem.status = 'completed';
        return;
      }
      
      // Determine file type
      const fileType = this.getFileType(queueItem.filePath);
      
      // Process based on file type
      let result = null;
      
      if (fileType === 'text') {
        result = await this.processTextFile(queueItem.filePath);
      } else if (fileType === 'pdf') {
        result = await this.processPdfFile(queueItem.filePath);
      } else if (fileType === 'document') {
        result = await this.processDocumentFile(queueItem.filePath);
      } else if (fileType === 'image') {
        result = await this.processImageFile(queueItem.filePath);
      } else {
        // For other files, create a basic record
        result = {
          qualityScore: 0.5,
          summary: 'Non-text file',
          fileType: fileType,
          processingMethod: 'default'
        };
      }
      
      // Save processing result
      await this.saveFileRecord(queueItem.filePath, {
        hash: fileHash,
        size: fileStats.size,
        modified: fileStats.mtime,
        ...result
      });
      
      queueItem.status = 'completed';
      console.log(`Completed processing file: ${queueItem.filePath}`);
    } catch (error) {
      throw error;
    }
  }

  // Process a text file
  async processTextFile(filePath) {
    try {
      console.log(`Processing text file: ${filePath}`);
      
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
        const chunks = this.chunkText(content, this.maxChunkSize);
        const chunkScores = [];
        let combinedSummary = '';
        
        for (let i = 0; i < chunks.length; i++) {
          const chunkScore = await this.analyzeTextQuality(chunks[i]);
          chunkScores.push(chunkScore);
          
          // Generate summary for first few chunks or if score is high
          if (i < 3 || chunkScore > 0.7) {
            const chunkSummary = await this.generateSummary(chunks[i]);
            combinedSummary += chunkSummary + ' ';
          }
        }
        
        // Calculate average quality score
        qualityScore = chunkScores.reduce((sum, score) => sum + score, 0) / chunkScores.length;
        summary = combinedSummary.trim() || 'Large document processed';
      }
      
      return {
        qualityScore,
        summary,
        fileType: 'text',
        processingMethod: 'llm',
        textLength: content.length,
        chunkCount: content.length > this.maxChunkSize ? Math.ceil(content.length / this.maxChunkSize) : 1
      };
    } catch (error) {
      console.error(`Error processing text file ${filePath}:`, error);
      throw error;
    }
  }

  // Process a PDF file
  async processPdfFile(filePath) {
    try {
      console.log(`Processing PDF file: ${filePath}`);
      
      // Import pdf-parse
      const pdfParse = require('pdf-parse');
      
      // Read PDF file
      const dataBuffer = await readFile(filePath);
      const pdfData = await pdfParse(dataBuffer);
      
      // Process PDF text content
      let qualityScore = 0.5;
      let summary = '';
      
      if (pdfData.text.length <= this.maxChunkSize) {
        // Small PDF - process directly
        qualityScore = await this.analyzeTextQuality(pdfData.text);
        summary = await this.generateSummary(pdfData.text);
      } else {
        // Large PDF - chunk and process
        const chunks = this.chunkText(pdfData.text, this.maxChunkSize);
        const chunkScores = [];
        let combinedSummary = '';
        
        for (let i = 0; i < chunks.length; i++) {
          const chunkScore = await this.analyzeTextQuality(chunks[i]);
          chunkScores.push(chunkScore);
          
          // Generate summary for first few chunks or if score is high
          if (i < 3 || chunkScore > 0.7) {
            const chunkSummary = await this.generateSummary(chunks[i]);
            combinedSummary += chunkSummary + ' ';
          }
        }
        
        // Calculate average quality score
        qualityScore = chunkScores.reduce((sum, score) => sum + score, 0) / chunkScores.length;
        summary = combinedSummary.trim() || 'Large PDF document processed';
      }
      
      return {
        qualityScore,
        summary,
        fileType: 'pdf',
        processingMethod: 'pdf-parse+llm',
        pageCount: pdfData.numpages,
        textLength: pdfData.text.length,
        chunkCount: pdfData.text.length > this.maxChunkSize ? Math.ceil(pdfData.text.length / this.maxChunkSize) : 1
      };
    } catch (error) {
      console.error(`Error processing PDF file ${filePath}:`, error);
      throw error;
    }
  }

  // Process a document file (Word, etc.)
  async processDocumentFile(filePath) {
    try {
      console.log(`Processing document file: ${filePath}`);
      
      const ext = path.extname(filePath).toLowerCase();
      
      if (ext === '.docx') {
        // Process Word document
        const mammoth = require('mammoth');
        const result = await mammoth.extractRawText({ path: filePath });
        const content = result.value;
        
        let qualityScore = 0.5;
        let summary = '';
        
        if (content.length <= this.maxChunkSize) {
          qualityScore = await this.analyzeTextQuality(content);
          summary = await this.generateSummary(content);
        } else {
          // Chunk and process large document
          const chunks = this.chunkText(content, this.maxChunkSize);
          const chunkScores = [];
          let combinedSummary = '';
          
          for (let i = 0; i < chunks.length; i++) {
            const chunkScore = await this.analyzeTextQuality(chunks[i]);
            chunkScores.push(chunkScore);
            
            if (i < 3 || chunkScore > 0.7) {
              const chunkSummary = await this.generateSummary(chunks[i]);
              combinedSummary += chunkSummary + ' ';
            }
          }
          
          qualityScore = chunkScores.reduce((sum, score) => sum + score, 0) / chunkScores.length;
          summary = combinedSummary.trim() || 'Large document processed';
        }
        
        return {
          qualityScore,
          summary,
          fileType: 'docx',
          processingMethod: 'mammoth+llm',
          textLength: content.length,
          chunkCount: content.length > this.maxChunkSize ? Math.ceil(content.length / this.maxChunkSize) : 1
        };
      } else {
        // For other document types, return basic info
        const stats = await stat(filePath);
        return {
          qualityScore: 0.5,
          summary: 'Document file processed',
          fileType: ext.substring(1),
          processingMethod: 'basic',
          size: stats.size
        };
      }
    } catch (error) {
      console.error(`Error processing document file ${filePath}:`, error);
      throw error;
    }
  }

  // Process an image file
  async processImageFile(filePath) {
    try {
      console.log(`Processing image file: ${filePath}`);
      
      // For now, return placeholder data
      // In a real implementation, this would use a VLM to process the image
      const stats = await stat(filePath);
      
      return {
        qualityScore: Math.random(), // Random score for now
        summary: 'Image file processed',
        fileType: 'image',
        processingMethod: 'placeholder',
        size: stats.size
      };
    } catch (error) {
      console.error(`Error processing image file ${filePath}:`, error);
      throw error;
    }
  }

  // Analyze text quality using LLM
  async analyzeTextQuality(text) {
    try {
      if (!this.llamaInstance) {
        // Return random score if LLM not available
        return Math.random();
      }
      
      // Import node-llama-cpp functions
      const { LlamaChatSession } = await import('node-llama-cpp');
      
      const { model } = this.llamaInstance;
      const context = await model.createContext();
      const session = new LlamaChatSession({
        contextSequence: context.getSequence()
      });
      
      const prompt = `Analyze the quality of the following text on a scale from 0 to 1, where 0 is poor quality and 1 is excellent quality. Consider factors like grammar, coherence, structure, and overall readability. Respond only with a single decimal number between 0 and 1.

Text:
${text.substring(0, 1000)} // Limit to 1000 characters

Quality score:`;
      
      const response = await session.prompt(prompt);
      const scoreMatch = response.match(/0\.\d+/);
      
      if (scoreMatch) {
        return parseFloat(scoreMatch[0]);
      }
      
      return 0.5; // Default score
    } catch (error) {
      console.error('Error analyzing text quality:', error);
      return 0.5; // Default score
    }
  }

  // Generate summary using LLM
  async generateSummary(text) {
    try {
      if (!this.llamaInstance) {
        return 'Summary generation not available';
      }
      
      // Import node-llama-cpp functions
      const { LlamaChatSession } = await import('node-llama-cpp');
      
      const { model } = this.llamaInstance;
      const context = await model.createContext();
      const session = new LlamaChatSession({
        contextSequence: context.getSequence()
      });
      
      const prompt = `Provide a brief summary of the following text in one sentence:

Text:
${text.substring(0, 1000)} // Limit to 1000 characters

Summary:`;
      
      const response = await session.prompt(prompt);
      return response.trim();
    } catch (error) {
      console.error('Error generating summary:', error);
      return 'Summary not available';
    }
  }

  // Handle processing errors
  async handleProcessingError(queueItem, error) {
    try {
      queueItem.status = 'failed';
      queueItem.error = error.message;
      
      // Log error to database
      await this.logError(queueItem.filePath, error.message);
      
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

  // Generate file hash for change detection
  async generateFileHash(filePath) {
    try {
      const fileBuffer = await readFile(filePath);
      return createHash('sha256').update(fileBuffer).digest('hex');
    } catch (error) {
      console.error(`Error generating hash for ${filePath}:`, error);
      return null;
    }
  }

  // Determine file type
  getFileType(filePath) {
    const ext = path.extname(filePath).toLowerCase();
    
    const textExtensions = [
      '.txt', '.md', '.csv', '.json', '.xml', '.html', '.htm', '.css', 
      '.js', '.ts', '.py', '.java', '.c', '.cpp', '.h', '.hpp', '.cs', 
      '.php', '.rb', '.go', '.rs', '.swift', '.kt', '.scala', '.pl', 
      '.sh', '.bat', '.ps1', '.sql', '.yaml', '.yml', '.tex', '.rtf'
    ];
    
    const pdfExtensions = ['.pdf'];
    const documentExtensions = ['.doc', '.docx', '.odt'];
    const imageExtensions = [
      '.jpg', '.jpeg', '.png', '.gif', '.bmp', '.tiff', '.tif', '.svg', 
      '.webp', '.ico', '.psd', '.ai', '.eps', '.raw', '.cr2', '.nef', 
      '.orf', '.sr2'
    ];
    
    if (textExtensions.includes(ext)) return 'text';
    if (pdfExtensions.includes(ext)) return 'pdf';
    if (documentExtensions.includes(ext)) return 'document';
    if (imageExtensions.includes(ext)) return 'image';
    
    return 'unknown';
  }

  // Chunk text into smaller pieces
  chunkText(text, chunkSize) {
    const chunks = [];
    
    for (let i = 0; i < text.length; i += chunkSize) {
      chunks.push(text.substring(i, i + chunkSize));
    }
    
    return chunks;
  }

  // Save file record to database
  async saveFileRecord(filePath, data) {
    try {
      const { saveFileProcessingRecord } = require('./database');
      const fileId = await saveFileProcessingRecord(this.db, filePath, data);
      console.log(`Saved record for ${filePath} with ID: ${fileId}`);
      return fileId;
    } catch (error) {
      console.error(`Error saving record for ${filePath}:`, error);
      throw error;
    }
  }

  // Get file record from database
  async getFileRecord(filePath) {
    try {
      const { getFileProcessingRecord } = require('./database');
      const record = await getFileProcessingRecord(this.db, filePath);
      console.log(`Retrieved record for ${filePath}:`, record);
      return record;
    } catch (error) {
      console.error(`Error retrieving record for ${filePath}:`, error);
      return null;
    }
  }

  // Log error to database
  async logError(filePath, errorMessage) {
    try {
      const { logFileProcessingError } = require('./database');
      const errorId = await logFileProcessingError(this.db, filePath, errorMessage);
      console.log(`Logged error for ${filePath} with ID: ${errorId}`);
    } catch (logError) {
      console.error(`Error logging error for ${filePath}:`, logError);
    }
  }

  // Cleanup resources
  async cleanup() {
    try {
      // Close all watchers
      for (const [folderPath, watcher] of this.watchers) {
        await watcher.close();
        console.log(`Stopped watching folder: ${folderPath}`);
      }
      
      this.watchers.clear();
      console.log('File processing manager cleaned up');
    } catch (error) {
      console.error('Error cleaning up file processing manager:', error);
    }
  }
}

module.exports = FileProcessingManager;