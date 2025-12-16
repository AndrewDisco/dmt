/**
 * IPC Service - Centralized API layer for Electron IPC communication
 * Provides consistent error handling and response formatting
 */

/**
 * Generic IPC invoke wrapper with error handling
 * @param {string} channel - IPC channel name
 * @param  {...any} args - Arguments to pass
 * @returns {Promise<any>} Response data
 */
async function invoke(channel, ...args) {
  try {
    const result = await window.electronAPI[channel](...args);
    return result;
  } catch (error) {
    console.error(`IPC Error [${channel}]:`, error);
    return { success: false, error: error.message || 'Unknown error' };
  }
}

/**
 * Subscribe to an event channel
 * @param {string} channel - Event channel name
 * @param {Function} callback - Callback function
 * @returns {Function} Unsubscribe function
 */
function subscribe(channel, callback) {
  const handler = (event, data) => callback(data);
  window.electronAPI[channel](handler);
  return () => {
    // Note: Electron IPC removeListener needs the exact same function reference
    if (window.electronAPI[`remove${channel.charAt(0).toUpperCase() + channel.slice(1)}Listener`]) {
      window.electronAPI[`remove${channel.charAt(0).toUpperCase() + channel.slice(1)}Listener`](handler);
    }
  };
}

// Configuration APIs
export const config = {
  load: () => invoke('loadConfig'),
};

// Folder APIs
export const folders = {
  select: () => invoke('selectFolder'),
  remove: (path) => invoke('removeFolder', path),
  getContents: (path) => invoke('getFolderContents', path),
};

// File APIs
export const files = {
  getMetadata: (path) => invoke('getFileMetadata', path),
  getAnnotation: (path) => invoke('getAnnotation', path),
  setAnnotation: (path, annotation) => invoke('setAnnotation', path, annotation),
};

// Processing APIs
export const processing = {
  getStatus: () => invoke('getProcessingStatus'),
  getSettings: () => invoke('getProcessingSettings'),
  setSettings: (settings) => invoke('setProcessingSettings', settings),
  pause: () => invoke('pauseProcessing'),
  resume: () => invoke('resumeProcessing'),
  subscribe: () => invoke('subscribeToProcessingUpdates'),
};

// LLM APIs
export const llm = {
  getStatus: () => invoke('getLLMStatus'),
  processText: (text) => invoke('processTextWithLLM', text),
};

// Model APIs
export const models = {
  getStatus: () => invoke('getModelStatus'),
};

// Application APIs
export const app = {
  ping: () => invoke('ping'),
  getVersion: () => invoke('getAppVersion'),
  checkForUpdates: () => invoke('triggerUpdateCheck'),
  installUpdate: () => invoke('installUpdateNow'),
};

// WebRTC File Transfer APIs
export const transfer = {
  selectFile: () => invoke('selectFileToShare'),
  shareFile: (path) => invoke('shareFile', path),
  requestFile: (key) => invoke('requestFile', key),
  getActiveShares: () => invoke('getActiveShares'),
  stopSharing: (hash) => invoke('stopSharing', hash),
};

// Event subscriptions
export const events = {
  onRealTimeUpdate: (callback) => subscribe('onRealTimeUpdate', callback),
  onWebRTCFileShared: (callback) => subscribe('onWebRTCFileShared', callback),
  onWebRTCFileReceived: (callback) => subscribe('onWebRTCFileReceived', callback),
  onWebRTCTransferProgress: (callback) => subscribe('onWebRTCTransferProgress', callback),
  onWebRTCTransferComplete: (callback) => subscribe('onWebRTCTransferComplete', callback),
  onWebRTCTransferError: (callback) => subscribe('onWebRTCTransferError', callback),
  onWebRTCConnectionStateChange: (callback) => subscribe('onWebRTCConnectionStateChange', callback),
};

// Default export with all services
export default {
  config,
  folders,
  files,
  processing,
  llm,
  models,
  app,
  transfer,
  events,
};
