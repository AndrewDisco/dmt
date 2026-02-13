// TelemetryService - File scan telemetry for anonymous and authenticated modes
const { EventEmitter } = require('events');
const { getApiClient } = require('../api/ApiClient');
const { getDeviceIdentifier } = require('../device/DeviceIdentifier');
const { ScanBatcher } = require('./ScanBatcher');

class TelemetryService extends EventEmitter {
  constructor(options = {}) {
    super();

    this.apiClient = getApiClient();
    this.deviceIdentifier = getDeviceIdentifier();

    // Initialize batcher
    this.batcher = new ScanBatcher({
      maxBatchSize: options.maxBatchSize || 1000,
      flushIntervalMs: options.flushIntervalMs || 60000
    });

    // Listen for batch events
    this.batcher.on('batch-full', () => {
      this.flushBatch().catch(err => {
        console.error('Failed to flush batch on full:', err);
      });
    });

    this.batcher.on('flush-timer', () => {
      this.flushBatch().catch(err => {
        console.error('Failed to flush batch on timer:', err);
      });
    });

    // Track submission stats
    this.stats = {
      filesSubmitted: 0,
      batchesSubmitted: 0,
      lastSubmitTime: null,
      errors: 0
    };

    console.log('TelemetryService initialized');
  }

  // ============================================
  // Anonymous Telemetry (No Auth Required)
  // ============================================

  /**
   * Called when a file is processed by BackgroundWorker
   * Adds file to batch for submission
   */
  onFileProcessed(fileData) {
    this.batcher.addFile(fileData);
    this.emit('file-queued', { hash: fileData.file_hash || fileData.hash });
  }

  /**
   * Flush current batch to API
   * Called automatically on batch-full or timer, or manually
   */
  async flushBatch() {
    const files = this.batcher.getBatch();

    if (files.length === 0) {
      return { submitted: 0 };
    }

    try {
      const devicePayload = await this.deviceIdentifier.getDevicePayload();

      const response = await this.apiClient.post('/api/v1/telemetry/scan', {
        device: {
          hardware_id: devicePayload.hardware_id,
          installation_id: devicePayload.installation_id,
          device_name: devicePayload.device_name,
          platform: devicePayload.platform,
          platform_version: devicePayload.platform_version,
          app_version: devicePayload.app_version
        },
        files: files
      });

      // Clear batch on success
      this.batcher.clearBatch();

      // Update stats
      this.stats.filesSubmitted += files.length;
      this.stats.batchesSubmitted += 1;
      this.stats.lastSubmitTime = new Date().toISOString();

      this.emit('batch-submitted', {
        count: files.length,
        accepted: response.accepted,
        deviceTotalFiles: response.device_total_files,
        deviceTotalValue: response.device_total_value
      });

      console.log(`Telemetry batch submitted: ${files.length} files`);

      return {
        submitted: files.length,
        accepted: response.accepted,
        deviceTotalFiles: response.device_total_files,
        deviceTotalSize: response.device_total_size,
        deviceTotalValue: response.device_total_value
      };
    } catch (error) {
      console.error('Failed to submit telemetry batch:', error);
      this.stats.errors += 1;

      this.emit('batch-error', { error: error.message, fileCount: files.length });

      // Keep files in batch for retry
      throw error;
    }
  }

