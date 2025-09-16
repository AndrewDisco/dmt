// Background worker module
class BackgroundWorker {
  constructor(database, queue, llmProcessor, vlmProcessor) {
    this.db = database;
    this.queue = queue;
    this.llmProcessor = llmProcessor;
    this.vlmProcessor = vlmProcessor;
    this.running = false;
    this.intervalId = null;
  }

  // Start background processing
  start() {
    if (this.running) {
      console.log('Background worker already running');
      return;
    }
    
    this.running = true;
    console.log('Starting background worker...');
    
    // Process queue every 10 seconds
    this.intervalId = setInterval(() => {
      this.processQueue();
    }, 10000);
    
    // Process folders every 30 seconds
    setInterval(() => {
      this.processFolders();
    }, 30000);
  }

  // Stop background processing
  stop() {
    if (!this.running) {
      console.log('Background worker not running');
      return;
    }
    
    this.running = false;
    console.log('Stopping background worker...');
    
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  // Process folders
  async processFolders() {
    try {
      console.log('Processing folders...');
      
      // In a real implementation, this would scan configured folders and add new files to the database
      // For now, we'll just log that folder processing is happening
      console.log('Folder processing completed');
    } catch (error) {
      console.error('Error processing folders:', error);
    }
  }

  // Process queue
  async processQueue() {
    try {
      console.log('Processing queue...');
      
      // Process queue with appropriate processor
      await this.queue.processQueue({
        processFile: async (queueItem) => {
          // Determine processor based on file type
          if (queueItem.file_type === 'image') {
            // Use VLM processor for images
            return await this.vlmProcessor.processFile(queueItem);
          } else {
            // Use LLM processor for text files
            return await this.llmProcessor.processFile(queueItem);
          }
        }
      });
      
      console.log('Queue processing completed');
    } catch (error) {
      console.error('Error processing queue:', error);
    }
  }
}

module.exports = BackgroundWorker;