const { processingQueue, files, dqFiles } = require('../../database/schema');
const { eq, and, asc } = require('drizzle-orm');

// Queue management module
class ProcessingQueue {
  constructor(db) {
    this.db = db;
    this.processing = false;
  }

  // Add a file to the processing queue
  async addToQueue(fileId, metadata = null) {
    try {
      // Check if already in queue
      const existing = await this.db.query.processingQueue.findFirst({
        where: and(
          eq(processingQueue.fileId, fileId),
          eq(processingQueue.status, 'pending')
        )
      });

      if (existing) {
        return existing.id;
      }

      const result = await this.db.insert(processingQueue).values({
        fileId,
        status: 'pending',
        metadata: metadata ? JSON.stringify(metadata) : null,
        queuedAt: new Date()
      });

      console.log(`Added file ${fileId} to processing queue with ID: ${result[0].insertId}`);
      return result[0].insertId;
    } catch (error) {
      console.error(`Error adding file ${fileId} to processing queue:`, error);
      throw error;
    }
  }

  // Get pending files from the queue
  async getPendingFiles(limit = null) {
    try {
      const query = this.db.query.processingQueue.findMany({
        where: eq(processingQueue.status, 'pending'),
        with: {
          file: true
        },
        orderBy: [asc(processingQueue.queuedAt)],
        limit: limit || undefined
      });

      const rows = await query;
      return rows.map(row => ({
        id: row.id,
        file_id: row.fileId,
        status: row.status,
        quality_score: row.qualityScore,
        metadata: row.metadata,
        queued_at: row.queuedAt,
        processed_at: row.processedAt,
        filepath: row.file?.filepath,
        annotation: row.file?.annotation,
        file_hash: row.file?.fileHash,
        file_size: row.file?.fileSize,
        created_at: row.file?.createdAt,
        updated_at: row.file?.updatedAt,
        processing_status: row.file?.processingStatus,
        quality_score: row.file?.qualityScore,
        summary: row.file?.summary,
        file_type: row.file?.fileType,
        processing_method: row.file?.processingMethod,
        text_length: row.file?.textLength,
        chunk_count: row.file?.chunkCount,
        page_count: row.file?.pageCount,
        source_modified_at: row.file?.sourceModifiedAt,
        processed_at: row.file?.processedAt,
        last_seen_at: row.file?.lastSeenAt
      }));
    } catch (error) {
      console.error('Error getting pending files from queue:', error);
      throw error;
    }
  }

  // Update processing status
  async updateStatus(queueId, status, qualityScore = null, metadata = null) {
    try {
      const updateData = {
        status,
        processedAt: new Date()
      };

      if (qualityScore !== null) {
        updateData.qualityScore = qualityScore;
      }
      if (metadata !== null) {
        updateData.metadata = typeof metadata === 'string' ? metadata : JSON.stringify(metadata);
      }

      const result = await this.db.update(processingQueue)
        .set(updateData)
        .where(eq(processingQueue.id, queueId));

      return result[0].changes;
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
            if (error && error.code === 'MODEL_NOT_READY') {
              await self.updateStatus(
                queueItem.id,
                'pending',
                null,
                JSON.stringify({
                  deferredAt: new Date().toISOString(),
                  reason: error.message,
                  model: error.model || null
                })
              );
              continue;
            }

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
