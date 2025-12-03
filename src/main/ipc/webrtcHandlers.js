/**
 * IPC handlers for WebRTC file transfer operations
 */
const { ipcMain, dialog, app } = require('electron');
const fs = require('fs');
const path = require('path');
const WebRTCFileTransfer = require('../modules/webrtc/WebRTCFileTransfer');

let webrtcFileTransfer = null;

function setupWebRTCEventHandlers(getMainWindow, getSystemTrayManager) {
  if (!webrtcFileTransfer) return;

  webrtcFileTransfer.on('file-shared', (fileInfo) => {
    console.log('File shared:', fileInfo);
    const mainWindow = getMainWindow();
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('webrtc-file-shared', fileInfo);
    }
  });

  webrtcFileTransfer.on('file-received', async (data) => {
    console.log('File received:', data.fileName);

    try {
      const downloadsPath = app.getPath('downloads');
      const filePath = path.join(downloadsPath, data.fileName);

      fs.writeFileSync(filePath, data.fileBuffer);

      const mainWindow = getMainWindow();
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('webrtc-file-received', {
          fileName: data.fileName,
          filePath: filePath,
          fileSize: data.fileSize
        });
      }

      const systemTrayManager = getSystemTrayManager();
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
    const mainWindow = getMainWindow();
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('webrtc-transfer-progress', data);
    }
  });

  webrtcFileTransfer.on('transfer-complete', (data) => {
    console.log('Transfer complete:', data);
    const mainWindow = getMainWindow();
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('webrtc-transfer-complete', data);
    }
  });

  webrtcFileTransfer.on('transfer-error', (data) => {
    console.error('Transfer error:', data);
    const mainWindow = getMainWindow();
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('webrtc-transfer-error', data);
    }
  });

  webrtcFileTransfer.on('connection-state-change', (data) => {
    console.log('Connection state change:', data);
    const mainWindow = getMainWindow();
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('webrtc-connection-state-change', data);
    }
  });
}

function registerWebRTCHandlers(getMainWindow, getSystemTrayManager) {
  ipcMain.handle('select-file-to-share', async () => {
    try {
      const mainWindow = getMainWindow();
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
      const stats = fs.statSync(filePath);

      return {
        success: true,
        file: {
          path: filePath,
          name: path.basename(filePath),
          size: stats.size
        }
      };
    } catch (error) {
      console.error('Error selecting file:', error);
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('share-file', async (_event, filePath) => {
    try {
      if (!webrtcFileTransfer) {
        webrtcFileTransfer = new WebRTCFileTransfer();
        setupWebRTCEventHandlers(getMainWindow, getSystemTrayManager);
      }

      const result = await webrtcFileTransfer.shareFile(filePath);
      return result;
    } catch (error) {
      console.error('Error sharing file:', error);
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('request-file', async (_event, shareKey) => {
    try {
      if (!webrtcFileTransfer) {
        webrtcFileTransfer = new WebRTCFileTransfer();
        setupWebRTCEventHandlers(getMainWindow, getSystemTrayManager);
      }

      const fileInfo = webrtcFileTransfer.getFileInfo(shareKey);
      if (!fileInfo.success) {
        return fileInfo;
      }

      const connectionResult = await webrtcFileTransfer.createPeerConnection(shareKey, false);
      if (!connectionResult.success) {
        return connectionResult;
      }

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

  ipcMain.handle('stop-sharing', async (_event, hash) => {
    try {
      if (!webrtcFileTransfer) {
        return { success: false, error: 'WebRTC not initialized' };
      }

      webrtcFileTransfer.fileShares.delete(hash);
      return { success: true };
    } catch (error) {
      console.error('Error stopping share:', error);
      return { success: false, error: error.message };
    }
  });
}

function getWebRTCFileTransfer() {
  return webrtcFileTransfer;
}

function cleanupWebRTC() {
  if (webrtcFileTransfer) {
    webrtcFileTransfer.cleanup();
    webrtcFileTransfer = null;
  }
}

module.exports = {
  registerWebRTCHandlers,
  getWebRTCFileTransfer,
  cleanupWebRTC
};
