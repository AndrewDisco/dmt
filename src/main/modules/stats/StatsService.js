// Stats Service - Anonymous telemetry and error reporting (always enabled)
const { EventEmitter } = require('events');
const { getApiClient } = require('../api/ApiClient');
const os = require('os');

class StatsService extends EventEmitter {
  constructor() {
    super();
    this.apiClient = getApiClient();
    this.statsBuffer = [];
    this.errorBuffer = [];
    this.maxBufferSize = 50;

    // Start periodic submission (every 6 hours)
    this.startPeriodicSubmission();

    console.log('StatsService initialized (telemetry enabled)');
  }

  // Get anonymous system info
  getSystemInfo() {
    try {
      const pkg = require('../../../../package.json');
      return {
        app_version: pkg.version || '1.0.0',
        platform: process.platform,
        arch: process.arch,
        os_version: os.release(),
        node_version: process.version,
        total_memory_gb: Math.round(os.totalmem() / (1024 * 1024 * 1024) * 100) / 100,
        cpu_cores: os.cpus().length
      };
    } catch (error) {
      console.error('Error getting system info:', error);
      return {
        app_version: '1.0.0',
        platform: process.platform
      };
    }
  }

  // Track usage stat
  trackUsage(stat) {
    try {
      if (!this.apiClient.isOnline) {
        return;
      }

      this.statsBuffer.push({
        ...stat,
        timestamp: new Date().toISOString()
      });

      // If buffer is full, submit immediately
      if (this.statsBuffer.length >= this.maxBufferSize) {
        this.submitUsageStats();
      }
    } catch (error) {
      console.error('Error tracking usage:', error);
    }
  }

  // Track file processing
  trackFileProcessing(result) {
    this.trackUsage({
      event_type: 'file_processed',
      file_type: result.fileType,
      processing_time_ms: result.processingTimeMs,
      quality_score: result.qualityScore,
      processing_method: result.processingMethod,
      success: result.success
    });
  }

  // Track license generation
  trackLicenseGeneration(license) {
    this.trackUsage({
      event_type: 'license_generated',
      license_tier: license.licenseTier,
      value_score: license.valueAssessment?.overallValue
    });
  }

  // Track license registration (cloud sync)
  trackLicenseRegistration(result) {
    this.trackUsage({
      event_type: 'license_registered',
      success: result.success,
      license_tier: result.tier
    });
  }

  // Track WebRTC file transfer
  trackFileTransfer(transfer) {
    this.trackUsage({
      event_type: 'file_transfer',
      connection_type: transfer.connectionType, // 'p2p' or 'relay'
      file_size_mb: Math.round(transfer.fileSize / (1024 * 1024) * 100) / 100,
      duration_seconds: transfer.durationSeconds,
      success: transfer.success
    });
  }

  // Track app lifecycle
  trackAppEvent(eventType, data = {}) {
    this.trackUsage({
      event_type: eventType, // 'app_start', 'app_stop', 'app_crash'
      ...data
    });
  }

  // Submit usage stats to API
  async submitUsageStats() {
    try {
      if (this.statsBuffer.length === 0) {
        return { success: true, message: 'No stats to submit' };
      }

      if (!this.apiClient.isOnline) {
        this.statsBuffer = [];
        return { success: false, dropped: true, reason: 'offline' };
      }

      console.log(`Submitting ${this.statsBuffer.length} usage stats`);

      // Aggregate stats
      const aggregated = this.aggregateStats(this.statsBuffer);

      const response = await this.apiClient.post('/api/v1/stats/usage', {
        ...this.getSystemInfo(),
        stats: aggregated,
        timestamp: new Date().toISOString()
      }, { skipOfflineQueue: true });

      if (response.success) {
        console.log('Usage stats submitted successfully');
        this.statsBuffer = []; // Clear buffer
        this.emit('stats-submitted', { count: aggregated.length });
      }

      return response;
    } catch (error) {
      console.error('Error submitting usage stats:', error);

      // If buffer is getting too large, discard oldest stats
      if (this.statsBuffer.length > this.maxBufferSize * 2) {
        this.statsBuffer = this.statsBuffer.slice(-this.maxBufferSize);
      }

      return {
        success: false,
        error: error.message
      };
    }
  }

