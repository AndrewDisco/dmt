/**
 * IPTO-DMT Main Process
 * Electron application entry point - orchestrates all modules
 */
const { app, BrowserWindow, dialog, shell, powerMonitor, session } = require('electron');
const path = require('path');
const os = require('os');

// Core modules
const { initializeLlama } = require('./llm');
const { loadConfig, saveConfig } = require('./config');
const MainOrchestrator = require('./MainOrchestrator');
const SystemTrayManager = require('./modules/system/SystemTrayManager');
const { getAppConfig } = require('./modules/config/AppConfig');
const { fetchBootstrapInfo, isUpdateAvailable } = require('./modules/network/BootstrapService');
const { ensureModels } = require('./modules/models/ModelManager');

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

// ============================================================================
// State Getters (for IPC handlers)
// ============================================================================
const getMainWindow = () => mainWindow;
const getOrchestrator = () => orchestrator;
const getLlamaInstance = () => llamaInstance;
const getAutoUpdater = () => autoUpdaterRef;
const getSystemTrayManager = () => systemTrayManager;

// ============================================================================
// Window Management
// ============================================================================
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      preload: path.join(__dirname, '../preload/preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      webSecurity: true,
    },
  });

  mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));

  if (process.env.NODE_ENV === 'development') {
    mainWindow.webContents.openDevTools();
  }

  // Handle window close - minimize to tray instead of quitting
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

  return mainWindow;
}

// ============================================================================
// Content Security Policy
// ============================================================================
function applyContentSecurityPolicy() {
  const isDev = process.env.NODE_ENV === 'development';

  // NOTE: 'unsafe-eval' is required for Vue.js runtime template compilation.
  // TODO: Migrate to Vue SFC with build-time compilation to remove this requirement.
  const cspProd = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-eval' https://unpkg.com",
    "style-src 'self'",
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

// ============================================================================
// Real-time Updates
// ============================================================================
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

// ============================================================================
// Bootstrap & Updates
// ============================================================================
async function runBootstrapChecks() {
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

// ============================================================================
// Auto Updater Setup
// ============================================================================
async function setupAutoUpdater(initialConfig) {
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

// ============================================================================
// Orchestrator Setup
// ============================================================================
function setupOrchestratorEvents() {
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
  }

  // Initialize orchestrator with folders
  const foldersToWatch = initialConfig.selectedFolders || [];
  try {
    await orchestrator.initialize({ folders: foldersToWatch, llamaInstance });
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
