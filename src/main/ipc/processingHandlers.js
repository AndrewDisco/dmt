/**
 * IPC handlers for processing operations
 */
const { ipcMain } = require('electron');
const { loadConfig, saveConfig } = require('../config');
const { processTextWithLLM } = require('../llm');

function registerProcessingHandlers(getOrchestrator, getLlamaInstance, getAutoUpdater) {
  // Handle getting processing status
  ipcMain.handle('get-processing-status', async () => {
    try {
      const orchestrator = getOrchestrator();
      if (!orchestrator) {
        throw new Error('Orchestrator not initialized');
      }

      const pendingFiles = await orchestrator.getPendingItems();
      return { success: true, pendingFiles };
    } catch (error) {
      console.error('Error getting processing status:', error);
      return { success: false, error: error.message };
    }
  });

  // Handle processing text with LLM
  ipcMain.handle('process-text-with-llm', async (_event, text) => {
    try {
      const llamaInstance = getLlamaInstance();
      const qualityScore = await processTextWithLLM(text, llamaInstance);
      return { success: true, qualityScore };
    } catch (error) {
      console.error('Error processing text with LLM:', error);
      return { success: false, error: error.message };
    }
  });

  // Handle getting LLM status
  ipcMain.handle('get-llm-status', () => {
    const llamaInstance = getLlamaInstance();
    return { success: true, isInitialized: llamaInstance !== null };
  });

  // Handle getting processing settings
  ipcMain.handle('get-processing-settings', () => {
    try {
      const orchestrator = getOrchestrator();
      if (!orchestrator) return { success: false, error: 'Not ready' };

      const cfg = loadConfig();
      const settings = orchestrator.getSettings();

      return {
        success: true,
        respectIdle: !!settings.respectIdle,
        maxConcurrent: settings.maxConcurrent,
        paused: !!settings.paused,
        autoUpdateEnabled: cfg.settings ? !!cfg.settings.autoUpdateEnabled : true
      };
    } catch (e) {
      return { success: false, error: e.message };
    }
  });

  // Handle setting processing settings
  ipcMain.handle('set-processing-settings', (_event, settings) => {
    try {
      const orchestrator = getOrchestrator();
      if (!orchestrator) return { success: false, error: 'Not ready' };

      orchestrator.updateSettings(settings);

      const cfg = loadConfig();
      cfg.settings = cfg.settings || {};

      if (typeof settings.maxConcurrent === 'number') {
        cfg.settings.maxConcurrent = Math.floor(settings.maxConcurrent);
      }
      if (typeof settings.respectIdle === 'boolean') {
        cfg.settings.respectIdle = settings.respectIdle;
      }
      if (typeof settings.autoUpdateEnabled === 'boolean') {
        cfg.settings.autoUpdateEnabled = settings.autoUpdateEnabled;
      }

      saveConfig(cfg);

      const autoUpdater = getAutoUpdater();
      if (settings.autoUpdateEnabled && autoUpdater) {
        autoUpdater.checkForUpdatesAndNotify().catch(() => {});
      }

      return { success: true };
    } catch (e) {
      return { success: false, error: e.message };
    }
  });

  // Handle pausing processing
  ipcMain.handle('pause-processing', async () => {
    try {
      const orchestrator = getOrchestrator();
      if (!orchestrator) return { success: false, error: 'Not ready' };

      await orchestrator.pauseProcessing();

      const cfg = loadConfig();
      cfg.settings = cfg.settings || {};
      cfg.settings.processingPaused = true;
      saveConfig(cfg);

      return { success: true };
    } catch (e) {
      return { success: false, error: e.message };
    }
  });

  // Handle resuming processing
  ipcMain.handle('resume-processing', async () => {
    try {
      const orchestrator = getOrchestrator();
      if (!orchestrator) return { success: false, error: 'Not ready' };

      await orchestrator.resumeProcessing();

      const cfg = loadConfig();
      cfg.settings = cfg.settings || {};
      cfg.settings.processingPaused = false;
      saveConfig(cfg);

      return { success: true };
    } catch (e) {
      return { success: false, error: e.message };
    }
  });

  // Handle subscribing to processing updates
  ipcMain.handle('subscribe-to-processing-updates', async () => {
    try {
      const orchestrator = getOrchestrator();
      if (!orchestrator) throw new Error('Not ready');

      if (!orchestrator.getSettings().paused) {
        await orchestrator.startBackgroundProcessing();
      }

      return { success: true };
    } catch (error) {
      console.error('Error subscribing to processing updates:', error);
      return { success: false, error: error.message };
    }
  });
}

module.exports = { registerProcessingHandlers };
