// Queue management module
class ProcessingQueue {
  constructor(database) {
    this.db = database;
    this.processing = false;
  }

  // Add a file to the processing queue
  async addToQueue(fileId, metadata = null) {
    try {
      return new Promise((resolve, reject) => {
        this.db.get(
          `SELECT id FROM processing_queue WHERE file_id = ? AND status IN ('pending','processing')`,
          [fileId],
          (selectErr, row) => {
            if (selectErr) {
              return reject(selectErr);
            }

            if (row) {
              return resolve(row.id);
            }

            const stmt = this.db.prepare(`
              INSERT INTO processing_queue 
              (file_id, status, metadata, queued_at)
              VALUES (?, 'pending', ?, datetime('now'))
            `);

            stmt.run([fileId, metadata ? JSON.stringify(metadata) : null], function(err) {
              if (err) {
                reject(err);
              } else {
                console.log(`Added file ${fileId} to processing queue with ID: ${this.lastID}`);
                resolve(this.lastID);
              }
            });

            stmt.finalize();
          }
        );
      });
    } catch (error) {
      console.error(`Error adding file ${fileId} to processing queue:`, error);
      throw error;
    }
  }

  // Get pending files from the queue
  async getPendingFiles(limit = null) {
    try {
      return new Promise((resolve, reject) => {
        const limitClause = typeof limit === 'number' ? ' LIMIT ?' : '';
        const sql = `
          SELECT pq.id, pq.file_id, pq.status, pq.quality_score, pq.metadata, pq.queued_at, pq.processed_at,
                 f.filepath, f.annotation, f.sha3_hash, f.file_size, f.created_at, f.updated_at,
                 f.processing_status, f.quality_score as file_quality_score, f.summary, f.file_type,
                 f.processing_method, f.text_length, f.chunk_count, f.page_count,
                 f.source_modified_at, f.processed_at as file_processed_at, f.last_seen_at
          FROM processing_queue pq
          JOIN files f ON pq.file_id = f.id
          WHERE pq.status = 'pending'
          ORDER BY pq.queued_at ASC${limitClause}
        `;
        const params = typeof limit === 'number' ? [limit] : [];
        this.db.all(sql, params, (err, rows) => {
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
  async processQueue(processor, options = {}) {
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

      if (pendingFiles.length === 0) {
        this.processing = false;
        return;
      }

      const concurrency = Math.max(1, Number(options.concurrency) || 1);
      const queue = [...pendingFiles];
      const self = this;

      const runWorker = async () => {
        while (queue.length > 0) {
          const queueItem = queue.shift();
          if (!queueItem) {
            return;
          }

          try {
            await self.updateStatus(queueItem.id, 'processing', null, JSON.stringify({ startedAt: new Date().toISOString() }));
            const result = await processor.processFile(queueItem);
            const metadata = result && result.metadata ? result.metadata : {};
            await self.updateStatus(
              queueItem.id,
              'completed',
              typeof result?.qualityScore === 'number' ? result.qualityScore : null,
              JSON.stringify({ ...metadata, completedAt: new Date().toISOString() })
            );
            if (processor.onProcessed) {
              await processor.onProcessed(queueItem, result);
            }
          } catch (error) {
            console.error(`Error processing file ${queueItem.filepath}:`, error);
            if (processor.onError) {
              await processor.onError(queueItem, error);
            }
            await self.updateStatus(
              queueItem.id,
              'failed',
              null,
              JSON.stringify({ error: error.message, failedAt: new Date().toISOString() })
            );
          }
        }
      };

      const workerCount = Math.min(concurrency, pendingFiles.length);
      const workers = Array.from({ length: workerCount }, () => runWorker());
      await Promise.all(workers);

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
