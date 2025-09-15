const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { initializeDatabase, addFileToDatabase, updateFileHashAndMetadata, addFileToProcessingQueue, getPendingFiles, updateProcessingStatus, getFileByPath, updateFileProcessingResult } = require('./database');
const { processTextWithLLM } = require('./llm');
const { parseDocument, extractTextContent } = require('./documentParser');

// File processing manager
class FileProcessingManager {
  constructor(db, llamaInstance) {
    this.db = db;
    this.llamaInstance = llamaInstance;
    this.processingQueue = [];
    this.isProcessing = false;
  }

  // Scan directory and add files to database
  async scanAndRegisterFiles(directoryPath) {
    try {
      console.log(`Scanning directory: ${directoryPath}`);
      
      const files = this.scanDirectory(directoryPath);
      console.log(`Found ${files.length} files`);
      
      for (const filePath of files) {
        try {
          await this.registerFile(filePath);
        } catch (error) {
          console.error(`Error registering file ${filePath}:`, error.message);
          // Log error to database
          await this.logError(filePath, 'registration', error.message);
        }
      }
    } catch (error) {
      console.error(`Error scanning directory ${directoryPath}:`, error.message);
      throw error;
    }
  }

  // Scan directory recursively
  scanDirectory(dirPath) {
    let results = [];
    
    try {
      const list = fs.readdirSync(dirPath);
      
      for (const file of list) {
        // Skip hidden files/directories
        if (file.startsWith('.')) {
          continue;
        }
        
        const filePath = path.resolve(dirPath, file);
        const stat = fs.statSync(filePath);
        
        if (stat && stat.isDirectory()) {
          // Recursively scan subdirectories
          results = results.concat(this.scanDirectory(filePath));
        } else {
          // Add file to results
          results.push(filePath);
        }
      }
    } catch (error) {
      console.error(`Error scanning directory ${dirPath}:`, error.message);
    }
    
    return results;
  }

  // Register file in database
  async registerFile(filePath) {
    try {
      // Generate file hash
      const fileHash = this.generateFileHash(filePath);
      if (!fileHash) {
        throw new Error('Failed to generate file hash');
      }
      
      // Get file metadata
      const metadata = this.getFileMetadata(filePath);
      if (!metadata) {
        throw new Error('Failed to get file metadata');
      }
      
      // Check if file already exists in database
      const existingFile = await getFileByPath(this.db, filePath);
      
      if (existingFile) {
        // Check if file has been modified
        if (existingFile.sha3_hash !== fileHash || existingFile.file_size !== metadata.size) {
          console.log(`File has been modified: ${filePath}`);
          // Update file hash and metadata
          await updateFileHashAndMetadata(this.db, existingFile.id, fileHash, metadata.size);
          // Add to processing queue
          await addFileToProcessingQueue(this.db, existingFile.id);
        }
      } else {
        // Add new file to database
        const fileId = await addFileToDatabase(this.db, filePath);
        if (fileId) {
          // Update file hash and metadata
          await updateFileHashAndMetadata(this.db, fileId, fileHash, metadata.size);
          // Add to processing queue
          await addFileToProcessingQueue(this.db, fileId);
          console.log(`Registered new file: ${filePath}`);
        }
      }
    } catch (error) {
      console.error(`Error registering file ${filePath}:`, error.message);
      throw error;
    }
  }

  // Generate SHA-3 hash of file
  generateFileHash(filePath) {
    try {
      const fileBuffer = fs.readFileSync(filePath);
      const hashSum = crypto.createHash('sha3-256');
      hashSum.update(fileBuffer);
      return hashSum.digest('hex');
    } catch (error) {
      console.error(`Error generating hash for ${filePath}:`, error.message);
      return null;
    }
  }

  // Get file metadata
  getFileMetadata(filePath) {
    try {
      const stats = fs.statSync(filePath);
      return {
        size: stats.size,
        created: stats.birthtime,
        modified: stats.mtime
      };
    } catch (error) {
      console.error(`Error getting metadata for ${filePath}:`, error.message);
      return null;
    }
  }

  // Process files in queue
  async processQueue() {
    if (this.isProcessing) {
      console.log('Already processing queue, skipping...');
      return;
    }
    
    this.isProcessing = true;
    
    try {
      console.log('Processing file queue...');
      
      // Get pending files
      const pendingFiles = await getPendingFiles(this.db);
      console.log(`Found ${pendingFiles.length} pending files`);
      
      for (const queueItem of pendingFiles) {
        try {
          console.log(`Processing file: ${queueItem.filepath}`);
          
          // Update status to processing
          await updateProcessingStatus(this.db, queueItem.id, 'processing');
          
          // Process the file
          const result = await this.processFile(queueItem.filepath);
          
          // Update status to completed
          await updateProcessingStatus(this.db, queueItem.id, 'completed', result.qualityScore, JSON.stringify(result.metadata));
          
          // Store processing result
          await updateFileProcessingResult(this.db, queueItem.file_id, result);
          
          console.log(`Completed processing file: ${queueItem.filepath} with score: ${result.qualityScore}`);
        } catch (error) {
          console.error(`Error processing file ${queueItem.filepath}:`, error.message);
          
          // Update status to failed
          await updateProcessingStatus(this.db, queueItem.id, 'failed');
          
          // Log error
          await this.logError(queueItem.filepath, 'processing', error.message);
        }
      }
      
      console.log('Queue processing completed');
    } catch (error) {
      console.error('Error processing queue:', error.message);
    } finally {
      this.isProcessing = false;
    }
  }

