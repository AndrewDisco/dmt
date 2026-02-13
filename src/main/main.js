/**
 * IPTO-DMT Main Process
 * Electron application entry point - orchestrates all modules
 */
const { app, BrowserWindow, dialog, shell, powerMonitor, session } = require('electron');
const path = require('path');
<<<<<<< HEAD
const os = require('os');

// Core modules
const { initializeLlama } = require('./llm');
const { loadConfig, saveConfig } = require('./config');
=======

// Avoid Chromium hang monitor dialogs during long native model loads.
app.commandLine.appendSwitch('disable-hang-monitor');

// Global error handlers to catch crashes
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

const { initializeLlama, processTextWithLLM } = require('./llm');
const { addFolderToConfig, loadConfig, removeFolderFromConfig, saveConfig } = require('./config');
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
const MainOrchestrator = require('./MainOrchestrator');
const SystemTrayManager = require('./modules/system/SystemTrayManager');
const { getAppConfig } = require('./modules/config/AppConfig');
<<<<<<< HEAD
const { fetchBootstrapInfo, isUpdateAvailable } = require('./modules/network/BootstrapService');
const { ensureModels } = require('./modules/models/ModelManager');
=======
const { getApiClient } = require('./modules/api/ApiClient');

// Disable GPU acceleration to fix potential rendering issues
app.disableHardwareAcceleration();
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e

// IPC handlers
const { registerAllHandlers, cleanupWebRTC } = require('./ipc');

// Deep link handling
const { setupDeepLinkProtocol, setupDeepLinkHandlers } = require('./deepLinkHandler');

// ============================================================================
// Application State
// ============================================================================
let mainWindow = null;
let orchestrator = null;
let systemTrayManager = null;
let llamaInstance = null;
let autoUpdaterRef = null;
let isQuitting = false;

// Initialize configuration
const appConfig = getAppConfig();
if (appConfig.isDevelopment()) {
  console.log('\n');
  appConfig.printSummary();
  console.log('\n');
}

<<<<<<< HEAD
// ============================================================================
// State Getters (for IPC handlers)
// ============================================================================
const getMainWindow = () => mainWindow;
const getOrchestrator = () => orchestrator;
const getLlamaInstance = () => llamaInstance;
const getAutoUpdater = () => autoUpdaterRef;
const getSystemTrayManager = () => systemTrayManager;
=======
// LLM instance
let llamaInstance = null;
let llmStatus = 'idle';
let vlmStatus = 'idle';
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e

// ============================================================================
// Window Management
// ============================================================================
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    show: false,  // Don't show until ready
    webPreferences: {
      preload: path.join(__dirname, '../preload/preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      webSecurity: true,
    },
  });

<<<<<<< HEAD
  mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));

=======
  // and load the index.html of the app.
  const htmlPath = path.join(__dirname, '../renderer/index.html');
  console.log('Loading HTML from:', htmlPath);

  // Log renderer process crashes
  mainWindow.webContents.on('render-process-gone', (event, details) => {
    console.error('Renderer process gone:', details);
  });

  // Log renderer console messages in development
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
  if (process.env.NODE_ENV === 'development') {
    mainWindow.webContents.on('console-message', (event, level, message, line, sourceId) => {
      console.log('Renderer console:', message);
    });
  }

<<<<<<< HEAD
  // Handle window close - minimize to tray instead of quitting
=======
  // Log main frame load failures
  mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription, validatedURL, isMainFrame) => {
    if (isMainFrame) {
      console.error('Main frame failed to load:', errorCode, errorDescription, validatedURL);
    }
  });

  // Show window when ready
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  // Open the DevTools in development only - after page load
  mainWindow.webContents.once('did-finish-load', () => {
    if (process.env.NODE_ENV === 'development') {
      mainWindow.webContents.openDevTools();
    }
  });

  // Load the file
  mainWindow.loadFile(htmlPath).catch(err => {
    console.error('loadFile failed:', err.message);
  });

  // Handle window close event
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
  mainWindow.on('close', (event) => {
    if (isQuitting) return;

    event.preventDefault();
    mainWindow.hide();

    // Show notification on Linux without tray
    if (os.platform() === 'linux' && systemTrayManager && !systemTrayManager.tray) {
      systemTrayManager.showDesktopNotification(
        'IPTO.AI Minimized',
        'Application is running in background. Use Ctrl+Alt+D to restore.'
      );
    }
  });

<<<<<<< HEAD
  return mainWindow;
}

// ============================================================================
// Content Security Policy
// ============================================================================
=======
// Helper function to wait for the window to finish loading
function waitForWindowLoad(window) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error('Window load timeout after 30 seconds'));
    }, 30000);

    const cleanup = () => {
      clearTimeout(timeout);
    };

    window.webContents.once('did-finish-load', () => {
      cleanup();
      resolve();
    });

    window.webContents.once('did-fail-load', (event, errorCode, errorDescription) => {
      cleanup();
      reject(new Error(`Page failed to load: ${errorCode} ${errorDescription}`));
    });

    window.webContents.once('destroyed', () => {
      cleanup();
      reject(new Error('webContents was destroyed during load'));
    });

    window.once('closed', () => {
      cleanup();
      reject(new Error('Window was closed during load'));
    });
  });
}

// Set Content Security Policy via headers for dev/prod
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
function applyContentSecurityPolicy() {
  const isDev = process.env.NODE_ENV === 'development';

  // NOTE: 'unsafe-eval' is required for Vue.js runtime template compilation.
  // TODO: Migrate to Vue SFC with build-time compilation to remove this requirement.
  const cspProd = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-eval' https://unpkg.com",
<<<<<<< HEAD
    "style-src 'self'",
=======
    "style-src 'self' 'unsafe-inline'",
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
    "img-src 'self' data:",
    "connect-src 'self'",
    "font-src 'self' data:",
    "object-src 'none'",
    "base-uri 'none'",
    "frame-ancestors 'none'"
  ].join('; ');

  const cspDev = [
    "default-src 'self' data:",
    "script-src 'self' 'unsafe-eval' https://unpkg.com",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "connect-src *",
    "font-src 'self' data:",
    "object-src 'none'",
    "base-uri 'none'",
    "frame-ancestors 'none'"
  ].join('; ');

  const policy = isDev ? cspDev : cspProd;
  session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
    const headers = details.responseHeaders || {};
    headers['Content-Security-Policy'] = [policy];
    callback({ responseHeaders: headers });
  });
}

