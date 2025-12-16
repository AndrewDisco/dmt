/**
 * IPC handlers for processing operations
 *
 * These handlers are thin routing layers that delegate business logic
 * to appropriate modules (SettingsManager, Orchestrator, etc.)
 */
const { ipcMain } = require('electron');
const { getSettingsManager } = require('../modules/settings/SettingsManager');

function registerProcessingHandlers(getOrchestrator, getLlamaInstance, getAutoUpdater) {
  // Initialize settings manager with dependencies
  const settingsManager = getSettingsManager();

  // Lazy initialization of settings manager
  const ensureSettingsManager = () => {
    const orchestrator = getOrchestrator();
    if (orchestrator && !settingsManager.orchestrator) {
      settingsManager.initialize(orchestrator, getAutoUpdater());
    }
    return settingsManager;
  };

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
      if (!llamaInstance) {
        throw new Error('LLM not initialized');
      }

      // Delegate to LLM processor
      const orchestrator = getOrchestrator();
      if (orchestrator && orchestrator.llmProcessor) {
        const result = await orchestrator.llmProcessor.analyzeTextQuality(text);
        return { success: true, qualityScore: result?.overallQuality || result || 0.5 };
      }

      return { success: false, error: 'LLM processor not available' };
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
      const manager = ensureSettingsManager();
      const settings = manager.getProcessingSettings();
      return { success: true, ...settings };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  // Handle setting processing settings
  ipcMain.handle('set-processing-settings', async (_event, settings) => {
    try {
      const manager = ensureSettingsManager();
      return await manager.updateProcessingSettings(settings);
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  // Handle pausing processing
  ipcMain.handle('pause-processing', async () => {
    try {
      const manager = ensureSettingsManager();
      return await manager.pauseProcessing();
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  // Handle resuming processing
  ipcMain.handle('resume-processing', async () => {
    try {
      const manager = ensureSettingsManager();
      return await manager.resumeProcessing();
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  // Handle subscribing to processing updates
  ipcMain.handle('subscribe-to-processing-updates', async () => {
    try {
      const manager = ensureSettingsManager();
      return await manager.subscribeToProcessingUpdates();
    } catch (error) {
      console.error('Error subscribing to processing updates:', error);
      return { success: false, error: error.message };
    }
  });
}

module.exports = { registerProcessingHandlers };