  // Process individual file
  async processFile(filePath) {
    try {
      // Determine file type
      const fileType = this.getFileType(filePath);
      
      // Process based on file type
      if (fileType === 'text') {
        return await this.processTextFile(filePath);
      } else if (fileType === 'image') {
        return await this.processImageFile(filePath);
      } else {
        // For other files, return default result
        return {
          qualityScore: 0.5,
          metadata: { fileType, method: 'default' }
        };
      }
    } catch (error) {
      console.error(`Error processing file ${filePath}:`, error.message);
      throw error;
    }
  }

  // Process text file
  async processTextFile(filePath) {
    try {
      console.log(`Processing text file: ${filePath}`);
      
      // Extract text content
      const content = await extractTextContent(filePath);
      
      // For large documents, chunk and process recursively
      if (content.length > 10000) { // If document is larger than 10KB
        return await this.processLargeDocument(content, filePath);
      } else {
        // Process small document directly
        const qualityScore = await processTextWithLLM(content, this.llamaInstance);
        return {
          qualityScore,
          metadata: { 
            fileType: 'text', 
            method: 'llm', 
            textLength: content.length,
            chunks: 1
          }
        };
      }
    } catch (error) {
      console.error(`Error processing text file ${filePath}:`, error.message);
      throw error;
    }
  }

  // Process large document by chunking
  async processLargeDocument(content, filePath) {
    try {
      console.log(`Processing large document: ${filePath} (${content.length} characters)`);
      
      // Split content into chunks of ~2000 characters
      const chunkSize = 2000;
      const chunks = [];
      
      for (let i = 0; i < content.length; i += chunkSize) {
        chunks.push(content.substring(i, Math.min(i + chunkSize, content.length)));
      }
      
      console.log(`Split document into ${chunks.length} chunks`);
      
      // Process each chunk
      const chunkScores = [];
      for (let i = 0; i < chunks.length; i++) {
        try {
          console.log(`Processing chunk ${i + 1}/${chunks.length}`);
          const score = await processTextWithLLM(chunks[i], this.llamaInstance);
          chunkScores.push(score);
        } catch (error) {
          console.error(`Error processing chunk ${i + 1}:`, error.message);
          chunkScores.push(0.5); // Default score on error
        }
      }
      
      // Calculate overall score (average of chunk scores)
      const overallScore = chunkScores.reduce((sum, score) => sum + score, 0) / chunkScores.length;
      
      return {
        qualityScore: overallScore,
        metadata: { 
          fileType: 'text', 
          method: 'llm_chunked', 
          textLength: content.length,
          chunks: chunks.length,
          chunkScores: chunkScores
        }
      };
    } catch (error) {
      console.error(`Error processing large document ${filePath}:`, error.message);
      throw error;
    }
  }

  // Process image file (placeholder)
  async processImageFile(filePath) {
    try {
      console.log(`Processing image file: ${filePath}`);
      
      // Simulate processing time
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // Return a random quality score between 0 and 1
      const qualityScore = Math.random();
      
      return {
        qualityScore,
        metadata: { fileType: 'image', method: 'vlm' }
      };
    } catch (error) {
      console.error(`Error processing image file ${filePath}:`, error.message);
      throw error;
    }
  }

  // Determine file type
  getFileType(filePath) {
    const ext = path.extname(filePath).toLowerCase();
    
    // Define file types
    const textExtensions = [
      '.txt', '.md', '.csv', '.json', '.xml', '.html', '.htm', '.css', '.js', '.ts', '.py', 
      '.java', '.c', '.cpp', '.h', '.hpp', '.cs', '.php', '.rb', '.go', '.rs', '.swift', 
      '.kt', '.scala', '.pl', '.sh', '.bat', '.ps1', '.sql', '.yaml', '.yml', '.tex', '.rtf',
      '.pdf', '.doc', '.docx', '.odt'
    ];
    
    const imageExtensions = [
      '.jpg', '.jpeg', '.png', '.gif', '.bmp', '.tiff', '.tif', '.svg', '.webp', 
      '.ico', '.psd', '.ai', '.eps', '.raw', '.cr2', '.nef', '.orf', '.sr2'
    ];
    
    if (textExtensions.includes(ext)) {
      return 'text';
    } else if (imageExtensions.includes(ext)) {
      return 'image';
    } else {
      return 'other';
    }
  }

  // Log error to database
  async logError(filePath, operation, errorMessage) {
    try {
      // In a real implementation, we would log this to a errors table in the database
      console.error(`[${new Date().toISOString()}] ERROR: ${operation} - ${filePath}: ${errorMessage}`);
    } catch (error) {
      console.error('Error logging error:', error.message);
    }
  }
}

module.exports = {
  FileProcessingManager
};