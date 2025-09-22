// See the Electron documentation for details on how to use preload scripts:
// https://www.electronjs.org/docs/latest/tutorial/process-model#preload-scripts

const { contextBridge, ipcRenderer } = require('electron');

// As an example, here we expose a "ping" function to the renderer process
contextBridge.exposeInMainWorld('electronAPI', {
  ping: () => ipcRenderer.invoke('ping'),
  selectFolder: () => ipcRenderer.invoke('select-folder'),
  loadConfig: () => ipcRenderer.invoke('load-config'),
  getProcessingStatus: () => ipcRenderer.invoke('get-processing-status'),
  processTextWithLLM: (text) => ipcRenderer.invoke('process-text-with-llm', text),
  getLLMStatus: () => ipcRenderer.invoke('get-llm-status'),
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),
  triggerUpdateCheck: () => ipcRenderer.invoke('trigger-update-check'),
  getFolderContents: (folderPath) => ipcRenderer.invoke('get-folder-contents', folderPath),
  removeFolder: (folderPath) => ipcRenderer.invoke('remove-folder', folderPath),
  getAnnotation: (filePath) => ipcRenderer.invoke('get-annotation', filePath),
  setAnnotation: (filePath, annotation) => ipcRenderer.invoke('set-annotation', filePath, annotation),
  getFileMetadata: (filePath) => ipcRenderer.invoke('get-file-metadata', filePath),
  subscribeToProcessingUpdates: () => ipcRenderer.invoke('subscribe-to-processing-updates'),
  onRealTimeUpdate: (callback) => ipcRenderer.on('real-time-update', callback),
  removeRealTimeUpdateListener: (callback) => ipcRenderer.removeListener('real-time-update', callback)
  // Add more exposed functions here as needed
  , getProcessingSettings: () => ipcRenderer.invoke('get-processing-settings')
  , setProcessingSettings: (settings) => ipcRenderer.invoke('set-processing-settings', settings)
  , pauseProcessing: () => ipcRenderer.invoke('pause-processing')
  , resumeProcessing: () => ipcRenderer.invoke('resume-processing')
  , getModelStatus: () => ipcRenderer.invoke('get-model-status')
  , installUpdateNow: () => ipcRenderer.invoke('install-update-now')
  // WebRTC File Transfer APIs
  , selectFileToShare: () => ipcRenderer.invoke('select-file-to-share')
  , shareFile: (filePath) => ipcRenderer.invoke('share-file', filePath)
  , requestFile: (shareKey) => ipcRenderer.invoke('request-file', shareKey)
  , getActiveShares: () => ipcRenderer.invoke('get-active-shares')
  , stopSharing: (hash) => ipcRenderer.invoke('stop-sharing', hash)
  // WebRTC event listeners
  , onWebRTCFileShared: (callback) => ipcRenderer.on('webrtc-file-shared', callback)
  , onWebRTCFileReceived: (callback) => ipcRenderer.on('webrtc-file-received', callback)
  , onWebRTCTransferProgress: (callback) => ipcRenderer.on('webrtc-transfer-progress', callback)
  , onWebRTCTransferComplete: (callback) => ipcRenderer.on('webrtc-transfer-complete', callback)
  , onWebRTCTransferError: (callback) => ipcRenderer.on('webrtc-transfer-error', callback)
  , onWebRTCConnectionStateChange: (callback) => ipcRenderer.on('webrtc-connection-state-change', callback)
});
