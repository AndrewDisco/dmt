/**
 * IPC handlers for folder operations
 */
const { ipcMain, dialog } = require('electron');
const fs = require('fs');
const path = require('path');
const { addFolderToConfig, removeFolderFromConfig } = require('../config');

function registerFolderHandlers(getOrchestrator) {
  // Handle folder selection
  ipcMain.handle('select-folder', async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openDirectory']
    });

    if (!result.canceled && result.filePaths.length > 0) {
      const folderPath = result.filePaths[0];
      const success = addFolderToConfig(folderPath);
      const orchestrator = getOrchestrator();

      if (success && orchestrator) {
        try {
          await orchestrator.startWatchingFolder(folderPath);
        } catch (err) {
          console.error('Failed to start watching folder:', err);
          return { success: false, folderPath: null, error: err.message };
        }
      }

      return { success, folderPath };
    }

    return { success: false, folderPath: null };
  });

  // Handle folder removal
  ipcMain.handle('remove-folder', async (_event, folderPath) => {
    if (!folderPath) {
      return { success: false, error: 'No folder specified' };
    }

    const success = removeFolderFromConfig(folderPath);
    const orchestrator = getOrchestrator();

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

  // Handle getting folder contents
  ipcMain.handle('get-folder-contents', async (_event, folderPath) => {
    try {
      const items = fs.readdirSync(folderPath);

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

      return { success: true, contents };
    } catch (error) {
      console.error('Error getting folder contents:', error);
      return { success: false, error: error.message };
    }
  });

  // Handle getting annotation
  ipcMain.handle('get-annotation', async (_event, filePath) => {
    try {
      const orchestrator = getOrchestrator();
      if (!orchestrator) throw new Error('Not ready');

      const annotation = await orchestrator.getAnnotation(filePath);
      return { success: true, annotation: annotation || '' };
    } catch (error) {
      console.error('Error getting annotation:', error);
      return { success: false, error: error.message };
    }
  });

  // Handle setting annotation
  ipcMain.handle('set-annotation', async (_event, filePath, annotation) => {
    try {
      const orchestrator = getOrchestrator();
      if (!orchestrator) throw new Error('Not ready');

      await orchestrator.setAnnotation(filePath, annotation);
      return { success: true };
    } catch (error) {
      console.error('Error setting annotation:', error);
      return { success: false, error: error.message };
    }
  });

  // Handle getting file metadata
  ipcMain.handle('get-file-metadata', async (_event, filePath) => {
    try {
      const orchestrator = getOrchestrator();
      if (!orchestrator) throw new Error('Not ready');

      const metadata = await orchestrator.getFileMetadata(filePath);
      return { success: true, metadata };
    } catch (error) {
      console.error('Error getting file metadata:', error);
      return { success: false, error: error.message };
    }
  });
}

module.exports = { registerFolderHandlers };
