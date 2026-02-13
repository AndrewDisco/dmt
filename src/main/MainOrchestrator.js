const { EventEmitter } = require('events');
const fs = require('fs');
const path = require('path');
const os = require('os');

const { requireDatabase, closeDatabase } = require('./database');
const { files, processingQueue: dqProcessingQueue } = require('./database/schema');
const FileWatcher = require('./modules/filewatch/FileWatcher');
const ProcessingQueue = require('./modules/queue/ProcessingQueue');
const BackgroundWorker = require('./modules/worker/BackgroundWorker');
const FileParser = require('./modules/parsing/FileParser');
const LLMProcessor = require('./modules/llm/LLMProcessor');
const VLMProcessor = require('./modules/vlm/VLMProcessor');
const ScoringModule = require('./modules/scoring/ScoringModule');
const { scanDirectory } = require('./fileProcessor');
const { eq, and, sql } = require('drizzle-orm');
const { getTelemetryService } = require('./modules/telemetry/TelemetryService');

class MainOrchestrator extends EventEmitter {
  constructor({ powerMonitor = null } = {}) {
    super();
    this.db = null;
    this.fileWatcher = null;
    this.processingQueue = null;
    this.backgroundWorker = null;
    this.fileParser = null;
    this.llmProcessor = null;
    this.vlmProcessor = null;
    this.scoringModule = null;
    this.telemetryService = null;
    this.powerMonitor = powerMonitor;
    this.modelStatus = {
      llm: 'idle',
      vlm: 'idle'
    };
    this.settings = {
      respectIdle: true,
      maxConcurrent: 2,
      paused: false
    };
    this.watchedFolders = new Map();
    this.metricsTimer = null;
    this.prevCpuSample = null;
  }

  async initialize({ folders = [], llamaInstance = null, vlmInstance = null } = {}) {
    this.db = requireDatabase();
    this.fileWatcher = new FileWatcher();
    this.processingQueue = new ProcessingQueue(this.db);
    this.fileParser = new FileParser();
    this.scoringModule = new ScoringModule();

    // Initialize telemetry service for file scan tracking
    try {
      this.telemetryService = getTelemetryService();
      this._setupTelemetryListeners();
    } catch (err) {
      console.error('Failed to initialize telemetry service:', err);
    }

    if (llamaInstance) {
      this.setLlamaInstance(llamaInstance);
    }
    if (vlmInstance) {
      this.setVlmInstance({ vlmInstance });
    } else {
      this.setVlmInstance({ llamaInstance: llamaInstance || null });
    }

    if (!this.backgroundWorker) {
      this.backgroundWorker = new BackgroundWorker({
        db: this.db,
        queue: this.processingQueue,
        fileParser: this.fileParser,
        llmProcessor: this.llmProcessor,
        vlmProcessor: this.vlmProcessor,
        eventBus: this,
        powerMonitor: this.powerMonitor,
        modelStatus: this.modelStatus,
        respectIdle: this.settings.respectIdle,
        concurrency: this.settings.maxConcurrent
      });
    }

    for (const folder of folders) {
      await this.startWatchingFolder(folder);
    }

    await this.syncFolders();

    if (!this.settings.paused) {
      this.backgroundWorker.start();
    }

    this.startSystemMonitoring();
  }

  /**
   * Setup listeners to forward file processing events to telemetry service
   */
  _setupTelemetryListeners() {
    if (!this.telemetryService) {
      return;
    }

    // Listen for file-result events (emitted after file is processed)
    this.on('file-result', (data) => {
      try {
        // Forward to telemetry service
        this.telemetryService.onFileProcessed({
          file_hash: data.fileHash || data.hash,
          file_name: data.fileName || path.basename(data.filePath || ''),
          file_size: data.fileSize || data.size,
          media_type: data.mediaType || data.fileType,
          file_extension: data.extension || (data.filePath ? path.extname(data.filePath) : null),
          mime_type: data.mimeType,
          width: data.width,
          height: data.height,
          duration: data.duration,
          quality_score: data.qualityScore,
          quality_tier: data.qualityTier,
          estimated_value: data.estimatedValue,
          content_category: data.contentCategory || data.category
        });
      } catch (err) {
        console.error('Error forwarding to telemetry:', err);
      }
    });

    // Also listen for file-processed events if different
    this.on('file-processed', (data) => {
      // Only process if it has the required data and wasn't already handled by file-result
      if (data.fileHash && !data._telemetrySent) {
        try {
          this.telemetryService.onFileProcessed({
            file_hash: data.fileHash,
            file_name: data.fileName || path.basename(data.filePath || ''),
            file_size: data.fileSize,
            media_type: data.mediaType || data.fileType,
            file_extension: data.extension || (data.filePath ? path.extname(data.filePath) : null),
            quality_score: data.qualityScore,
            quality_tier: data.qualityTier,
            estimated_value: data.estimatedValue,
            content_category: data.contentCategory
          });
        } catch (err) {
          console.error('Error forwarding to telemetry:', err);
        }
      }
    });
  }

  async syncFolders() {
    const folders = Array.from(this.watchedFolders.keys());
    for (const folder of folders) {
      await this.syncFolder(folder, { emit: false });
    }
  }