  /**
   * Get device summary (anonymous)
   * Returns aggregated stats for the current device
   */
  async getDeviceSummary() {
    try {
      const hardwareId = await this.deviceIdentifier.getHardwareId();
      const response = await this.apiClient.get(`/api/v1/telemetry/device/${hardwareId}/summary`);

      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Failed to get device summary:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get top files for device (anonymous)
   * Returns the most valuable files (up to 20)
   */
  async getTopFiles(options = {}) {
    try {
      const hardwareId = await this.deviceIdentifier.getHardwareId();
      const params = new URLSearchParams();

      if (options.page) params.append('page', options.page);
      if (options.page_size) params.append('page_size', options.page_size);
      if (options.quality_tier) params.append('quality_tier', options.quality_tier);
      if (options.content_category) params.append('content_category', options.content_category);

      const queryString = params.toString();
      const url = `/api/v1/telemetry/device/${hardwareId}/files${queryString ? '?' + queryString : ''}`;

      const response = await this.apiClient.get(url);

      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Failed to get top files:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get device claim status (anonymous)
   * Check if device exists and is claimed
   */
  async getClaimStatus() {
    try {
      const hardwareId = await this.deviceIdentifier.getHardwareId();
      const response = await this.apiClient.get(`/api/v1/telemetry/device/${hardwareId}/status`);

      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Failed to get claim status:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // ============================================
  // Authenticated Telemetry (Auth Required)
  // ============================================

  /**
   * Get user insights across all devices
   * Requires authentication
   */
  async getUserInsights() {
    try {
      const response = await this.apiClient.get('/api/v1/telemetry/insights');

      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Failed to get user insights:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Claim device for authenticated user
   * Called automatically on login, can also be called manually
   */
  async claimDevice() {
    try {
      const devicePayload = await this.deviceIdentifier.getDevicePayload();

      const response = await this.apiClient.post('/api/v1/telemetry/claim', {
        hardware_id: devicePayload.hardware_id,
        installation_id: devicePayload.installation_id
      });

      this.emit('device-claimed', {
        deviceId: response.device_id,
        hardwareId: response.hardware_id
      });

      return {
        success: true,
        data: response
      };
    } catch (error) {
      // 409 Conflict means device already claimed by this user - that's OK
      if (error.originalError?.status === 409) {
        return {
          success: true,
          data: { message: 'Device already claimed' }
        };
      }

      console.error('Failed to claim device:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get list of all claimed devices for authenticated user
   */
  async getClaimedDevices() {
    try {
      const response = await this.apiClient.get('/api/v1/telemetry/devices');

      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Failed to get claimed devices:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get user's files across all claimed devices
   */
  async getUserFiles(options = {}) {
    try {
      const params = new URLSearchParams();

      if (options.page) params.append('page', options.page);
      if (options.page_size) params.append('page_size', options.page_size);
      if (options.quality_tier) params.append('quality_tier', options.quality_tier);
      if (options.content_category) params.append('content_category', options.content_category);

      const queryString = params.toString();
      const url = `/api/v1/telemetry/files${queryString ? '?' + queryString : ''}`;

      const response = await this.apiClient.get(url);

      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Failed to get user files:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // ============================================
  // Utility Methods
  // ============================================

  /**
   * Get current batch status
   */
  getBatchStatus() {
    return {
      size: this.batcher.getSize(),
      maxSize: this.batcher.maxBatchSize,
      isEmpty: this.batcher.isEmpty(),
      isFull: this.batcher.isFull(),
      stats: this.batcher.getStats()
    };
  }

  /**
   * Get submission statistics
   */
  getStats() {
    return {
      ...this.stats,
      pendingFiles: this.batcher.getSize()
    };
  }

  /**
   * Force flush - submit batch immediately
   */
  async forceFlush() {
    return this.flushBatch();
  }

  /**
   * Clear pending batch without submitting
   */
  clearPendingBatch() {
    const count = this.batcher.getSize();
    this.batcher.clearBatch();
    return { cleared: count };
  }

  /**
   * Submit a single file immediately (bypasses batching)
   */
  async submitFile(fileData) {
    try {
      const devicePayload = await this.deviceIdentifier.getDevicePayload();
      const normalizedFile = this.batcher._normalizeFileData(fileData);

      const response = await this.apiClient.post('/api/v1/telemetry/scan', {
        device: {
          hardware_id: devicePayload.hardware_id,
          installation_id: devicePayload.installation_id,
          device_name: devicePayload.device_name,
          platform: devicePayload.platform,
          platform_version: devicePayload.platform_version,
          app_version: devicePayload.app_version
        },
        files: [normalizedFile]
      });

      this.stats.filesSubmitted += 1;

      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Failed to submit single file:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Destroy service (cleanup)
   */
  destroy() {
    this.batcher.destroy();
    this.removeAllListeners();
    console.log('TelemetryService destroyed');
  }
}

// Singleton instance
let telemetryServiceInstance = null;

function getTelemetryService(options = {}) {
  if (!telemetryServiceInstance) {
    telemetryServiceInstance = new TelemetryService(options);
  }
  return telemetryServiceInstance;
}

module.exports = {
  TelemetryService,
  getTelemetryService
};
