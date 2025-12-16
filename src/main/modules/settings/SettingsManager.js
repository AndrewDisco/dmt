/**
 * SettingsManager - Centralized settings management
 *
 * Handles all settings-related operations including:
 * - Getting and setting processing settings
 * - Persisting settings to config file
 * - Triggering side effects (like auto-update checks)
 */
const { loadConfig, saveConfig } = require('../../config');

class SettingsManager {
  constructor() {
    this.orchestrator = null;
    this.autoUpdater = null;
  }

  /**
   * Initialize with dependencies
   */
  initialize(orchestrator, autoUpdater = null) {
    this.orchestrator = orchestrator;
    this.autoUpdater = autoUpdater;
  }

  /**
   * Get current processing settings
   */
  getProcessingSettings() {
    if (!this.orchestrator) {
      throw new Error('SettingsManager not initialized');
    }

    const config = loadConfig();
    const orchestratorSettings = this.orchestrator.getSettings();

    return {
      respectIdle: !!orchestratorSettings.respectIdle,
      maxConcurrent: orchestratorSettings.maxConcurrent,
      paused: !!orchestratorSettings.paused,
      autoUpdateEnabled: config.settings?.autoUpdateEnabled ?? true
    };
  }

  /**
   * Update processing settings
   */
  async updateProcessingSettings(settings) {
    if (!this.orchestrator) {
      throw new Error('SettingsManager not initialized');
    }

    // Update orchestrator settings
    this.orchestrator.updateSettings(settings);

    // Persist to config file
    this.persistSettings(settings);

    // Handle side effects
    await this.handleSettingsChangeEffects(settings);

    return { success: true };
  }

  /**
   * Pause processing
   */
  async pauseProcessing() {
    if (!this.orchestrator) {
      throw new Error('SettingsManager not initialized');
    }

    await this.orchestrator.pauseProcessing();
    this.persistPausedState(true);

    return { success: true };
  }

  /**
   * Resume processing
   */
  async resumeProcessing() {
    if (!this.orchestrator) {
      throw new Error('SettingsManager not initialized');
    }

    await this.orchestrator.resumeProcessing();
    this.persistPausedState(false);

    return { success: true };
  }

  /**
   * Start background processing subscription
   */
  async subscribeToProcessingUpdates() {
    if (!this.orchestrator) {
      throw new Error('SettingsManager not initialized');
    }

    if (!this.orchestrator.getSettings().paused) {
      await this.orchestrator.startBackgroundProcessing();
    }

    return { success: true };
  }

  // Private methods

  /**
   * Persist settings to config file
   */
  persistSettings(settings) {
    const config = loadConfig();
    config.settings = config.settings || {};

    if (typeof settings.maxConcurrent === 'number') {
      config.settings.maxConcurrent = Math.floor(settings.maxConcurrent);
    }
    if (typeof settings.respectIdle === 'boolean') {
      config.settings.respectIdle = settings.respectIdle;
    }
    if (typeof settings.autoUpdateEnabled === 'boolean') {
      config.settings.autoUpdateEnabled = settings.autoUpdateEnabled;
    }

    saveConfig(config);
  }

  /**
   * Persist paused state to config file
   */
  persistPausedState(paused) {
    const config = loadConfig();
    config.settings = config.settings || {};
    config.settings.processingPaused = paused;
    saveConfig(config);
  }

  /**
   * Handle side effects from settings changes
   */
  async handleSettingsChangeEffects(settings) {
    // Trigger auto-update check if enabled
    if (settings.autoUpdateEnabled && this.autoUpdater) {
      try {
        await this.autoUpdater.checkForUpdatesAndNotify();
      } catch (error) {
        // Silently ignore auto-update errors
        console.log('Auto-update check skipped:', error.message);
      }
    }
  }
}

// Singleton instance
let instance = null;

function getSettingsManager() {
  if (!instance) {
    instance = new SettingsManager();
  }
  return instance;
}

module.exports = { SettingsManager, getSettingsManager };