  async syncFolder(folderPath, { emit = true } = {}) {
    if (!folderPath || !fs.existsSync(folderPath)) {
      return;
    }

    try {
      const files = scanDirectory(folderPath);
      for (const filePath of files) {
        await this.evaluateFileForProcessing(filePath, {
          reason: 'initial-sync',
          emit
        });
      }
      if (emit) {
        this.emit('folder-watching', { folderPath, status: 'scanned' });
      }
    } catch (error) {
      console.error(`Failed to sync folder ${folderPath}:`, error);
      this.emit('watcher-error', { folderPath, error: error.message });
    }
  }

  async evaluateFileForProcessing(filePath, { reason = 'change', emit = true } = {}) {
    try {
      const stats = await fs.promises.stat(filePath);
      if (stats.isDirectory()) {
        return;
      }
      let record = await this.db.query.files.findFirst({
        where: eq(files.filepath, filePath)
      });

      if (!record) {
        await this.db.insert(files).values({
          filepath: filePath,
          lastSeenAt: new Date()
        });
        record = await this.db.query.files.findFirst({
          where: eq(files.filepath, filePath)
        });
        if (emit) {
          this.emit('file-added', { filePath, action: 'added' });
        }
      } else if (emit) {
        this.emit('file-modified', { filePath, action: reason === 'initial-sync' ? 'discovered' : 'modified' });
      }

      await this.db.update(files)
        .set({ lastSeenAt: new Date() })
        .where(eq(files.filepath, filePath));

      const needsProcessing = this.shouldQueueForProcessing(record, stats);
      if (needsProcessing) {
        await this.db.update(files)
          .set({ processingStatus: 'pending' })
          .where(eq(files.filepath, filePath));
        await this.processingQueue.addToQueue(record.id, {
          reason,
          queuedAt: new Date().toISOString()
        });
        this.emit('file-queued', { filePath, reason });
      }
    } catch (error) {
      console.error(`Failed to evaluate file ${filePath}:`, error);
    }
  }

  shouldQueueForProcessing(record, stats) {
    if (!record) {
      return true;
    }

    if (!record.processed_at) {
      return true;
    }

    if (!record.source_modified_at) {
      return true;
    }

    const recordedMtime = new Date(record.source_modified_at).getTime();
    if (Number.isNaN(recordedMtime)) {
      return true;
    }

    if (stats.mtimeMs > recordedMtime) {
      return true;
    }

    if (!record.file_hash) {
      return true;
    }

    return false;
  }

  async startBackgroundProcessing() {
    if (!this.backgroundWorker) {
      return;
    }
    if (!this.settings.paused) {
      this.backgroundWorker.start();
    }
  }

  async stopBackgroundProcessing() {
    if (this.backgroundWorker) {
      this.backgroundWorker.stop();
    }
  }

  async startWatchingFolder(folderPath) {
    if (!folderPath || this.watchedFolders.has(folderPath)) {
      return;
    }

    if (!fs.existsSync(folderPath)) {
      throw new Error(`Folder does not exist: ${folderPath}`);
    }

    const watcher = await this.fileWatcher.watchFolder(folderPath, {
      onAdd: async (filePath) => {
        await this.evaluateFileForProcessing(filePath, { reason: 'added' });
      },
      onChange: async (filePath) => {
        await this.evaluateFileForProcessing(filePath, { reason: 'modified' });
      },
      onRemove: async (filePath) => {
        await this.handleFileRemoval(filePath);
      },
      onError: (folder, error) => {
        this.emit('watcher-error', { folderPath: folder, error: error.message });
      }
    });

    this.watchedFolders.set(folderPath, watcher);
    this.emit('folder-watching', { folderPath, status: 'started' });
    await this.syncFolder(folderPath, { emit: false });
  }

  async stopWatchingFolder(folderPath) {
    const watcher = this.watchedFolders.get(folderPath);
    if (!watcher) {
      return;
    }
    await this.fileWatcher.unwatchFolder(folderPath);
    this.watchedFolders.delete(folderPath);
    this.emit('folder-watching', { folderPath, status: 'stopped' });
  }

  async handleFileRemoval(filePath) {
    this.emit('file-removed', { filePath, action: 'removed' });
    await this.db.update(files)
      .set({ processingStatus: 'removed' })
      .where(eq(files.filepath, filePath));
  }

  async setLlamaInstance(llamaInstance) {
    this.llmProcessor = new LLMProcessor(llamaInstance);
    if (this.backgroundWorker) {
      this.backgroundWorker.llmProcessor = this.llmProcessor;
    }
  }

  async setVlmInstance(options = {}) {
    const normalized = (options && typeof options === 'object' && (options.llamaInstance || options.vlmInstance))
      ? options
      : { vlmInstance: options };
    const onStatus = normalized.onStatus || ((status) => this.emit('vlm-status', status));
    this.vlmProcessor = new VLMProcessor({ ...normalized, onStatus });
    if (this.backgroundWorker) {
      this.backgroundWorker.vlmProcessor = this.vlmProcessor;
    }
  }

