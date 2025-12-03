/**
 * IPC handlers for system operations (tray, updates, config)
 */
const { ipcMain } = require('electron');
const { loadConfig } = require('../config');
const { fetchBootstrapInfo } = require('../modules/network/BootstrapService');
const { modelExists } = require('../modules/models/ModelManager');

function registerSystemHandlers(getOrchestrator, getSystemTrayManager, getAutoUpdater, runBootstrapChecks) {
  // Handle ping
  ipcMain.handle('ping', () => 'pong');

  // Handle loading config
  ipcMain.handle('load-config', () => {
    return loadConfig();
  });

  // Expose app version
  ipcMain.handle('get-app-version', () => {
    try {
      const pkg = require('../../../package.json');
      return { success: true, version: pkg.version };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  // Trigger update check
  ipcMain.handle('trigger-update-check', async () => {
    try {
      await runBootstrapChecks();
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  // Install update now
  ipcMain.handle('install-update-now', async () => {
    try {
      const autoUpdater = getAutoUpdater();
      if (autoUpdater) {
        autoUpdater.quitAndInstall();
        return { success: true };
      }
      return { success: false, error: 'Auto updater not available' };
    } catch (e) {
      return { success: false, error: e.message };
    }
  });

  // Get model status
  ipcMain.handle('get-model-status', async () => {
    try {
      const pkg = require('../../../package.json');
      const info = await fetchBootstrapInfo(pkg.version);
      const status = {};

      for (const [type, url] of Object.entries(info.models || {})) {
        status[type] = { present: modelExists(type, url), url };
      }

      return { success: true, status };
    } catch (e) {
      return { success: false, error: e.message };
    }
  });

  // Toggle processing from tray
  ipcMain.on('toggle-processing-from-tray', async () => {
    try {
      const orchestrator = getOrchestrator();
      const systemTrayManager = getSystemTrayManager();
      if (!orchestrator) return;

      const status = await orchestrator.getProcessingSettings();
      if (status.paused) {
        await orchestrator.resumeProcessing();
        if (systemTrayManager) {
          systemTrayManager.updateProcessingStatus(true, false, status.filesProcessed || 0);
        }
      } else {
        await orchestrator.pauseProcessing();
        if (systemTrayManager) {
          systemTrayManager.updateProcessingStatus(false, true, status.filesProcessed || 0);
        }
      }
    } catch (error) {
      console.error('Error toggling processing from tray:', error);
    }
  });

  // Update tray status
  ipcMain.handle('update-tray-status', async (_event, data) => {
    try {
      const systemTrayManager = getSystemTrayManager();
      if (systemTrayManager) {
        systemTrayManager.updateProcessingStatus(
          data.isProcessing || false,
          data.isPaused || false,
          data.filesProcessed || 0
        );
      }
      return { success: true };
    } catch (error) {
      console.error('Error updating tray status:', error);
      return { success: false, error: error.message };
    }
  });
}

module.exports = { registerSystemHandlers };