<<<<<<< HEAD
// ============================================================================
// Real-time Updates
// ============================================================================
=======
// Helper to send updates to renderer safely
function sendRealTimeUpdate(eventType, data) {
  try {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('real-time-update', { eventType, data });
    }
  } catch (err) {
    console.error('Error sending real-time update from main:', err);
  }
}

// Bootstrap check: version + models
async function runBootstrapChecks() {
  try {
    const pkg = require('../../package.json');
    const currentVersion = pkg.version;
    const info = await fetchBootstrapInfo(currentVersion);
    sendRealTimeUpdate('bootstrap-info', info);

    if (info && info.latestVersion && isUpdateAvailable(currentVersion, info.latestVersion)) {
      sendRealTimeUpdate('update-available', { currentVersion, latestVersion: info.latestVersion, downloadUrl: info.downloadUrl });
      // Prefer electron-updater if available and enabled
      const cfg = loadConfig();
      const wantsAuto = cfg.settings && cfg.settings.autoUpdateEnabled;
      if (autoUpdaterRef && wantsAuto) {
        try { await autoUpdaterRef.checkForUpdatesAndNotify(); } catch (e) { console.warn('autoUpdater check failed:', e.message); }
      } else {
        const choice = await dialog.showMessageBox(mainWindow, {
          type: 'info',
          buttons: ['Download', 'Later'],
          defaultId: 0,
          title: 'Update Available',
          message: `A new version (${info.latestVersion}) is available. You are on ${currentVersion}.`,
          detail: 'Would you like to download the latest version?'
        });
        if (choice.response === 0 && info.downloadUrl) {
          shell.openExternal(info.downloadUrl);
        }
      }
    }

    // Ensure models exist locally; initiate background download if missing
    if (info && info.models) {
      await ensureModels(info.models, (event, data) => sendRealTimeUpdate(event, data), info.modelChecksums || {});
    }
  } catch (error) {
    console.error('Bootstrap checks failed:', error);
    sendRealTimeUpdate('bootstrap-error', { error: error.message });
  }
}

// Handle IPC messages
ipcMain.handle('ping', () => 'pong');

// Handle folder selection
ipcMain.handle('select-folder', async () => {
  const result = await dialog.showOpenDialog({
    properties: ['openDirectory']
  });
  
  if (!result.canceled && result.filePaths.length > 0) {
    const folderPath = result.filePaths[0];
    // Add folder to config
    const success = addFolderToConfig(folderPath);
    if (success && orchestrator) {
      try {
        await orchestrator.startWatchingFolder(folderPath);
      } catch (err) {
        console.error('Failed to start watching folder:', err);
        return { success: false, folderPath: null, error: err.message };
      }
    }
    return {
      success,
      folderPath
    };
  }
  
  return {
    success: false,
    folderPath: null
  };
});

ipcMain.handle('remove-folder', async (_event, folderPath) => {
  if (!folderPath) {
    return { success: false, error: 'No folder specified' };
  }
  const success = removeFolderFromConfig(folderPath);
  if (success && orchestrator) {
    try {
      await orchestrator.removeFolder(folderPath);
    } catch (err) {
      console.error('Failed to stop watching folder:', err);
      return { success: false, error: err.message };
    }
  }
  return { success };
});

// Handle loading config
ipcMain.handle('load-config', () => {
  return loadConfig();
});

// Handle getting processing status
ipcMain.handle('get-processing-status', async () => {
  try {
    if (!orchestrator) {
      throw new Error('Orchestrator not initialized');
    }
    const pendingFiles = await orchestrator.getPendingItems();
    return {
      success: true,
      pendingFiles
    };
  } catch (error) {
    console.error('Error getting processing status:', error);
    return {
      success: false,
      error: error.message
    };
  }
});

// Handle processing text with LLM
ipcMain.handle('process-text-with-llm', async (event, text) => {
  try {
    const qualityScore = await processTextWithLLM(text, llamaInstance);
    return {
      success: true,
      qualityScore
    };
  } catch (error) {
    console.error('Error processing text with LLM:', error);
    return {
      success: false,
      error: error.message
    };
  }
});

// Handle getting LLM status
ipcMain.handle('get-llm-status', () => {
  return {
    success: true,
    state: llmStatus,
    isInitialized: llamaInstance !== null
  };
});

ipcMain.handle('get-vlm-status', () => {
  return {
    success: true,
    state: vlmStatus
  };
});

