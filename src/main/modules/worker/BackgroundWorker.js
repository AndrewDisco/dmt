const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { files, processingErrors } = require('../../database/schema');
const { eq } = require('drizzle-orm');

function createHashStream(filePath) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const stream = fs.createReadStream(filePath);
    stream.on('data', (chunk) => hash.update(chunk));
    stream.on('end', () => resolve(hash.digest('hex')));
    stream.on('error', (error) => reject(error));
  });
}

class BackgroundWorker {
  constructor({
    db,
    queue,
    fileParser,
    llmProcessor = null,
    vlmProcessor = null,
    eventBus = null,
    powerMonitor = null,
    respectIdle = false,
    concurrency = 2,
    intervalMs = 5000
  }) {
    this.db = db;
    this.queue = queue;
    this.fileParser = fileParser;
    this.llmProcessor = llmProcessor;
    this.vlmProcessor = vlmProcessor;
    this.eventBus = eventBus;
    this.powerMonitor = powerMonitor;
    this.respectIdle = respectIdle;
    this.concurrency = Math.max(1, Number(concurrency) || 1);
    this.intervalMs = intervalMs;
    this.timer = null;
    this.running = false;
  }

  start() {
    if (this.timer) {
      console.log('Background worker already running');
      return;
    }
    this.timer = setInterval(() => this.tick(), this.intervalMs);
    this.tick().catch((err) => console.error('Initial background tick failed:', err));
  }

  stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  setConcurrency(value) {
    if (!Number.isNaN(Number(value)) && Number(value) > 0) {
      this.concurrency = Math.floor(Number(value));
    }
  }

  setRespectIdle(enabled) {
    this.respectIdle = !!enabled;
  }

  setIntervalMs(intervalMs) {
    if (!Number.isNaN(Number(intervalMs)) && Number(intervalMs) >= 1000) {
      this.intervalMs = Number(intervalMs);
      if (this.timer) {
        this.stop();
        this.start();
      }
    }
  }

  async tick() {
    if (this.running) {
      return;
    }

    if (this.respectIdle && this.powerMonitor) {
      try {
        const state = this.powerMonitor.getSystemIdleState(60);
        const isIdle = state === 'idle' || state === 'locked';
        if (!isIdle) {
          console.log('Skipping background processing - system not idle');
          return;
        }
      } catch (err) {
        console.warn('Unable to determine idle state:', err.message);
      }
    }

    this.running = true;
    try {
      await this.queue.processQueue(
        {
          processFile: async (queueItem) => this.processQueueItem(queueItem),
          onProcessed: async (queueItem, result) => this.handleProcessed(queueItem, result),
          onError: async (queueItem, error) => this.handleProcessingError(queueItem, error)
        },
        { concurrency: this.concurrency }
      );
    } catch (err) {
      console.error('Background worker tick failed:', err);
    } finally {
      this.running = false;
    }
  }

  async processQueueItem(queueItem) {
    const metadata = this.parseMetadata(queueItem.metadata);
    this.emitEvent('file-processing', {
      filePath: queueItem.filepath,
      queueId: queueItem.id,
      reason: metadata.reason || 'background'
    });

    const result = await this.processFile(queueItem, metadata);
    return result;
  }

  async handleProcessed(queueItem, result) {
    this.emitEvent('file-processed', {
      filePath: queueItem.filepath,
      queueId: queueItem.id,
      qualityScore: result.qualityScore || null,
      hash: result.metadata ? result.metadata.hash : null
    });
    this.emitEvent('file-result', {
      filePath: queueItem.filepath,
      data: result.metadata || {}
    });
  }

  async handleProcessingError(queueItem, error) {
    try {
      await this.db.insert(processingErrors).values({
        filePath: queueItem.filepath,
        errorMessage: error.message || String(error),
        createdAt: new Date()
      });
    } catch (logErr) {
      console.error('Failed to log processing error:', logErr);
    }

    this.emitEvent('processing-error', {
      filePath: queueItem.filepath,
      queueId: queueItem.id,
      error: error.message || String(error)
    });
  }