  setModelStatus(type, state) {
    if (!type) {
      return;
    }
    this.modelStatus[type] = state;
    if (this.backgroundWorker) {
      this.backgroundWorker.setModelStatus(this.modelStatus);
    }
  }

  async pauseProcessing() {
    this.settings.paused = true;
    await this.stopBackgroundProcessing();
  }

  async resumeProcessing() {
    this.settings.paused = false;
    await this.startBackgroundProcessing();
  }

  updateSettings(settings) {
    if (typeof settings.respectIdle === 'boolean') {
      this.settings.respectIdle = settings.respectIdle;
      if (this.backgroundWorker) {
        this.backgroundWorker.setRespectIdle(settings.respectIdle);
      }
    }
    if (typeof settings.maxConcurrent === 'number' && settings.maxConcurrent > 0) {
      this.settings.maxConcurrent = Math.floor(settings.maxConcurrent);
      if (this.backgroundWorker) {
        this.backgroundWorker.setConcurrency(this.settings.maxConcurrent);
      }
    }
  }

  getSettings() {
    return { ...this.settings };
  }

  async getPendingItems(limit = null) {
    if (!this.processingQueue) {
      return [];
    }
    return this.processingQueue.getPendingFiles(limit);
  }

  async getFileMetadata(filePath) {
    const record = await this.db.query.files.findFirst({
      where: eq(files.filepath, filePath)
    });
    const stats = await this.safeStat(filePath);

    if (!record && !stats) {
      return null;
    }

    const meta = {
      path: filePath,
      name: path.basename(filePath),
      size: stats ? stats.size : record?.fileSize || 0,
      created: stats ? stats.birthtime : record?.createdAt,
      modified: stats ? stats.mtime : record?.sourceModifiedAt,
      processingStatus: record?.processingStatus || 'pending',
      qualityScore: record?.qualityScore || null,
      fileType: record?.fileType || null,
      annotations: record?.annotation || null,
      fileHash: record?.fileHash || null,
      lastProcessed: record?.processedAt || record?.updatedAt || null
    };

    return meta;
  }

  async setAnnotation(filePath, annotation) {
    await this.db.update(files)
      .set({ annotation, updatedAt: new Date() })
      .where(eq(files.filepath, filePath));
    this.emit('annotation-updated', { filePath, annotation });
  }

  async getAnnotation(filePath) {
    const record = await this.db.query.files.findFirst({
      where: eq(files.filepath, filePath),
      columns: ['annotation']
    });
    return record?.annotation || null;
  }

  async removeFolder(folderPath) {
    await this.stopWatchingFolder(folderPath);
  }

  async dispose() {
    await this.stopBackgroundProcessing();
    this.stopSystemMonitoring();
    for (const folder of Array.from(this.watchedFolders.keys())) {
      await this.stopWatchingFolder(folder);
    }

    // Flush any pending telemetry data before shutdown
    if (this.telemetryService) {
      try {
        await this.telemetryService.forceFlush();
      } catch (err) {
        console.error('Error flushing telemetry on dispose:', err);
      }
    }

    closeDatabase();
  }

  async safeStat(filePath) {
    try {
      return await fs.promises.stat(filePath);
    } catch (err) {
      return null;
    }
  }

  startSystemMonitoring() {
    if (this.metricsTimer) {
      return;
    }
    this.metricsTimer = setInterval(() => {
      const metrics = this.collectSystemMetrics();
      this.emit('system-metrics', metrics);
    }, 5000);
  }

  stopSystemMonitoring() {
    if (this.metricsTimer) {
      clearInterval(this.metricsTimer);
      this.metricsTimer = null;
    }
  }

  collectSystemMetrics() {
    try {
      const cpus = os.cpus();
      let cpuUsage = 0;
      if (this.prevCpuSample) {
        let idleDelta = 0;
        let totalDelta = 0;
        cpus.forEach((cpu, idx) => {
          const prev = this.prevCpuSample[idx];
          const idle = cpu.times.idle - prev.idle;
          const total = Object.values(cpu.times).reduce((sum, val) => sum + val, 0) -
            Object.values(prev).reduce((sum, val) => sum + val, 0);
          idleDelta += idle;
          totalDelta += total;
        });
        if (totalDelta > 0) {
          cpuUsage = Math.round((1 - idleDelta / totalDelta) * 100);
        }
      }
      this.prevCpuSample = cpus.map((cpu) => ({ ...cpu.times }));

      const totalMem = os.totalmem();
      const freeMem = os.freemem();
      const usedMem = totalMem - freeMem;

      return {
        cpuUsage,
        memUsage: Math.round((usedMem / totalMem) * 100),
        totalMem: Math.round(totalMem / (1024 * 1024 * 1024)),
        usedMem: Math.round(usedMem / (1024 * 1024 * 1024)),
        freeMem: Math.round(freeMem / (1024 * 1024 * 1024))
      };
    } catch (error) {
      return {
        cpuUsage: 0,
        memUsage: 0,
        totalMem: 0,
        usedMem: 0,
        freeMem: 0
      };
    }
  }
}

module.exports = MainOrchestrator;
