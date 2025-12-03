/**
 * IPC handlers registry - registers all IPC handlers
 */
const { registerFolderHandlers } = require('./folderHandlers');
const { registerProcessingHandlers } = require('./processingHandlers');
const { registerAuthHandlers } = require('./authHandlers');
const { registerLicenseHandlers } = require('./licenseHandlers');
const { registerBillingHandlers } = require('./billingHandlers');
const { registerWebRTCHandlers, cleanupWebRTC } = require('./webrtcHandlers');
const { registerSystemHandlers } = require('./systemHandlers');

/**
 * Register all IPC handlers
 * @param {Object} context - Application context with getter functions
 */
function registerAllHandlers(context) {
  const {
    getOrchestrator,
    getLlamaInstance,
    getAutoUpdater,
    getMainWindow,
    getSystemTrayManager,
    runBootstrapChecks
  } = context;

  // Register handlers by category
  registerFolderHandlers(getOrchestrator);
  registerProcessingHandlers(getOrchestrator, getLlamaInstance, getAutoUpdater);
  registerAuthHandlers();
  registerLicenseHandlers(getOrchestrator);
  registerBillingHandlers();
  registerWebRTCHandlers(getMainWindow, getSystemTrayManager);
  registerSystemHandlers(getOrchestrator, getSystemTrayManager, getAutoUpdater, runBootstrapChecks);
}

module.exports = {
  registerAllHandlers,
  cleanupWebRTC
};