  parseMetadata(raw) {
    if (!raw) return {};
    try {
      return JSON.parse(raw);
    } catch (err) {
      return {};
    }
  }

  emitEvent(eventType, data) {
    if (!this.eventBus || typeof this.eventBus.emit !== 'function') {
      return;
    }
    try {
      this.eventBus.emit(eventType, data);
    } catch (err) {
      console.error('Failed emitting background event:', err);
    }
  }

  async processFile(queueItem, queueMetadata) {
    const filePath = queueItem.filepath;
    let stats;
    try {
      stats = await fs.promises.stat(filePath);
    } catch (err) {
      throw new Error(`File not accessible: ${filePath}`);
    }

    const fileType = this.fileParser ? this.fileParser.getFileType(filePath) : 'unknown';
    const hash = await createHashStream(filePath);

    let summary = null;
    let textLength = null;
    let chunkCount = null;
    let pageCount = null;
    let processingMethod = 'checksum';
    let qualityScore = queueItem.file_quality_score || null;

    if (['text', 'pdf', 'document'].includes(fileType) && this.fileParser) {
      try {
        const parsed = await this.fileParser.parseFile(filePath);
        if (parsed && typeof parsed.content === 'string') {
          summary = parsed.content.substring(0, 200);
          textLength = parsed.content.length;
          chunkCount = Math.max(1, Math.ceil(parsed.content.length / 2000));
        }
        if (parsed && parsed.pageCount) {
          pageCount = parsed.pageCount;
        }
      } catch (err) {
        console.warn(`Failed to fully parse ${path.basename(filePath)}:`, err.message);
      }
      processingMethod = 'checksum+parse';
      if (qualityScore === null) {
        qualityScore = 0.5;
      }
    } else if (fileType === 'image') {
      processingMethod = 'checksum+image-intake';
      if (qualityScore === null) {
        qualityScore = 0.5;
      }
    }

    const processedAt = new Date().toISOString();
    const sourceModifiedAt = stats.mtime.toISOString();

    const recordData = {
      hash,
      size: stats.size,
      processingStatus: 'completed',
      qualityScore,
      summary,
      fileType,
      processingMethod,
      textLength,
      chunkCount,
      pageCount,
      sourceModifiedAt,
      processedAt,
      lastSeenAt: processedAt
    };

    // Upsert: update if exists, insert if not
    const existing = await this.db.query.files.findFirst({
      where: eq(files.filepath, filePath)
    });

    if (existing) {
      await this.db.update(files)
        .set({
          fileHash: recordData.hash,
          fileSize: recordData.size,
          processingStatus: 'completed',
          qualityScore: recordData.qualityScore,
          summary: recordData.summary,
          fileType: recordData.fileType,
          processingMethod: recordData.processingMethod,
          textLength: recordData.textLength,
          chunkCount: recordData.chunkCount,
          pageCount: recordData.pageCount,
          sourceModifiedAt: recordData.sourceModifiedAt,
          processedAt: recordData.processedAt,
          lastSeenAt: recordData.lastSeenAt,
          updatedAt: new Date()
        })
        .where(eq(files.id, existing.id));
    } else {
      await this.db.insert(files).values({
        filepath: filePath,
        fileHash: recordData.hash,
        fileSize: recordData.size,
        processingStatus: 'completed',
        qualityScore: recordData.qualityScore,
        summary: recordData.summary,
        fileType: recordData.fileType,
        processingMethod: recordData.processingMethod,
        textLength: recordData.textLength,
        chunkCount: recordData.chunkCount,
        pageCount: recordData.pageCount,
        sourceModifiedAt: recordData.sourceModifiedAt,
        processedAt: recordData.processedAt,
        lastSeenAt: recordData.lastSeenAt
      });
    }

    return {
      qualityScore,
      metadata: {
        hash,
        size: stats.size,
        processedAt,
        reason: queueMetadata.reason || 'background'
      }
    };
  }
}

module.exports = BackgroundWorker;
