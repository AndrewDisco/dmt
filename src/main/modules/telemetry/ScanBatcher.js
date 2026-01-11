// ScanBatcher - Batches file scan data for efficient submission
const { EventEmitter } = require('events');

class ScanBatcher extends EventEmitter {
  constructor(options = {}) {
    super();

    this.maxBatchSize = options.maxBatchSize || 1000;
    this.flushIntervalMs = options.flushIntervalMs || 60000; // 60 seconds default

    this.batch = [];
    this.flushTimer = null;

    // Start auto-flush timer
    this._startFlushTimer();
  }

  /**
   * Add a file to the current batch
   * @param {Object} fileData - File scan data
   */
  addFile(fileData) {
    // Validate and normalize file data
    const normalizedData = this._normalizeFileData(fileData);

    this.batch.push(normalizedData);

    // Emit batch-full event if we've reached the limit
    if (this.batch.length >= this.maxBatchSize) {
      this.emit('batch-full');
    }
  }

  /**
   * Normalize file data to match API schema
   */
  _normalizeFileData(fileData) {
    return {
      file_hash: fileData.file_hash || fileData.hash,
      file_name: fileData.file_name || fileData.fileName,
      file_size: fileData.file_size || fileData.size,
      media_type: fileData.media_type || fileData.mediaType || this._inferMediaType(fileData),
      file_extension: fileData.file_extension || fileData.extension,
      mime_type: fileData.mime_type || fileData.mimeType,
      width: fileData.width,
      height: fileData.height,
      duration: fileData.duration,
      bitrate: fileData.bitrate,
      sample_rate: fileData.sample_rate || fileData.sampleRate,
      channels: fileData.channels,
      frame_rate: fileData.frame_rate || fileData.frameRate,
      codec: fileData.codec,
      quality_score: fileData.quality_score || fileData.qualityScore,
      quality_tier: fileData.quality_tier || fileData.qualityTier || this._inferQualityTier(fileData.quality_score || fileData.qualityScore),
      estimated_value: fileData.estimated_value || fileData.estimatedValue,
      content_category: fileData.content_category || fileData.contentCategory || this._inferCategory(fileData)
    };
  }

  /**
   * Infer media type from extension or mime type
   */
  _inferMediaType(fileData) {
    const ext = (fileData.file_extension || fileData.extension || '').toLowerCase();
    const mime = (fileData.mime_type || fileData.mimeType || '').toLowerCase();

    if (mime.startsWith('image/') || ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.tiff', '.raw', '.psd'].includes(ext)) {
      return 'image';
    }
    if (mime.startsWith('video/') || ['.mp4', '.mov', '.avi', '.mkv', '.webm', '.wmv', '.flv'].includes(ext)) {
      return 'video';
    }
    if (mime.startsWith('audio/') || ['.mp3', '.wav', '.flac', '.aac', '.ogg', '.m4a', '.wma'].includes(ext)) {
      return 'audio';
    }
    if (mime.startsWith('application/pdf') || ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.epub'].includes(ext)) {
      return 'document';
    }
    return 'other';
  }

  /**
   * Infer quality tier from score
   */
  _inferQualityTier(score) {
    if (score == null) return null;
    if (score >= 90) return 'platinum';
    if (score >= 70) return 'gold';
    if (score >= 50) return 'silver';
    return 'bronze';
  }

  /**
   * Infer content category from file data
   */
  _inferCategory(fileData) {
    const mediaType = fileData.media_type || fileData.mediaType || this._inferMediaType(fileData);
    const ext = (fileData.file_extension || fileData.extension || '').toLowerCase();

    // Default categories by media type
    const defaults = {
      'image': 'photo',
      'video': 'footage',
      'audio': 'music',
      'document': 'pdf',
      'other': 'data'
    };

    // More specific inference based on extension
    if (mediaType === 'image') {
      if (['.psd', '.ai', '.svg'].includes(ext)) return 'artwork';
      if (['.png'].includes(ext) && fileData.width && fileData.width < 256) return 'icon';
    }
    if (mediaType === 'audio') {
      if (['.wav', '.flac', '.aiff'].includes(ext)) return 'music';
      if (fileData.duration && fileData.duration > 600) return 'podcast'; // > 10 minutes
    }

    return defaults[mediaType] || 'other';
  }

  /**
   * Get current batch
   */
  getBatch() {
    return [...this.batch];
  }

  /**
   * Clear current batch
   */
  clearBatch() {
    this.batch = [];
  }

  /**
   * Get batch size
   */
  getSize() {
    return this.batch.length;
  }

  /**
   * Check if batch is empty
   */
  isEmpty() {
    return this.batch.length === 0;
  }

  /**
   * Check if batch is full
   */
  isFull() {
    return this.batch.length >= this.maxBatchSize;
  }

  /**
   * Get batch statistics
   */
  getStats() {
    const batch = this.batch;

    if (batch.length === 0) {
      return {
        count: 0,
        totalSize: 0,
        byMediaType: {},
        byQualityTier: {}
      };
    }

    const totalSize = batch.reduce((sum, f) => sum + (f.file_size || 0), 0);
    const byMediaType = {};
    const byQualityTier = {};

    for (const file of batch) {
      const mediaType = file.media_type || 'other';
      const tier = file.quality_tier || 'unknown';

      byMediaType[mediaType] = (byMediaType[mediaType] || 0) + 1;
      byQualityTier[tier] = (byQualityTier[tier] || 0) + 1;
    }

    return {
      count: batch.length,
      totalSize,
      byMediaType,
      byQualityTier
    };
  }

  /**
   * Start auto-flush timer
   */
  _startFlushTimer() {
    if (this.flushTimer) {
      clearInterval(this.flushTimer);
    }

    this.flushTimer = setInterval(() => {
      if (!this.isEmpty()) {
        this.emit('flush-timer');
      }
    }, this.flushIntervalMs);
  }

  /**
   * Stop auto-flush timer
   */
  stopFlushTimer() {
    if (this.flushTimer) {
      clearInterval(this.flushTimer);
      this.flushTimer = null;
    }
  }

  /**
   * Restart flush timer (useful after manual flush)
   */
  restartFlushTimer() {
    this._startFlushTimer();
  }

  /**
   * Destroy the batcher (cleanup)
   */
  destroy() {
    this.stopFlushTimer();
    this.clearBatch();
    this.removeAllListeners();
  }
}

module.exports = {
  ScanBatcher
};