  // Aggregate stats (combine similar events)
  aggregateStats(stats) {
    try {
      const aggregated = {};

      stats.forEach(stat => {
        const key = stat.event_type;

        if (!aggregated[key]) {
          aggregated[key] = {
            event_type: key,
            count: 0,
            total_processing_time_ms: 0,
            avg_quality_score: 0,
            success_count: 0,
            failure_count: 0
          };
        }

        aggregated[key].count++;

        if (stat.processing_time_ms) {
          aggregated[key].total_processing_time_ms += stat.processing_time_ms;
        }

        if (stat.quality_score) {
          aggregated[key].avg_quality_score += stat.quality_score;
        }

        if (stat.success) {
          aggregated[key].success_count++;
        } else if (stat.success === false) {
          aggregated[key].failure_count++;
        }
      });

      // Calculate averages
      Object.values(aggregated).forEach(agg => {
        if (agg.count > 0 && agg.avg_quality_score > 0) {
          agg.avg_quality_score = agg.avg_quality_score / agg.count;
        }
        if (agg.total_processing_time_ms > 0) {
          agg.avg_processing_time_ms = Math.round(agg.total_processing_time_ms / agg.count);
        }
      });

      return Object.values(aggregated);
    } catch (error) {
      console.error('Error aggregating stats:', error);
      return stats; // Return raw stats if aggregation fails
    }
  }

  // Report error
  async reportError(error, context = {}) {
    try {
      if (!this.apiClient.isOnline) {
        return { success: false, dropped: true, reason: 'offline' };
      }

      const errorReport = {
        message: error.message,
        stack: error.stack,
        name: error.name,
        context: {
          ...context,
          timestamp: new Date().toISOString()
        }
      };

      this.errorBuffer.push(errorReport);

      // Submit immediately if critical or buffer full
      if (context.critical || this.errorBuffer.length >= 10) {
        return await this.submitErrors();
      }

      return { success: true, queued: true };
    } catch (err) {
      console.error('Error reporting error:', err);
      return { success: false, error: err.message };
    }
  }

  // Submit error reports
  async submitErrors() {
    try {
      if (this.errorBuffer.length === 0) {
        return { success: true, message: 'No errors to submit' };
      }

      if (!this.apiClient.isOnline) {
        this.errorBuffer = [];
        return { success: false, dropped: true, reason: 'offline' };
      }

      console.log(`Submitting ${this.errorBuffer.length} error reports`);

      const response = await this.apiClient.post('/api/v1/stats/error', {
        ...this.getSystemInfo(),
        errors: this.errorBuffer,
        timestamp: new Date().toISOString()
      }, { skipOfflineQueue: true });

      if (response.success) {
        console.log('Error reports submitted successfully');
        this.errorBuffer = []; // Clear buffer
        this.emit('errors-submitted', { count: this.errorBuffer.length });
      }

      return response;
    } catch (error) {
      console.error('Error submitting error reports:', error);

      // If buffer is getting too large, discard oldest errors
      if (this.errorBuffer.length > 50) {
        this.errorBuffer = this.errorBuffer.slice(-25);
      }

      return {
        success: false,
        error: error.message
      };
    }
  }

  // Start periodic submission
  startPeriodicSubmission() {
    // Submit stats every 6 hours
    this.statsInterval = setInterval(() => {
      this.submitUsageStats();
      this.submitErrors();
    }, 6 * 60 * 60 * 1000); // 6 hours

    // Also submit on process exit
    process.on('beforeExit', () => {
      this.submitUsageStats();
      this.submitErrors();
    });
  }

  // Stop periodic submission
  stopPeriodicSubmission() {
    if (this.statsInterval) {
      clearInterval(this.statsInterval);
      this.statsInterval = null;
    }
  }

  // Get stats summary
  getStatsSummary() {
    return {
      buffered_stats: this.statsBuffer.length,
      buffered_errors: this.errorBuffer.length
    };
  }

  // Listen for API errors from ApiClient
  setupApiErrorListener() {
    this.apiClient.on('api-error', (errorDetails) => {
      this.reportError(new Error('API Error'), {
        api_error: true,
        ...errorDetails
      });
    });
  }
}

// Singleton instance
let statsServiceInstance = null;

function getStatsService() {
  if (!statsServiceInstance) {
    statsServiceInstance = new StatsService();
    statsServiceInstance.setupApiErrorListener();
  }
  return statsServiceInstance;
}

module.exports = {
  StatsService,
  getStatsService
};
