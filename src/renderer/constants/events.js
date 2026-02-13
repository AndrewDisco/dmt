/**
 * IPC Event Constants
 * Centralized event names for main-renderer communication
 */

(function(global) {
  'use strict';

  /**
   * Real-time update event types from main process
   */
  const EVENTS = {
    // System metrics
    SYSTEM_METRICS: 'system-metrics',

    // File events
    FILE_ADDED: 'file-added',
    FILE_MODIFIED: 'file-modified',
    FILE_REMOVED: 'file-removed',
    FILE_PROCESSED: 'file-processed',
    FILE_RESULT: 'file-result',

    // Processing events
    PROCESSING_ERROR: 'processing-error',
    PROCESSING_PAUSED: 'processing-paused',
    PROCESSING_RESUMED: 'processing-resumed',

    // Bootstrap/update events
    BOOTSTRAP_INFO: 'bootstrap-info',
    UPDATE_AVAILABLE: 'update-available',
    UPDATER_UPDATE_AVAILABLE: 'updater-update-available',
    UPDATER_UPDATE_DOWNLOADED: 'updater-update-downloaded',
    UPDATER_ERROR: 'updater-error',

    // Model events
    MODEL_READY: 'model-ready',
    MODEL_DOWNLOAD_STARTED: 'model-download-started',
    MODEL_DOWNLOAD_PROGRESS: 'model-download-progress',
    MODEL_DOWNLOAD_COMPLETED: 'model-download-completed',
    MODEL_DOWNLOAD_ERROR: 'model-download-error',

    // Folder/watcher events
    FOLDER_WATCHING: 'folder-watching',
    WATCHER_ERROR: 'watcher-error',

    // API connectivity
    API_STATUS: 'api-status',

    // Model runtime status
    LLM_STATUS: 'llm-status',
    VLM_STATUS: 'vlm-status',

    // WebRTC events
    WEBRTC_FILE_SHARED: 'webrtc-file-shared',
    WEBRTC_FILE_RECEIVED: 'webrtc-file-received',
    WEBRTC_TRANSFER_PROGRESS: 'webrtc-transfer-progress',
    WEBRTC_TRANSFER_COMPLETE: 'webrtc-transfer-complete',
    WEBRTC_TRANSFER_ERROR: 'webrtc-transfer-error',
    WEBRTC_CONNECTION_STATE: 'webrtc-connection-state'
  };

  /**
   * Log types for activity feed
   */
  const LOG_TYPES = {
    INFO: 'info',
    SUCCESS: 'success',
    WARNING: 'warning',
    ERROR: 'error'
  };

  /**
   * Processing status values
   */
  const PROCESSING_STATUS = {
    PENDING: 'pending',
    PROCESSING: 'processing',
    COMPLETED: 'completed',
    FAILED: 'failed'
  };

  /**
   * Transfer status values
   */
  const TRANSFER_STATUS = {
    ACTIVE: 'active',
    COMPLETED: 'completed',
    ERROR: 'error',
    CANCELLED: 'cancelled'
  };

  /**
   * Tab identifiers
   */
  const TABS = {
    OVERVIEW: 'overview',
    ACTIVITY: 'activity',
    TRANSFER: 'transfer',
    SETTINGS: 'settings'
  };

  /**
   * Build environment types
   */
  const BUILD_TYPES = {
    DEVELOPMENT: 'development',
    STAGING: 'staging',
    PRODUCTION: 'production'
  };

  // Expose constants globally
  global.constants = {
    EVENTS,
    LOG_TYPES,
    PROCESSING_STATUS,
    TRANSFER_STATUS,
    TABS,
    BUILD_TYPES
  };

})(typeof window !== 'undefined' ? window : this);
