const { app, BrowserWindow, ipcMain, dialog, shell, powerMonitor } = require('electron');
const path = require('path');
const { initializeLlama, processTextWithLLM } = require('./llm');
const { addFolderToConfig, loadConfig } = require('./config');
const { initializeDatabase, getPendingFiles } = require('./database');
const FileProcessingManager = require('./FileProcessingManager');
const SystemTrayManager = require('./modules/system/SystemTrayManager');
const { fetchBootstrapInfo, isUpdateAvailable } = require('./modules/network/BootstrapService');
const { ensureModels } = require('./modules/models/ModelManager');

// Initialize database
const db = initializeDatabase();

// LLM instance
let llamaInstance = null;

// File processing manager
let fileProcessingManager = null;

// System tray manager
let systemTrayManager = null;

// Main window reference
let mainWindow = null;

// Handle creating/removing shortcuts on Windows when installing/uninstalling.
if (require('electron-squirrel-startup')) {
  app.quit();
}

const createWindow = () => {
  // Create the browser window.
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      preload: path.join(__dirname, '../preload/preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  // and load the index.html of the app.
  mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));

  // Open the DevTools.
  mainWindow.webContents.openDevTools();
  
  // Handle window close event
  mainWindow.on('close', (event) => {
    // Minimize to tray instead of closing
    event.preventDefault();
    mainWindow.hide();
  });
  
  return mainWindow;
};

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
      // Prompt user about available update
      sendRealTimeUpdate('update-available', { currentVersion, latestVersion: info.latestVersion, downloadUrl: info.downloadUrl });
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

    // Ensure models exist locally; initiate background download if missing
    if (info && info.models) {
      await ensureModels(info.models, (event, data) => sendRealTimeUpdate(event, data));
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

// Handle loading config
ipcMain.handle('load-config', () => {
  return loadConfig();
});

// Handle getting processing status
ipcMain.handle('get-processing-status', async () => {
  try {
    const pendingFiles = await getPendingFiles(db);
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
    isInitialized: llamaInstance !== null
  };
});

// Expose app version and allow manual update check from renderer
ipcMain.handle('get-app-version', () => {
  try {
    const pkg = require('../../package.json');
    return { success: true, version: pkg.version };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('trigger-update-check', async () => {
  try {
    await runBootstrapChecks();
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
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
    // In a real implementation, this would retrieve the annotation from the database
    // For now, we'll return a placeholder
    return {
      success: true,
      annotation: ''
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
    // In a real implementation, this would save the annotation to the database
    // For now, we'll just log it
    console.log(`Setting annotation for ${filePath}: ${annotation}`);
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
    // In a real implementation, this would retrieve file metadata from the database
    // For now, we'll return placeholder data
    return {
      success: true,
      metadata: {
        path: filePath,
        name: filePath.split('/').pop(),
        size: 1024000, // 1MB
        created: new Date().toISOString(),
        modified: new Date().toISOString(),
        processingStatus: 'completed',
        qualityScore: 0.85,
        fileType: filePath.endsWith('.jpg') || filePath.endsWith('.png') ? 'image' : 'document',
        annotations: 'This is a sample annotation'
      }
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
    // Wait for file processing manager to be initialized
    if (!fileProcessingManager) {
      // Try to initialize it if not already done
      console.log('File processing manager not initialized, attempting to initialize...');
      
      // Initialize LLM if not already done
      if (!llamaInstance) {
        llamaInstance = await initializeLlama();
      }
      
      // Initialize file processing manager
      fileProcessingManager = new FileProcessingManager(db, llamaInstance, mainWindow, powerMonitor);
      
      // Start watching folders
      await fileProcessingManager.initializeWatchers();
    }
    
    if (fileProcessingManager) {
      fileProcessingManager.subscribeToUpdates(event.sender);
      return {
        success: true
      };
    } else {
      return {
        success: false,
        error: 'File processing manager could not be initialized'
      };
    }
  } catch (error) {
    console.error('Error subscribing to processing updates:', error);
    return {
      success: false,
      error: error.message
    };
  }
});

// Handle listening for real-time updates
ipcMain.on('real-time-update', (event, data) => {
  try {
    // Forward real-time updates to all subscribers
    if (fileProcessingManager) {
      fileProcessingManager.sendRealTimeUpdate(data.eventType, data.data);
    }
  } catch (error) {
    console.error('Error handling real-time update:', error);
  }
});

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.on('ready', async () => {
  mainWindow = createWindow();
  
  // Initialize system tray
  systemTrayManager = new SystemTrayManager(mainWindow);
  systemTrayManager.createTray();
  
  // Initialize LLM
  llamaInstance = await initializeLlama();
  
  // Initialize file processing manager
  fileProcessingManager = new FileProcessingManager(db, llamaInstance, mainWindow, powerMonitor);
  
  // Start watching folders
  await fileProcessingManager.initializeWatchers();

  // Start system monitoring
  try { fileProcessingManager.startSystemMonitoring(); } catch {}

  // Run bootstrap checks (version + models)
  await runBootstrapChecks();
});

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  // On OS X it's common to re-create a window in the app when the
  // dock icon is clicked and there are no other windows open.
  if (BrowserWindow.getAllWindows().length === 0) {
    mainWindow = createWindow();
  }
});

// Clean up when the app is quitting
app.on('before-quit', async () => {
  if (fileProcessingManager) {
    await fileProcessingManager.cleanup();
  }
  
  if (systemTrayManager) {
    systemTrayManager.destroyTray();
  }
});

// Handle app activation from system tray
app.on('activate', () => {
  // On OS X it's common to re-create a window in the app when the
  // dock icon is clicked and there are no other windows open.
  if (mainWindow) {
    mainWindow.show();
  }
});

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and import them here.
