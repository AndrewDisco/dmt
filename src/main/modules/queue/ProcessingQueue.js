// Queue management module
class ProcessingQueue {
  constructor(database) {
    this.db = database;
    this.queue = [];
    this.processing = false;
  }

  // Add a file to the processing queue
  async addToQueue(fileId) {
    try {
      return new Promise((resolve, reject) => {
        const stmt = this.db.prepare(`
          INSERT INTO processing_queue 
          (file_id, status, queued_at)
          VALUES (?, 'pending', datetime('now'))
        `);
        
        stmt.run([fileId], function(err) {
          if (err) {
            reject(err);
          } else {
            console.log(`Added file ${fileId} to processing queue with ID: ${this.lastID}`);
            resolve(this.lastID);
          }
        });
        
        stmt.finalize();
      });
    } catch (error) {
      console.error(`Error adding file ${fileId} to processing queue:`, error);
      throw error;
    }
  }

  // Get pending files from the queue
  async getPendingFiles() {
    try {
      return new Promise((resolve, reject) => {
        this.db.all(`
          SELECT pq.id, pq.file_id, pq.status, pq.quality_score, pq.metadata, pq.queued_at, pq.processed_at,
                 f.filepath, f.annotation, f.sha3_hash, f.file_size, f.created_at, f.updated_at,
                 f.processing_status, f.quality_score as file_quality_score, f.summary, f.file_type,
                 f.processing_method, f.text_length, f.chunk_count, f.page_count
          FROM processing_queue pq
          JOIN files f ON pq.file_id = f.id
          WHERE pq.status = 'pending'
          ORDER BY pq.queued_at ASC
        `, (err, rows) => {
          if (err) {
            reject(err);
          } else {
            resolve(rows);
          }
        });
      });
    } catch (error) {
      console.error('Error getting pending files from queue:', error);
      throw error;
    }
  }

  // Update processing status
  async updateStatus(queueId, status, qualityScore = null, metadata = null) {
    try {
      return new Promise((resolve, reject) => {
        let stmt;
        
        if (qualityScore !== null || metadata !== null) {
          stmt = this.db.prepare(`
            UPDATE processing_queue 
            SET status = ?, quality_score = ?, metadata = ?, processed_at = datetime('now')
            WHERE id = ?
          `);
          stmt.run([status, qualityScore, metadata, queueId], function(err) {
            if (err) {
              reject(err);
            } else {
              resolve(this.changes);
            }
          });
        } else {
          stmt = this.db.prepare(`
            UPDATE processing_queue 
            SET status = ?, processed_at = datetime('now')
            WHERE id = ?
          `);
          stmt.run([status, queueId], function(err) {
            if (err) {
              reject(err);
            } else {
              resolve(this.changes);
            }
          });
        }
        
        stmt.finalize();
      });
    } catch (error) {
      console.error(`Error updating processing status for queue item ${queueId}:`, error);
      throw error;
    }
  }

  // Process the queue
  async processQueue(processor) {
    try {
      if (this.processing) {
        console.log('Queue processing already in progress');
        return;
      }
      
      this.processing = true;
      console.log('Processing file queue...');
      
      // Get pending files
      const pendingFiles = await this.getPendingFiles();
      
      console.log(`Found ${pendingFiles.length} pending files`);
      
      for (const queueItem of pendingFiles) {
        try {
          console.log(`Processing file: ${queueItem.filepath}`);
          
          // Update status to processing
          await this.updateStatus(queueItem.id, 'processing');
          
          // Process the file
          const result = await processor.processFile(queueItem);
          
          // Update status to completed
          await this.updateStatus(queueItem.id, 'completed', result.qualityScore, JSON.stringify(result.metadata));
          
          console.log(`Completed processing file: ${queueItem.filepath} with score: ${result.qualityScore}`);
        } catch (error) {
          console.error(`Error processing file ${queueItem.filepath}:`, error);
          
          // Update status to failed
          await this.updateStatus(queueItem.id, 'failed');
        }
      }
      
      console.log('Queue processing completed');
      this.processing = false;
    } catch (error) {
      console.error('Error processing queue:', error);
      this.processing = false;
      throw error;
    }
  }
}

module.exports = ProcessingQueue;