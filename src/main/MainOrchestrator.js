const DatabaseManager = require('./modules/database/DatabaseManager');
const FileWatcher = require('./modules/filewatch/FileWatcher');
const ProcessingQueue = require('./modules/queue/ProcessingQueue');
const BackgroundWorker = require('./modules/worker/BackgroundWorker');
const FileParser = require('./modules/parsing/FileParser');
const LLMProcessor = require('./modules/llm/LLMProcessor');
const VLMProcessor = require('./modules/vlm/VLMProcessor');
const ScoringModule = require('./modules/scoring/ScoringModule');

// Main orchestrator module
class MainOrchestrator {
  constructor() {
    this.databaseManager = null;
    this.fileWatcher = null;
    this.processingQueue = null;
    this.backgroundWorker = null;
    this.fileParser = null;
    this.llmProcessor = null;
    this.vlmProcessor = null;
    this.scoringModule = null;
    this.db = null;
  }

  // Initialize all components
  async initialize() {
    try {
      console.log('Initializing main orchestrator...');
      
      // Initialize database manager
      this.databaseManager = new DatabaseManager();
      this.db = this.databaseManager.initialize();
      
      // Initialize file watcher
      this.fileWatcher = new FileWatcher();
      
      // Initialize processing queue
      this.processingQueue = new ProcessingQueue(this.db);
      
      // Initialize file parser
      this.fileParser = new FileParser();
      
      // Initialize scoring module
      this.scoringModule = new ScoringModule();
      
      console.log('Main orchestrator initialized successfully');
    } catch (error) {
      console.error('Error initializing main orchestrator:', error);
      throw error;
    }
  }

  // Set LLM instance
  setLlamaInstance(llamaInstance) {
    try {
      console.log('Setting LLM instance...');
      
      // Initialize LLM processor
      this.llmProcessor = new LLMProcessor(llamaInstance);
      
      console.log('LLM instance set successfully');
    } catch (error) {
      console.error('Error setting LLM instance:', error);
    }
  }

  // Set VLM instance
  setVlmInstance(vlmInstance) {
    try {
      console.log('Setting VLM instance...');
      
      // Initialize VLM processor
      this.vlmProcessor = new VLMProcessor(vlmInstance);
      
      console.log('VLM instance set successfully');
    } catch (error) {
      console.error('Error setting VLM instance:', error);
    }
  }

  // Start background processing
  async startBackgroundProcessing() {
    try {
      console.log('Starting background processing...');
      
      // Initialize background worker
      this.backgroundWorker = new BackgroundWorker(
        this.db,
        this.processingQueue,
        this.llmProcessor,
        this.vlmProcessor
      );
      
      // Start background worker
      this.backgroundWorker.start();
      
      console.log('Background processing started successfully');
    } catch (error) {
      console.error('Error starting background processing:', error);
      throw error;
    }
  }

  // Start file watching
  async startFileWatching(folders) {
    try {
      console.log('Starting file watching...');
      
      // Set up watchers for each folder
      for (const folder of folders) {
        if (folder && typeof folder === 'string') {
          await this.fileWatcher.watchFolder(folder, {
            onAdd: async (filePath, action) => {
              console.log(`File added: ${filePath}`);
              await this.handleFileEvent(filePath, action);
            },
            onChange: async (filePath, action) => {
              console.log(`File changed: ${filePath}`);
              await this.handleFileEvent(filePath, action);
            },
            onRemove: async (filePath, action) => {
              console.log(`File removed: ${filePath}`);
              await this.handleFileEvent(filePath, action);
            },
            onError: (folderPath, error) => {
              console.error(`Watcher error for ${folderPath}:`, error);
            }
          });
        }
      }
      
      console.log('File watching started successfully');
    } catch (error) {
      console.error('Error starting file watching:', error);
      throw error;
    }
  }

  // Handle file events
  async handleFileEvent(filePath, action) {
    try {
      console.log(`Handling file event: ${action} for ${filePath}`);
      
      // Add file to processing queue
      // In a real implementation, this would add the file to the database and processing queue
      console.log(`File event handled: ${action} for ${filePath}`);
    } catch (error) {
      console.error(`Error handling file event for ${filePath}:`, error);
    }
  }

  // Process a file
  async processFile(filePath) {
    try {
      console.log(`Processing file: ${filePath}`);
      
      // Parse file
      const parsedContent = await this.fileParser.parseFile(filePath);
      
      // Determine file type and process accordingly
      const fileType = this.fileParser.getFileType(filePath);
      
      let result = null;
      
      if (fileType === 'text' || fileType === 'pdf' || fileType === 'document') {
        // Process text-based files with LLM
        if (this.llmProcessor) {
          result = await this.llmProcessor.processFile({
            filepath: filePath,
            content: parsedContent.content,
            fileType: fileType
          });
        } else {
          // Fallback processing without LLM
          result = {
            qualityScore: 0.5,
            summary: 'LLM not available',
            metadata: {
              method: 'fallback',
              fileType: fileType
            }
          };
        }
      } else if (fileType === 'image') {
        // Process image files with VLM
        if (this.vlmProcessor) {
          result = await this.vlmProcessor.processFile({
            filepath: filePath,
            content: parsedContent.content,
            fileType: fileType
          });
        } else {
          // Fallback processing without VLM
          result = {
            qualityScore: 0.5,
            summary: 'VLM not available',
            metadata: {
              method: 'fallback',
              fileType: fileType
            }
          };
        }
      } else {
        // For other file types, return basic info
        result = {
          qualityScore: 0.5,
          summary: 'File processed',
          metadata: {
            method: 'basic',
            fileType: fileType
          }
        };
      }
      
      // Calculate additional scores
      const scores = await this.scoringModule.calculateFileScores({
        filepath: filePath,
        content: parsedContent.content,
        fileType: fileType
      });
      
      // Combine results
      const finalResult = {
        ...result,
        scores: scores
      };
      
      console.log(`Completed processing file: ${filePath}`);
      return finalResult;
    } catch (error) {
      console.error(`Error processing file ${filePath}:`, error);
      throw error;
    }
  }

  // Clean up resources
  async cleanup() {
    try {
      console.log('Cleaning up main orchestrator...');
      
      // Stop background worker
      if (this.backgroundWorker) {
        this.backgroundWorker.stop();
      }
      
      // Stop file watching
      if (this.fileWatcher) {
        await this.fileWatcher.unwatchAll();
      }
      
      // Close database connection
      if (this.databaseManager) {
        this.databaseManager.close();
      }
      
      console.log('Main orchestrator cleaned up successfully');
    } catch (error) {
      console.error('Error cleaning up main orchestrator:', error);
    }
  }
}

module.exports = MainOrchestrator;