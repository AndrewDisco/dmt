const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const { initializeLlama, processTextWithLLM } = require('./llm');
const { addFolderToConfig, loadConfig } = require('./config');
const { initializeDatabase, getPendingFiles } = require('./database');
const MainOrchestrator = require('./MainOrchestrator');

// Initialize database
const db = initializeDatabase();

// LLM instance
let llamaInstance = null;

// Main orchestrator
let mainOrchestrator = null;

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
  
  return mainWindow;
};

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
ipcMain.handle('subscribe-to-processing-updates', (event) => {
  try {
    // Register the renderer to receive real-time updates
    if (mainOrchestrator) {
      // Pass the webContents object to subscribe to updates
      // mainOrchestrator.subscribeToUpdates(event.sender);
      return {
        success: true
      };
    } else {
      return {
        success: false,
        error: 'Main orchestrator not initialized'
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

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.on('ready', async () => {
  mainWindow = createWindow();
  
  // Initialize main orchestrator
  mainOrchestrator = new MainOrchestrator();
  await mainOrchestrator.initialize();
  
  // Initialize LLM
  llamaInstance = await initializeLlama();
  mainOrchestrator.setLlamaInstance(llamaInstance);
  
  // Start background processing
  await mainOrchestrator.startBackgroundProcessing();
  
  // Load config and start file watching
  const config = loadConfig();
  if (config && config.selectedFolders && config.selectedFolders.length > 0) {
    await mainOrchestrator.startFileWatching(config.selectedFolders);
  }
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
  if (mainOrchestrator) {
    await mainOrchestrator.cleanup();
  }
});

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and import them here.
