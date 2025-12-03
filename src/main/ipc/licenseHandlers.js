/**
 * IPC handlers for license operations
 */
const { ipcMain } = require('electron');

function registerLicenseHandlers(getOrchestrator) {
  ipcMain.handle('license:register-globally', async (_event, licenseData, options) => {
    try {
      const orchestrator = getOrchestrator();
      if (!orchestrator || !orchestrator.licensingSystem) {
        return { success: false, error: 'Licensing system not initialized' };
      }
      return await orchestrator.licensingSystem.registerLicenseGlobally(licenseData, options);
    } catch (error) {
      console.error('Error registering license globally:', error);
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('license:sync', async () => {
    try {
      const orchestrator = getOrchestrator();
      if (!orchestrator || !orchestrator.licensingSystem) {
        return { success: false, error: 'Licensing system not initialized' };
      }
      return await orchestrator.licensingSystem.syncLicenses();
    } catch (error) {
      console.error('Error syncing licenses:', error);
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('license:verify-online', async (_event, licenseId, fileHash) => {
    try {
      const orchestrator = getOrchestrator();
      if (!orchestrator || !orchestrator.licensingSystem) {
        return { success: false, error: 'Licensing system not initialized' };
      }
      return await orchestrator.licensingSystem.verifyLicenseOnline(licenseId, fileHash);
    } catch (error) {
      console.error('Error verifying license online:', error);
      return { success: false, error: error.message };
    }
  });
}

module.exports = { registerLicenseHandlers };