// Expose app version and build info to renderer
ipcMain.handle('get-app-version', () => {
  try {
    const pkg = require('../../package.json');
    const buildInfo = appConfig.getBuildInfo();
    console.log(`[IPC] get-app-version: ${pkg.version} (${buildInfo.type}, ${buildInfo.id || 'no build id'})`);
    return {
      success: true,
      version: pkg.version,
      buildType: buildInfo.type,
      buildId: buildInfo.id,
      buildTimestamp: buildInfo.timestamp,
      apiBaseUrl: appConfig.getApiBaseUrl(),
      apiMode: appConfig.getApiMode()
    };
  } catch (error) {
    console.error(`[IPC] get-app-version error:`, error.message);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('set-api-mode', (_event, mode) => {
  try {
    const result = appConfig.setApiMode(mode);
    if (!result.success) {
      return { success: false, error: result.error };
    }

    const cfg = loadConfig();
    cfg.api = cfg.api || {};
    cfg.api.mode = result.apiMode;
    cfg.api.baseUrl = result.apiBaseUrl;
    saveConfig(cfg);

    const apiClient = getApiClient();
    apiClient.updateBaseURL(result.apiBaseUrl);

    return {
      success: true,
      apiMode: result.apiMode,
      apiBaseUrl: result.apiBaseUrl
    };
  } catch (error) {
    console.error(`[IPC] set-api-mode error:`, error.message);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('trigger-update-check', async () => {
  console.log(`[IPC] trigger-update-check: Manual update check triggered by user`);
  try {
    await runBootstrapChecks();
    console.log(`[IPC] trigger-update-check: Completed successfully`);
    return { success: true };
  } catch (error) {
    console.error(`[IPC] trigger-update-check error:`, error.message);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('install-update-now', async () => {
  console.log(`[IPC] install-update-now: User requested immediate update installation`);
  try {
    if (autoUpdaterRef) {
      console.log(`[IPC] install-update-now: Calling quitAndInstall()`);
      autoUpdaterRef.quitAndInstall();
      return { success: true };
    }
    console.warn(`[IPC] install-update-now: Auto updater not available`);
    return { success: false, error: 'Auto updater not available' };
  } catch (e) {
    console.error(`[IPC] install-update-now error:`, e.message);
    return { success: false, error: e.message };
  }
});

// Processing settings controls
ipcMain.handle('get-processing-settings', () => {
  try {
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

ipcMain.handle('set-processing-settings', (event, settings) => {
  try {
    if (!orchestrator) return { success: false, error: 'Not ready' };
    orchestrator.updateSettings(settings);
    const cfg = loadConfig();
    cfg.settings = cfg.settings || {};
    if (typeof settings.maxConcurrent === 'number') cfg.settings.maxConcurrent = Math.floor(settings.maxConcurrent);
    if (typeof settings.respectIdle === 'boolean') cfg.settings.respectIdle = settings.respectIdle;
    if (typeof settings.autoUpdateEnabled === 'boolean') cfg.settings.autoUpdateEnabled = settings.autoUpdateEnabled;
    saveConfig(cfg);
    if (settings.autoUpdateEnabled && autoUpdaterRef) {
      autoUpdaterRef.checkForUpdatesAndNotify().catch(() => {});
    }
    return { success: true };
  } catch (e) {
    return { success: false, error: e.message };
  }
});

ipcMain.handle('pause-processing', async () => {
  try {
    if (!orchestrator) return { success: false, error: 'Not ready' };
    await orchestrator.pauseProcessing();
    const cfg = loadConfig();
    cfg.settings = cfg.settings || {};
    cfg.settings.processingPaused = true;
    saveConfig(cfg);
    return { success: true };
  } catch (e) { return { success: false, error: e.message }; }
});

ipcMain.handle('resume-processing', async () => {
  try {
    if (!orchestrator) return { success: false, error: 'Not ready' };
    await orchestrator.resumeProcessing();
    const cfg = loadConfig();
    cfg.settings = cfg.settings || {};
    cfg.settings.processingPaused = false;
    saveConfig(cfg);
    return { success: true };
  } catch (e) { return { success: false, error: e.message }; }
});

ipcMain.handle('get-model-status', async () => {
  console.log(`[IPC] get-model-status: Checking model availability`);
  try {
    const info = await fetchBootstrapInfo(require('../../package.json').version);
    const status = {};
    for (const [type, url] of Object.entries(info.models || {})) {
      const present = modelExists(type, url);
      status[type] = { present, url };
      console.log(`[IPC] get-model-status: ${type} -> ${present ? 'available' : 'missing'}`);
    }
    console.log(`[IPC] get-model-status: Complete - ${JSON.stringify(status)}`);
    return { success: true, status };
  } catch (e) {
    console.error(`[IPC] get-model-status error:`, e.message);
    return { success: false, error: e.message };
  }
});

// Handle getting folder contents
ipcMain.handle('get-folder-contents', async (event, folderPath) => {
  try {
    const fs = require('fs');
    const path = require('path');
    
    // Read directory contents
    const items = fs.readdirSync(folderPath);
    
    // Process each item
    const contents = items.map(item => {
      const itemPath = path.join(folderPath, item);
      const stats = fs.statSync(itemPath);
      
      return {
        name: item,
        path: itemPath,
        type: stats.isDirectory() ? 'folder' : 'file',
        size: stats.size
      };
    });
    
    return {
      success: true,
      contents
    };
  } catch (error) {
    console.error('Error getting folder contents:', error);
    return {
      success: false,
      error: error.message
    };
  }
});

// Handle getting file/folder annotation
ipcMain.handle('get-annotation', async (event, filePath) => {
  try {
    if (!orchestrator) throw new Error('Not ready');
    const annotation = await orchestrator.getAnnotation(filePath);
    return {
      success: true,
      annotation: annotation || ''
    };
  } catch (error) {
    console.error('Error getting annotation:', error);
    return {
      success: false,
      error: error.message
    };
  }
});

// Handle setting file/folder annotation
ipcMain.handle('set-annotation', async (event, filePath, annotation) => {
  try {
    if (!orchestrator) throw new Error('Not ready');
    await orchestrator.setAnnotation(filePath, annotation);
    return {
      success: true
    };
  } catch (error) {
    console.error('Error setting annotation:', error);
    return {
      success: false,
      error: error.message
    };
  }
});

// Handle getting file metadata
ipcMain.handle('get-file-metadata', async (event, filePath) => {
  try {
    if (!orchestrator) throw new Error('Not ready');
    const metadata = await orchestrator.getFileMetadata(filePath);
    return {
      success: true,
      metadata
    };
  } catch (error) {
    console.error('Error getting file metadata:', error);
    return {
      success: false,
      error: error.message
    };
  }
});

// Handle subscribing to processing updates
ipcMain.handle('subscribe-to-processing-updates', async (event) => {
  try {
    if (!orchestrator) throw new Error('Not ready');
    if (!orchestrator.getSettings().paused) {
      await orchestrator.startBackgroundProcessing();
    }
    const sendSnapshot = (eventType, data) => {
      if (event && event.sender && !event.sender.isDestroyed()) {
        event.sender.send('real-time-update', {
          eventType,
          data,
          timestamp: Date.now()
        });
      }
    };
    const apiClient = getApiClient();
    sendSnapshot('api-status', { online: apiClient.isOnline });
    sendSnapshot('llm-status', { state: llmStatus });
    sendSnapshot('vlm-status', { state: vlmStatus });
    return {
      success: true
    };
  } catch (error) {
    console.error('Error subscribing to processing updates:', error);
    return {
      success: false,
      error: error.message
    };
  }
});

// Device Identification IPC Handlers
ipcMain.handle('device:get-info', async () => {
  const { getDeviceIdentifier } = require('./modules/device/DeviceIdentifier');
  const deviceIdentifier = getDeviceIdentifier();
  return await deviceIdentifier.getDevicePayload();
});

ipcMain.handle('device:get-hardware-id', async () => {
  const { getDeviceIdentifier } = require('./modules/device/DeviceIdentifier');
  const deviceIdentifier = getDeviceIdentifier();
  return await deviceIdentifier.getHardwareId();
});

ipcMain.handle('device:get-installation-id', async () => {
  const { getDeviceIdentifier } = require('./modules/device/DeviceIdentifier');
  const deviceIdentifier = getDeviceIdentifier();
  return deviceIdentifier.getInstallationId();
});

// Authentication IPC Handlers
ipcMain.handle('auth:request-magic-link', async (event, email, fullName) => {
  const { getAuthService } = require('./modules/auth/AuthService');
  const authService = getAuthService();
  return await authService.requestMagicLink(email, fullName);
});

ipcMain.handle('auth:start-polling', async (event, sessionToken) => {
  const { getAuthService } = require('./modules/auth/AuthService');
  const authService = getAuthService();

  // Setup event forwarding to renderer
  const forwardEvent = (eventName) => {
    authService.once(eventName, (data) => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send(eventName, data);
      }
    });
  };

  forwardEvent('auth-polling-status');
  forwardEvent('auth-polling-complete');
  forwardEvent('auth-polling-timeout');
  forwardEvent('auth-polling-error');

  return authService.startAuthPolling(sessionToken);
});

ipcMain.handle('auth:stop-polling', async () => {
  const { getAuthService } = require('./modules/auth/AuthService');
  const authService = getAuthService();
  authService.stopAuthPolling();
  return { success: true };
});

ipcMain.handle('auth:get-polling-status', async () => {
  const { getAuthService } = require('./modules/auth/AuthService');
  const authService = getAuthService();
  return authService.getPollingStatus();
});

// Legacy verify token (deprecated - kept for backwards compatibility)
ipcMain.handle('auth:verify-token', async (event, token) => {
  const { getAuthService } = require('./modules/auth/AuthService');
  const authService = getAuthService();
  return await authService.verifyMagicLink(token);
});

ipcMain.handle('auth:logout', async () => {
  const { getAuthService } = require('./modules/auth/AuthService');
  const authService = getAuthService();
  return await authService.logout();
});

ipcMain.handle('auth:get-status', async () => {
  const { getAuthService } = require('./modules/auth/AuthService');
  const authService = getAuthService();
  return await authService.getAuthStatus();
});

ipcMain.handle('auth:refresh-user', async () => {
  const { getAuthService } = require('./modules/auth/AuthService');
  const authService = getAuthService();
  return await authService.refreshUserData();
});

// Telemetry IPC Handlers - Anonymous (no auth required)
ipcMain.handle('telemetry:get-device-summary', async () => {
  const { getTelemetryService } = require('./modules/telemetry/TelemetryService');
  const telemetryService = getTelemetryService();
  return await telemetryService.getDeviceSummary();
});

ipcMain.handle('telemetry:get-top-files', async (event, options) => {
  const { getTelemetryService } = require('./modules/telemetry/TelemetryService');
  const telemetryService = getTelemetryService();
  return await telemetryService.getTopFiles(options);
});

ipcMain.handle('telemetry:get-claim-status', async () => {
  const { getTelemetryService } = require('./modules/telemetry/TelemetryService');
  const telemetryService = getTelemetryService();
  return await telemetryService.getClaimStatus();
});

ipcMain.handle('telemetry:flush-batch', async () => {
  const { getTelemetryService } = require('./modules/telemetry/TelemetryService');
  const telemetryService = getTelemetryService();
  return await telemetryService.forceFlush();
});

ipcMain.handle('telemetry:get-batch-status', async () => {
  const { getTelemetryService } = require('./modules/telemetry/TelemetryService');
  const telemetryService = getTelemetryService();
  return telemetryService.getBatchStatus();
});

ipcMain.handle('telemetry:get-stats', async () => {
  const { getTelemetryService } = require('./modules/telemetry/TelemetryService');
  const telemetryService = getTelemetryService();
  return telemetryService.getStats();
});

// Telemetry IPC Handlers - Authenticated
ipcMain.handle('telemetry:get-insights', async () => {
  const { getTelemetryService } = require('./modules/telemetry/TelemetryService');
  const telemetryService = getTelemetryService();
  return await telemetryService.getUserInsights();
});

ipcMain.handle('telemetry:claim-device', async () => {
  const { getTelemetryService } = require('./modules/telemetry/TelemetryService');
  const telemetryService = getTelemetryService();
  return await telemetryService.claimDevice();
});

ipcMain.handle('telemetry:get-devices', async () => {
  const { getTelemetryService } = require('./modules/telemetry/TelemetryService');
  const telemetryService = getTelemetryService();
  return await telemetryService.getClaimedDevices();
});

ipcMain.handle('telemetry:get-files', async (event, options) => {
  const { getTelemetryService } = require('./modules/telemetry/TelemetryService');
  const telemetryService = getTelemetryService();
  return await telemetryService.getUserFiles(options);
});

// Wallet IPC Handlers
ipcMain.handle('wallet:get-balance', async (event, forceRefresh) => {
  const { getWalletService } = require('./modules/wallet/WalletService');
  const walletService = getWalletService();
  return await walletService.getBalance(forceRefresh);
});

ipcMain.handle('wallet:get-transactions', async (event, options) => {
  const { getWalletService } = require('./modules/wallet/WalletService');
  const walletService = getWalletService();
  return await walletService.getTransactionHistory(options);
});

ipcMain.handle('wallet:get-summary', async () => {
  const { getWalletService } = require('./modules/wallet/WalletService');
  const walletService = getWalletService();
  return await walletService.getWalletSummary();
});

// Marketplace IPC Handlers
ipcMain.handle('marketplace:browse', async (event, options) => {
  const { getMarketplaceService } = require('./modules/marketplace/MarketplaceService');
  const marketplaceService = getMarketplaceService();
  return await marketplaceService.browse(options);
});

ipcMain.handle('marketplace:get-listing', async (event, listingId) => {
  const { getMarketplaceService } = require('./modules/marketplace/MarketplaceService');
  const marketplaceService = getMarketplaceService();
  return await marketplaceService.getListing(listingId);
});

ipcMain.handle('marketplace:purchase', async (event, listingId) => {
  const { getMarketplaceService } = require('./modules/marketplace/MarketplaceService');
  const marketplaceService = getMarketplaceService();
  const result = await marketplaceService.purchase(listingId);

  // Clear wallet cache after purchase
  if (result.success) {
    const { getWalletService } = require('./modules/wallet/WalletService');
    const walletService = getWalletService();
    walletService.clearCache();
  }

  return result;
});

ipcMain.handle('marketplace:search', async (event, query, options) => {
  const { getMarketplaceService } = require('./modules/marketplace/MarketplaceService');
  const marketplaceService = getMarketplaceService();
  return await marketplaceService.search(query, options);
});

ipcMain.handle('marketplace:get-purchases', async (event, options) => {
  const { getMarketplaceService } = require('./modules/marketplace/MarketplaceService');
  const marketplaceService = getMarketplaceService();
  return await marketplaceService.getMyPurchases(options);
});

// License IPC Handlers
ipcMain.handle('license:register-globally', async (event, licenseData, options) => {
  try {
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
    if (!orchestrator || !orchestrator.licensingSystem) {
      return { success: false, error: 'Licensing system not initialized' };
    }
    return await orchestrator.licensingSystem.syncLicenses();
  } catch (error) {
    console.error('Error syncing licenses:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('license:verify-online', async (event, licenseId, fileHash) => {
  try {
    if (!orchestrator || !orchestrator.licensingSystem) {
      return { success: false, error: 'Licensing system not initialized' };
    }
    return await orchestrator.licensingSystem.verifyLicenseOnline(licenseId, fileHash);
  } catch (error) {
    console.error('Error verifying license online:', error);
    return { success: false, error: error.message };
  }
});

// Billing IPC Handlers
ipcMain.handle('billing:get-subscription', async () => {
  const { getBillingService } = require('./modules/billing/BillingService');
  const billingService = getBillingService();
  return await billingService.getSubscription();
});

ipcMain.handle('billing:upgrade-pro-monthly', async () => {
  const { getBillingService } = require('./modules/billing/BillingService');
  const billingService = getBillingService();
  return await billingService.upgradeToProMonthly();
});

ipcMain.handle('billing:upgrade-pro-yearly', async () => {
  const { getBillingService } = require('./modules/billing/BillingService');
  const billingService = getBillingService();
  return await billingService.upgradeToProYearly();
});

ipcMain.handle('billing:open-portal', async () => {
  const { getBillingService } = require('./modules/billing/BillingService');
  const billingService = getBillingService();
  return await billingService.openCustomerPortal();
});

// WebRTC File Transfer handlers
ipcMain.handle('select-file-to-share', async () => {
  try {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'Select file to share',
      properties: ['openFile'],
      filters: [
        { name: 'All Files', extensions: ['*'] },
        { name: 'Documents', extensions: ['pdf', 'doc', 'docx', 'txt', 'md'] },
        { name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'gif', 'bmp'] },
        { name: 'Videos', extensions: ['mp4', 'avi', 'mov', 'wmv'] },
        { name: 'Archives', extensions: ['zip', 'rar', '7z', 'tar', 'gz'] }
      ]
    });

    if (result.canceled || !result.filePaths.length) {
      return { success: false, error: 'No file selected' };
    }

    const filePath = result.filePaths[0];
    const stats = require('fs').statSync(filePath);

    return {
      success: true,
      file: {
        path: filePath,
        name: require('path').basename(filePath),
        size: stats.size
      }
    };
  } catch (error) {
    console.error('Error selecting file:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('share-file', async (event, filePath) => {
  try {
    if (!webrtcFileTransfer) {
      webrtcFileTransfer = new WebRTCFileTransfer();
      setupWebRTCEventHandlers();
    }

    const result = await webrtcFileTransfer.shareFile(filePath);
    return result;
  } catch (error) {
    console.error('Error sharing file:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('request-file', async (event, shareKey) => {
  try {
    if (!webrtcFileTransfer) {
      webrtcFileTransfer = new WebRTCFileTransfer();
      setupWebRTCEventHandlers();
    }

    // Check if file exists for this key
    const fileInfo = webrtcFileTransfer.getFileInfo(shareKey);
    if (!fileInfo.success) {
      return fileInfo;
    }

    // Create peer connection for receiving
    const connectionResult = await webrtcFileTransfer.createPeerConnection(shareKey, false);
    if (!connectionResult.success) {
      return connectionResult;
    }

    // Request the file
    const requestResult = await webrtcFileTransfer.requestFile(shareKey, connectionResult.connectionId);
    return requestResult;
  } catch (error) {
    console.error('Error requesting file:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('get-active-shares', async () => {
  try {
    if (!webrtcFileTransfer) {
      return { success: true, shares: [] };
    }

    const shares = webrtcFileTransfer.getActiveShares();
    return { success: true, shares };
  } catch (error) {
    console.error('Error getting active shares:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('stop-sharing', async (event, hash) => {
  try {
    if (!webrtcFileTransfer) {
      return { success: false, error: 'WebRTC not initialized' };
    }

    // Remove the file share
    webrtcFileTransfer.fileShares.delete(hash);
    return { success: true };
  } catch (error) {
    console.error('Error stopping share:', error);
    return { success: false, error: error.message };
  }
});

// Setup WebRTC event handlers
function setupWebRTCEventHandlers() {
  if (!webrtcFileTransfer) return;

  webrtcFileTransfer.on('file-shared', (fileInfo) => {
    console.log('File shared:', fileInfo);
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('webrtc-file-shared', fileInfo);
    }
  });

  webrtcFileTransfer.on('file-received', async (data) => {
    console.log('File received:', data.fileName);

    try {
      // Save received file to downloads folder
      const { app } = require('electron');
      const downloadsPath = app.getPath('downloads');
      const filePath = require('path').join(downloadsPath, data.fileName);

      require('fs').writeFileSync(filePath, data.fileBuffer);

      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('webrtc-file-received', {
          fileName: data.fileName,
          filePath: filePath,
          fileSize: data.fileSize
        });
      }

      // Show notification
      if (systemTrayManager) {
        systemTrayManager.showNotification(
          'File Received',
          `${data.fileName} has been downloaded to your Downloads folder`
        );
      }
    } catch (error) {
      console.error('Error saving received file:', error);
    }
  });

  webrtcFileTransfer.on('transfer-progress', (data) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('webrtc-transfer-progress', data);
    }
  });

  webrtcFileTransfer.on('transfer-complete', (data) => {
    console.log('Transfer complete:', data);
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('webrtc-transfer-complete', data);
    }
  });

  webrtcFileTransfer.on('transfer-error', (data) => {
    console.error('Transfer error:', data);
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('webrtc-transfer-error', data);
    }
  });

  webrtcFileTransfer.on('connection-state-change', (data) => {
    console.log('Connection state change:', data);
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('webrtc-connection-state-change', data);
    }
  });
}

// System tray integration handlers
ipcMain.on('toggle-processing-from-tray', async () => {
  try {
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

ipcMain.handle('update-tray-status', async (event, data) => {
  try {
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

// Real-time update handler with tray integration
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
function sendRealTimeUpdate(eventType, data) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('real-time-update', {
      eventType,
      data,
      timestamp: Date.now()
    });
  }

  // Update system tray based on events
  if (systemTrayManager) {
    switch (eventType) {
      case 'file-processed':
        systemTrayManager.updateProcessingStatus(true, false, data.totalProcessed || 0);
        break;
      case 'processing-paused':
        systemTrayManager.updateProcessingStatus(false, true, data.filesProcessed || 0);
        break;
      case 'processing-resumed':
        systemTrayManager.updateProcessingStatus(true, false, data.filesProcessed || 0);
        break;
      case 'processing-error':
        if (systemTrayManager.showNotification) {
          systemTrayManager.showNotification('Processing Error', data.error || 'An error occurred');
        }
        break;
    }
  }
}

<<<<<<< HEAD
// ============================================================================
// Bootstrap & Updates
// ============================================================================
async function runBootstrapChecks() {
=======
// Register deep link protocol (configurable, default: ipto://)
const deepLinkProtocol = appConfig.get('deepLink.protocol') || 'ipto';
if (process.defaultApp) {
  if (process.argv.length >= 2) {
    app.setAsDefaultProtocolClient(deepLinkProtocol, process.execPath, [path.resolve(process.argv[1])]);
  }
} else {
  app.setAsDefaultProtocolClient(deepLinkProtocol);
}

// Handle deep links (macOS/Linux)
app.on('open-url', (event, url) => {
  event.preventDefault();
  handleDeepLink(url);
});

// Handle deep links (Windows) - Single instance lock
// Note: If this fails to get the lock, the app will quit and not create any windows
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  console.log('Another instance is running, quitting immediately');
  app.quit();
  // Note: app.quit() is async, but we won't create windows because app.on('ready')
  // checks gotTheLock before proceeding
} else {
  // Only register second-instance handler if we got the lock
  app.on('second-instance', (event, commandLine, workingDirectory) => {
    // Someone tried to run a second instance, focus our window
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }

    // Handle deep link from command line (Windows)
    const url = commandLine.find((arg) => arg.startsWith('ipto://'));
    if (url) {
      handleDeepLink(url);
    }
  });
}

// Deep link handler
function handleDeepLink(url) {
  console.log('Deep link received:', url);

>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
  try {
    const pkg = require('../../package.json');
    const currentVersion = pkg.version;
    const info = await fetchBootstrapInfo(currentVersion);

    sendRealTimeUpdate('bootstrap-info', info);

    // Check for updates
    if (info && info.latestVersion && isUpdateAvailable(currentVersion, info.latestVersion)) {
      sendRealTimeUpdate('update-available', {
        currentVersion,
        latestVersion: info.latestVersion,
        downloadUrl: info.downloadUrl
      });

      const cfg = loadConfig();
      const wantsAuto = cfg.settings && cfg.settings.autoUpdateEnabled;

      if (autoUpdaterRef && wantsAuto) {
        try {
          await autoUpdaterRef.checkForUpdatesAndNotify();
        } catch (e) {
          console.warn('autoUpdater check failed:', e.message);
        }
      } else {
        const choice = await dialog.showMessageBox(mainWindow, {
          type: 'info',
          buttons: ['Download', 'Later'],
          defaultId: 0,
          title: 'Update Available',
          message: `A new version (${info.latestVersion}) is available. You are on ${currentVersion}.`,
          detail: 'Would you like to download the latest version?'
        });

        if (choice.response === 0 && info.downloadUrl) {
          shell.openExternal(info.downloadUrl);
        }
      }
    }

    // Ensure models exist
    if (info && info.models) {
      await ensureModels(
        info.models,
        (event, data) => sendRealTimeUpdate(event, data),
        info.modelChecksums || {}
      );
    }
  } catch (error) {
    console.error('Bootstrap checks failed:', error);
    sendRealTimeUpdate('bootstrap-error', { error: error.message });
  }
}

<<<<<<< HEAD
// ============================================================================
// Auto Updater Setup
// ============================================================================
async function setupAutoUpdater(initialConfig) {
=======
// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.on('ready', async () => {
  // If we didn't get the single instance lock, don't create windows
  // (app.quit() was already called, we're just waiting for it to take effect)
  if (!gotTheLock) {
    console.log('Skipping window creation - another instance is running');
    return;
  }

  // Apply Content Security Policy
  applyContentSecurityPolicy();
  mainWindow = createWindow();

  // Wait for the page to load BEFORE doing any heavy initialization
  try {
    await waitForWindowLoad(mainWindow);
  } catch (err) {
    console.error('Failed to load page:', err.message);
    // Continue anyway - some initialization can proceed even if page fails
  }

  try {
    systemTrayManager = new SystemTrayManager(mainWindow);
    const trayCreated = systemTrayManager.createTray();

    if (os.platform() === 'linux' && !trayCreated) {
      console.log('System tray not available on Linux - using desktop notifications and shortcuts');
      console.log('Use Ctrl+Alt+D to show/hide the application window');

      // Show welcome notification on Linux without tray
      setTimeout(() => {
        systemTrayManager.showDesktopNotification(
          'IPTO.AI Started',
          'Application is running in background. Use Ctrl+Alt+D to show/hide window.'
        );
      }, 2000);
    }
  } catch (error) {
    console.error('Failed to create system tray:', error);
    console.log('Continuing without system tray support');
  }

  const initialConfig = loadConfig();

>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
  try {
    const { autoUpdater } = require('electron-updater');
    autoUpdaterRef = autoUpdater;
    autoUpdater.autoDownload = true;

    autoUpdater.on('update-available', (info) => {
      sendRealTimeUpdate('updater-update-available', info);
    });

    autoUpdater.on('update-downloaded', async (info) => {
      sendRealTimeUpdate('updater-update-downloaded', info);

      const cfg = loadConfig();
      if (cfg.settings && cfg.settings.autoUpdateEnabled) {
        const res = await dialog.showMessageBox(mainWindow, {
          type: 'info',
          buttons: ['Install and Restart', 'Later'],
          defaultId: 0,
          title: 'Update Ready',
          message: 'A new version has been downloaded.',
          detail: 'Install now?'
        });

        if (res.response === 0) {
          setImmediate(() => autoUpdater.quitAndInstall());
        }
      }
    });

    autoUpdater.on('error', (err) => {
      sendRealTimeUpdate('updater-error', { message: err.message });
    });

    if (initialConfig.settings && initialConfig.settings.autoUpdateEnabled) {
      await autoUpdater.checkForUpdatesAndNotify();
    }
  } catch (e) {
    console.log('electron-updater not available; continuing without auto updates');
  }
}

<<<<<<< HEAD
// ============================================================================
// Orchestrator Setup
// ============================================================================
function setupOrchestratorEvents() {
=======
  orchestrator = new MainOrchestrator({ powerMonitor });
  orchestrator.setModelStatus('llm', llmStatus);
  orchestrator.setModelStatus('vlm', vlmStatus);

  const apiClient = getApiClient();
  apiClient.on('connection-lost', () => {
    sendRealTimeUpdate('api-status', { online: false });
  });
  apiClient.on('connection-restored', () => {
    sendRealTimeUpdate('api-status', { online: true });
  });
  try {
    apiClient.isOnline = await apiClient.checkConnection();
    sendRealTimeUpdate('api-status', { online: apiClient.isOnline });
  } catch (err) {
    sendRealTimeUpdate('api-status', { online: apiClient.isOnline });
  }

  // Initialize StatsService for telemetry
  try {
    const { getStatsService } = require('./modules/stats/StatsService');
    const statsService = getStatsService();
    statsService.trackAppEvent('app_start', {
      version: require('../../package.json').version,
      platform: process.platform
    });
  } catch (err) {
    console.error('Failed to initialize StatsService:', err);
  }

  if (initialConfig.settings) {
    if (typeof initialConfig.settings.respectIdle === 'boolean') {
      orchestrator.settings.respectIdle = initialConfig.settings.respectIdle;
    }
    if (typeof initialConfig.settings.maxConcurrent === 'number' && initialConfig.settings.maxConcurrent > 0) {
      orchestrator.settings.maxConcurrent = Math.floor(initialConfig.settings.maxConcurrent);
    }
    if (initialConfig.settings.processingPaused) {
      orchestrator.settings.paused = true;
    }
  }

>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
  const forwardedEvents = [
    'system-metrics',
    'file-queued',
    'file-added',
    'file-modified',
    'file-removed',
    'file-processing',
    'file-processed',
    'file-result',
    'processing-error',
    'folder-watching',
    'watcher-error',
    'annotation-updated'
  ];

  forwardedEvents.forEach((eventName) => {
    orchestrator.on(eventName, (data) => sendRealTimeUpdate(eventName, data));
  });
<<<<<<< HEAD
}

// ============================================================================
// Application Lifecycle
// ============================================================================

// Handle Windows installer shortcuts
if (require('electron-squirrel-startup')) {
  app.quit();
}

// Setup deep link protocol
const deepLinkProtocol = appConfig.get('deepLink.protocol') || 'ipto';
setupDeepLinkProtocol(deepLinkProtocol);

// Request single instance lock
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  setupDeepLinkHandlers(getMainWindow, deepLinkProtocol);
}

// App ready
app.on('ready', async () => {
  applyContentSecurityPolicy();
  mainWindow = createWindow();

  // Setup system tray
  try {
    systemTrayManager = new SystemTrayManager(mainWindow);
    const trayCreated = systemTrayManager.createTray();

    if (os.platform() === 'linux' && !trayCreated) {
      console.log('System tray not available on Linux - using desktop notifications and shortcuts');
      setTimeout(() => {
        systemTrayManager.showDesktopNotification(
          'IPTO.AI Started',
          'Application is running in background. Use Ctrl+Alt+D to show/hide window.'
        );
      }, 2000);
    }
  } catch (error) {
    console.error('Failed to create system tray:', error);
  }

  const initialConfig = loadConfig();

  // Setup auto updater
  await setupAutoUpdater(initialConfig);

  // Register IPC handlers
  registerAllHandlers({
    getOrchestrator,
    getLlamaInstance,
    getAutoUpdater,
    getMainWindow,
    getSystemTrayManager,
    runBootstrapChecks
  });

  // Initialize orchestrator
  orchestrator = new MainOrchestrator({ powerMonitor });

  // Initialize stats service
  try {
    const { getStatsService } = require('./modules/stats/StatsService');
    const statsService = getStatsService();
    statsService.trackAppEvent('app_start', {
      version: require('../../package.json').version,
      platform: process.platform
    });
  } catch (err) {
    console.error('Failed to initialize StatsService:', err);
  }

  // Apply saved settings
  if (initialConfig.settings) {
    if (typeof initialConfig.settings.respectIdle === 'boolean') {
      orchestrator.settings.respectIdle = initialConfig.settings.respectIdle;
    }
    if (typeof initialConfig.settings.maxConcurrent === 'number' && initialConfig.settings.maxConcurrent > 0) {
      orchestrator.settings.maxConcurrent = Math.floor(initialConfig.settings.maxConcurrent);
    }
    if (initialConfig.settings.processingPaused) {
      orchestrator.settings.paused = true;
    }
  }

  // Setup orchestrator event forwarding
  setupOrchestratorEvents();

  // Initialize LLM
  try {
    llamaInstance = await initializeLlama();
  } catch (err) {
    console.error('Failed to initialize LLM:', err);
    sendRealTimeUpdate('llm-error', { message: err.message });
=======
  orchestrator.on('vlm-status', (data) => {
    vlmStatus = data && data.state ? data.state : 'idle';
    if (orchestrator) {
      orchestrator.setModelStatus('vlm', vlmStatus);
    }
    sendRealTimeUpdate('vlm-status', data);
  });

  llmStatus = 'loading';
  if (orchestrator) {
    orchestrator.setModelStatus('llm', llmStatus);
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
  }
  sendRealTimeUpdate('llm-status', { state: 'loading', message: 'Initializing LLM...' });

  // Yield to event loop so renderer can display loading UI before heavy operations
  await new Promise(resolve => setImmediate(resolve));

  initializeLlama()
    .then(async (instance) => {
      llamaInstance = instance;
      if (llamaInstance) {
        if (orchestrator) {
          await orchestrator.setLlamaInstance(llamaInstance);
        }
        llmStatus = 'ready';
        if (orchestrator) {
          orchestrator.setModelStatus('llm', llmStatus);
        }
        sendRealTimeUpdate('llm-status', { state: 'ready' });
      } else {
        llmStatus = 'error';
        if (orchestrator) {
          orchestrator.setModelStatus('llm', llmStatus);
        }
        sendRealTimeUpdate('llm-status', { state: 'error', message: 'LLM unavailable' });
      }
    })
    .catch((err) => {
      console.error('Failed to initialize LLM:', err);
      llmStatus = 'error';
      if (orchestrator) {
        orchestrator.setModelStatus('llm', llmStatus);
      }
      sendRealTimeUpdate('llm-error', { message: err.message });
      sendRealTimeUpdate('llm-status', { state: 'error', message: err.message });
    });

  // Initialize orchestrator with folders
  const foldersToWatch = initialConfig.selectedFolders || [];
  try {
    await orchestrator.initialize({ folders: foldersToWatch, llamaInstance: null });
    if (initialConfig.settings && initialConfig.settings.processingPaused) {
      await orchestrator.pauseProcessing();
    }
  } catch (err) {
    console.error('Failed to initialize orchestrator:', err);
    sendRealTimeUpdate('processing-error', { error: err.message });
  }

  // Run bootstrap checks
  await runBootstrapChecks();
});

// Window all closed
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// App activation
app.on('activate', () => {
  if (mainWindow) {
    mainWindow.show();
  }
});

// Cleanup before quit
app.on('before-quit', async () => {
<<<<<<< HEAD
=======
  console.log('APP: before-quit event triggered');
  // Set flag to allow window to close
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
  isQuitting = true;

  // Track app stop
  try {
    const { getStatsService } = require('./modules/stats/StatsService');
    const statsService = getStatsService();
    statsService.trackAppEvent('app_stop');
    await statsService.submitUsageStats();
    await statsService.submitErrors();
  } catch (err) {
    console.error('Error tracking app stop:', err);
  }

  // Cleanup resources
  if (orchestrator) {
    await orchestrator.dispose();
  }

  if (systemTrayManager) {
    systemTrayManager.destroyTray();
  }

  cleanupWebRTC();
});
