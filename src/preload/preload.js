// See the Electron documentation for details on how to use preload scripts:
// https://www.electronjs.org/docs/latest/tutorial/process-model#preload-scripts

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // Core
  ping: () => ipcRenderer.invoke('ping'),
  selectFolder: () => ipcRenderer.invoke('select-folder'),
  loadConfig: () => ipcRenderer.invoke('load-config'),
  getProcessingStatus: () => ipcRenderer.invoke('get-processing-status'),
  processTextWithLLM: (text) => ipcRenderer.invoke('process-text-with-llm', text),
  getLLMStatus: () => ipcRenderer.invoke('get-llm-status'),
  getVLMStatus: () => ipcRenderer.invoke('get-vlm-status'),
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),
  setApiMode: (mode) => ipcRenderer.invoke('set-api-mode', mode),
  triggerUpdateCheck: () => ipcRenderer.invoke('trigger-update-check'),
  getFolderContents: (folderPath) => ipcRenderer.invoke('get-folder-contents', folderPath),
  removeFolder: (folderPath) => ipcRenderer.invoke('remove-folder', folderPath),
  getAnnotation: (filePath) => ipcRenderer.invoke('get-annotation', filePath),
  setAnnotation: (filePath, annotation) => ipcRenderer.invoke('set-annotation', filePath, annotation),
  getFileMetadata: (filePath) => ipcRenderer.invoke('get-file-metadata', filePath),
  subscribeToProcessingUpdates: () => ipcRenderer.invoke('subscribe-to-processing-updates'),
  onRealTimeUpdate: (callback) => ipcRenderer.on('real-time-update', callback),
  removeRealTimeUpdateListener: (callback) => ipcRenderer.removeListener('real-time-update', callback),

  // Processing settings
  getProcessingSettings: () => ipcRenderer.invoke('get-processing-settings'),
  setProcessingSettings: (settings) => ipcRenderer.invoke('set-processing-settings', settings),
  pauseProcessing: () => ipcRenderer.invoke('pause-processing'),
  resumeProcessing: () => ipcRenderer.invoke('resume-processing'),
  getModelStatus: () => ipcRenderer.invoke('get-model-status'),
  installUpdateNow: () => ipcRenderer.invoke('install-update-now'),

  // WebRTC File Transfer APIs
  selectFileToShare: () => ipcRenderer.invoke('select-file-to-share'),
  shareFile: (filePath) => ipcRenderer.invoke('share-file', filePath),
  requestFile: (shareKey) => ipcRenderer.invoke('request-file', shareKey),
  getActiveShares: () => ipcRenderer.invoke('get-active-shares'),
  stopSharing: (hash) => ipcRenderer.invoke('stop-sharing', hash),

  // WebRTC event listeners
  onWebRTCFileShared: (callback) => ipcRenderer.on('webrtc-file-shared', callback),
  onWebRTCFileReceived: (callback) => ipcRenderer.on('webrtc-file-received', callback),
  onWebRTCTransferProgress: (callback) => ipcRenderer.on('webrtc-transfer-progress', callback),
  onWebRTCTransferComplete: (callback) => ipcRenderer.on('webrtc-transfer-complete', callback),
  onWebRTCTransferError: (callback) => ipcRenderer.on('webrtc-transfer-error', callback),
  onWebRTCConnectionStateChange: (callback) => ipcRenderer.on('webrtc-connection-state-change', callback),

  // Device Identification
  getDeviceInfo: () => ipcRenderer.invoke('device:get-info'),
  getHardwareId: () => ipcRenderer.invoke('device:get-hardware-id'),
  getInstallationId: () => ipcRenderer.invoke('device:get-installation-id'),

  // Authentication
  requestMagicLink: (email, fullName) => ipcRenderer.invoke('auth:request-magic-link', email, fullName),
  startAuthPolling: (sessionToken) => ipcRenderer.invoke('auth:start-polling', sessionToken),
  stopAuthPolling: () => ipcRenderer.invoke('auth:stop-polling'),
  getAuthPollingStatus: () => ipcRenderer.invoke('auth:get-polling-status'),
  verifyAuthToken: (token) => ipcRenderer.invoke('auth:verify-token', token),
  logout: () => ipcRenderer.invoke('auth:logout'),
  getAuthStatus: () => ipcRenderer.invoke('auth:get-status'),
  refreshUser: () => ipcRenderer.invoke('auth:refresh-user'),

  // Auth polling event listeners
  onAuthPollingStatus: (callback) => ipcRenderer.on('auth-polling-status', callback),
  onAuthPollingComplete: (callback) => ipcRenderer.on('auth-polling-complete', callback),
  onAuthPollingTimeout: (callback) => ipcRenderer.on('auth-polling-timeout', callback),
  onAuthPollingError: (callback) => ipcRenderer.on('auth-polling-error', callback),
  onAuthVerified: (callback) => ipcRenderer.on('auth-verified', callback),

  // Telemetry - Anonymous (no auth required)
  getTelemetryDeviceSummary: () => ipcRenderer.invoke('telemetry:get-device-summary'),
  getTelemetryTopFiles: (options) => ipcRenderer.invoke('telemetry:get-top-files', options),
  getTelemetryClaimStatus: () => ipcRenderer.invoke('telemetry:get-claim-status'),
  flushTelemetryBatch: () => ipcRenderer.invoke('telemetry:flush-batch'),
  getTelemetryBatchStatus: () => ipcRenderer.invoke('telemetry:get-batch-status'),
  getTelemetryStats: () => ipcRenderer.invoke('telemetry:get-stats'),

  // Telemetry - Authenticated
  getTelemetryInsights: () => ipcRenderer.invoke('telemetry:get-insights'),
  claimDevice: () => ipcRenderer.invoke('telemetry:claim-device'),
  getClaimedDevices: () => ipcRenderer.invoke('telemetry:get-devices'),
  getUserFiles: (options) => ipcRenderer.invoke('telemetry:get-files', options),

  // Wallet
  getWalletBalance: (forceRefresh) => ipcRenderer.invoke('wallet:get-balance', forceRefresh),
  getTransactionHistory: (options) => ipcRenderer.invoke('wallet:get-transactions', options),
  getWalletSummary: () => ipcRenderer.invoke('wallet:get-summary'),

  // Marketplace
  browseMarketplace: (options) => ipcRenderer.invoke('marketplace:browse', options),
  getMarketplaceListing: (listingId) => ipcRenderer.invoke('marketplace:get-listing', listingId),
  purchaseFromMarketplace: (listingId) => ipcRenderer.invoke('marketplace:purchase', listingId),
  searchMarketplace: (query, options) => ipcRenderer.invoke('marketplace:search', query, options),
  getMyPurchases: (options) => ipcRenderer.invoke('marketplace:get-purchases', options),

  // Licenses
  registerLicenseGlobally: (licenseData, options) => ipcRenderer.invoke('license:register-globally', licenseData, options),
  syncLicenses: () => ipcRenderer.invoke('license:sync'),
  verifyLicenseOnline: (licenseId, fileHash) => ipcRenderer.invoke('license:verify-online', licenseId, fileHash),

  // Billing
  getSubscription: () => ipcRenderer.invoke('billing:get-subscription'),
  upgradeProMonthly: () => ipcRenderer.invoke('billing:upgrade-pro-monthly'),
  upgradeProYearly: () => ipcRenderer.invoke('billing:upgrade-pro-yearly'),
  openBillingPortal: () => ipcRenderer.invoke('billing:open-portal'),

  // Billing event listeners
  onCheckoutSuccess: (callback) => ipcRenderer.on('checkout-success', callback),
  onCheckoutCancelled: (callback) => ipcRenderer.on('checkout-cancelled', callback),

  // Tray
  updateTrayStatus: (data) => ipcRenderer.invoke('update-tray-status', data),

  // Remove listeners (for cleanup)
  removeListener: (channel, callback) => ipcRenderer.removeListener(channel, callback),
  removeAllListeners: (channel) => ipcRenderer.removeAllListeners(channel)
});
