// Wait for the DOM to be fully loaded
document.addEventListener('DOMContentLoaded', () => {
  const { createApp } = Vue;

  const App = {
    components: {
      'file-explorer': window.FileExplorer,
      'overview-tab': window.OverviewTab,
      'activity-tab': window.ActivityTab,
      'transfer-tab': window.TransferTab,
      'settings-tab': window.SettingsTab,
      'auth-tab': window.AuthTab,
      'telemetry-tab': window.TelemetryTab,
      'wallet-tab': window.WalletTab,
      'marketplace-tab': window.MarketplaceTab
    },
    template: `
      <div class="min-h-screen bg-slate-100">
        <div class="app-shell">
          <!-- Sidebar -->
          <aside class="app-sidebar hidden lg:flex lg:flex-col gap-4">
            <!-- Brand -->
            <div class="s-card p-6 space-y-5">
              <div class="flex items-center gap-4">
                <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-base font-semibold text-white">AI</div>
                <div>
                  <h1 class="text-lg font-semibold text-slate-900">IPTO.AI</h1>
                </div>
              </div>
              <div class="flex flex-wrap gap-2" role="status" aria-label="System status">
                <span v-if="appVersion" class="chip">v{{ appVersion }}</span>
                <span v-if="buildType && buildType !== 'production'"
                  :class="['chip', {
                    'bg-amber-50 text-amber-600': buildType === 'staging',
                    'bg-blue-50 text-blue-600': buildType === 'development'
                  }]">{{ buildType }}</span>
                <span :class="['chip', llmReady ? 'bg-emerald-50 text-emerald-600' : '']">LLM {{ llmReady ? 'Ready' : 'Idle' }}</span>
                <span :class="['chip', vlmReady ? 'bg-emerald-50 text-emerald-600' : '']">VLM {{ vlmReady ? 'Ready' : 'Idle' }}</span>
              </div>
            </div>

            <!-- Quick Actions -->
            <div class="s-card p-3 space-y-2">
              <div class="flex items-center justify-between">
                <h2 class="text-sm font-semibold text-slate-800">Quick actions</h2>
                <span class="chip text-xs">Runtime</span>
              </div>
              <div class="grid gap-1.5">
                <button
                  type="button"
                  class="flex items-center justify-between rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium transition hover:border-slate-300 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-500"
                  @click="checkForUpdates"
                  aria-label="Check for application updates"
                >
                  <span>Check updates</span>
                  <span v-if="updateInfo" class="chip text-xs">{{ updateInfo.latestVersion }}</span>
                </button>
                <button
                  type="button"
                  class="flex items-center justify-between rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium transition hover:border-slate-300 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-500"
                  :class="{ 'border-slate-900 bg-slate-900 text-white': paused }"
                  @click="toggleProcessing"
                  :aria-pressed="paused"
                  :aria-label="paused ? 'Resume processing' : 'Pause processing'"
                >
                  <span>{{ paused ? 'Resume' : 'Pause' }}</span>
                </button>
              </div>
            </div>

            <!-- System Health -->
            <div class="s-card p-6 space-y-5">
              <div class="flex items-center justify-between">
                <div>
                  <h2 class="section-title">System health</h2>
                  <p class="section-subtitle">Live metrics from the orchestrator.</p>
                </div>
                <span class="chip" role="status">{{ queueState }}</span>
              </div>
              <div class="space-y-4 text-sm">
                <div>
                  <p class="text-xs uppercase text-slate-400">CPU</p>
                  <div
                    class="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200"
                    role="progressbar"
                    :aria-valuenow="gotMetrics ? cpuUsage : 0"
                    aria-valuemin="0"
                    aria-valuemax="100"
                    aria-label="CPU usage"
                  >
                    <div class="h-full bg-violet-500 transition-all" :style="{ width: gotMetrics ? cpuUsage + '%' : '20%' }"></div>
                  </div>
                  <p class="mt-1 text-sm text-slate-600">{{ gotMetrics ? cpuUsage + '%' : 'Waiting for metrics...' }}</p>
                </div>
                <div>
                  <p class="text-xs uppercase text-slate-400">Memory</p>
                  <div
                    class="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200"
                    role="progressbar"
                    :aria-valuenow="memoryPercentValue"
                    aria-valuemin="0"
                    aria-valuemax="100"
                    aria-label="Memory usage"
                  >
                    <div class="h-full bg-sky-500 transition-all" :style="{ width: memoryPercent }"></div>
                  </div>
                  <p class="mt-1 text-sm text-slate-600">{{ memoryUsage }}</p>
                </div>
              </div>
            </div>
          </aside>

          <!-- Main Content -->
          <main class="app-main">
            <div class="space-y-6">
              <!-- Tab Navigation -->
              <nav class="s-card p-4" aria-label="Main navigation">
                <div class="flex flex-wrap items-center gap-2" role="tablist">
                  <button
                    type="button"
                    class="tab-button"
                    :class="{ 'tab-button--active': activeTab === 'overview' }"
                    @click="setActiveTab('overview')"
                    role="tab"
                    :aria-selected="activeTab === 'overview'"
                    aria-controls="tab-panel-overview"
                    id="tab-overview"
                  >
                    Overview
                  </button>
                  <button
                    type="button"
                    class="tab-button"
                    :class="{ 'tab-button--active': activeTab === 'activity' }"
                    @click="setActiveTab('activity')"
                    role="tab"
                    :aria-selected="activeTab === 'activity'"
                    aria-controls="tab-panel-activity"
                    id="tab-activity"
                  >
                    Activity
                  </button>
                  <button
                    type="button"
                    class="tab-button"
                    :class="{ 'tab-button--active': activeTab === 'transfer' }"
                    @click="setActiveTab('transfer')"
                    role="tab"
                    :aria-selected="activeTab === 'transfer'"
                    aria-controls="tab-panel-transfer"
                    id="tab-transfer"
                  >
                    Transfer
                  </button>
                  <button
                    type="button"
                    class="tab-button"
                    :class="{ 'tab-button--active': activeTab === 'settings' }"
                    @click="setActiveTab('settings')"
                    role="tab"
                    :aria-selected="activeTab === 'settings'"
                    aria-controls="tab-panel-settings"
                    id="tab-settings"
                  >
                    Settings
                  </button>
                  <button
                    type="button"
                    class="tab-button"
                    :class="{ 'tab-button--active': activeTab === 'account' }"
                    @click="setActiveTab('account')"
                    role="tab"
                    :aria-selected="activeTab === 'account'"
                    aria-controls="tab-panel-account"
                    id="tab-account"
                  >
                    Account
                  </button>
                  <button
                    type="button"
                    class="tab-button"
                    :class="{ 'tab-button--active': activeTab === 'telemetry' }"
                    @click="setActiveTab('telemetry')"
                    role="tab"
                    :aria-selected="activeTab === 'telemetry'"
                    aria-controls="tab-panel-telemetry"
                    id="tab-telemetry"
                  >
                    Telemetry
                  </button>
                  <button
                    type="button"
                    class="tab-button"
                    :class="{ 'tab-button--active': activeTab === 'wallet' }"
                    @click="setActiveTab('wallet')"
                    role="tab"
                    :aria-selected="activeTab === 'wallet'"
                    aria-controls="tab-panel-wallet"
                    id="tab-wallet"
                  >
                    Wallet
                  </button>
                  <button
                    type="button"
                    class="tab-button"
                    :class="{ 'tab-button--active': activeTab === 'marketplace' }"
                    @click="setActiveTab('marketplace')"
                    role="tab"
                    :aria-selected="activeTab === 'marketplace'"
                    aria-controls="tab-panel-marketplace"
                    id="tab-marketplace"
                  >
                    Marketplace
                  </button>
                </div>
              </nav>

              <!-- Tab Panels -->
              <div
                v-show="activeTab === 'overview'"
                id="tab-panel-overview"
                role="tabpanel"
                aria-labelledby="tab-overview"
              >
                <overview-tab
                  :files-processed="filesProcessed"
                  :formatted-processed-size="formattedProcessedSize"
                  :estimated-value="estimatedValue"
                  @folders-updated="handleFoldersUpdated"
                  @show-toast="showToast"
                  @file-shared="handleFileShared"
                />
              </div>

              <div
                v-show="activeTab === 'activity'"
                id="tab-panel-activity"
                role="tabpanel"
                aria-labelledby="tab-activity"
              >
                <activity-tab
                  :logs="logs"
                  @clear-logs="logs = []"
                />
              </div>

              <div
                v-show="activeTab === 'transfer'"
                id="tab-panel-transfer"
                role="tabpanel"
                aria-labelledby="tab-transfer"
              >
                <transfer-tab
                  :webrtc-connected="webrtcConnected"
                  :active-shares="activeShares"
                  :transfers="transfers"
                  @select-file="selectFileToShare"
                  @share-file="shareSelectedFile"
                  @request-file="requestFileByKey"
                  @refresh-shares="refreshActiveShares"
                  @copy-key="copyShareKey"
                  @stop-sharing="stopSharing"
                  @show-toast="showToast"
                />
              </div>

              <div
                v-show="activeTab === 'settings'"
                id="tab-panel-settings"
                role="tabpanel"
                aria-labelledby="tab-settings"
              >
                <settings-tab
                  :app-version="appVersion"
                  :build-type="buildType"
                  :build-id="buildId"
                  :api-base-url="apiBaseUrl"
                  :update-info="updateInfo"
                  :update-ready="updateReady"
                  :model-status="modelStatus"
                  :model-progress="modelProgress"
                  :watched-folders="watchedFolders"
                  :respect-idle="respectIdle"
                  :max-concurrent="maxConcurrent"
                  :paused="paused"
                  :auto-update-enabled="autoUpdateEnabled"
                  @check-updates="checkForUpdates"
                  @install-update="installUpdate"
                  @toggle-processing="toggleProcessing"
                  @update:respectIdle="respectIdle = $event"
                  @update:maxConcurrent="maxConcurrent = $event"
                  @update:autoUpdateEnabled="autoUpdateEnabled = $event"
                  @apply-settings="applySettings"
                />
              </div>

              <div
                v-show="activeTab === 'account'"
                id="tab-panel-account"
                role="tabpanel"
                aria-labelledby="tab-account"
              >
                <auth-tab
                  @show-toast="showToast"
                  @auth-status-changed="handleAuthStatusChange"
                />
              </div>

              <div
                v-show="activeTab === 'telemetry'"
                id="tab-panel-telemetry"
                role="tabpanel"
                aria-labelledby="tab-telemetry"
              >
                <telemetry-tab
                  :is-authenticated="isAuthenticated"
                  @show-toast="showToast"
                />
              </div>

              <div
                v-show="activeTab === 'wallet'"
                id="tab-panel-wallet"
                role="tabpanel"
                aria-labelledby="tab-wallet"
              >
                <wallet-tab
                  :is-authenticated="isAuthenticated"
                  @show-toast="showToast"
                  @navigate-to-auth="setActiveTab('account')"
                />
              </div>

              <div
                v-show="activeTab === 'marketplace'"
                id="tab-panel-marketplace"
                role="tabpanel"
                aria-labelledby="tab-marketplace"
              >
                <marketplace-tab
                  :is-authenticated="isAuthenticated"
                  @show-toast="showToast"
                  @navigate-to-auth="setActiveTab('account')"
                />
              </div>
            </div>
          </main>
        </div>
      </div>

      <!-- Toast Notification -->
      <div
        v-if="toastMessage"
        class="fixed bottom-6 right-6 z-50"
        role="alert"
        aria-live="polite"
      >
        <div class="rounded-2xl bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-xl">
          {{ toastMessage }}
        </div>
      </div>
    `,
    data() {
      return {
        // Processing stats
        filesProcessed: 0,
        filesInQueue: 0,
        estimatedValue: '0',
        totalProcessedSize: 0,

        // System metrics
        cpuUsage: 0,
        memoryUsage: '0/0',
        gotMetrics: false,

        // Activity logs
        logs: [],

        // App info
        appVersion: '',
        buildType: '',
        buildId: '',
        apiBaseUrl: '',

        // Model status
        llmReady: false,
        modelProgress: {},
        modelStatus: {},

        // Settings
        respectIdle: true,
        maxConcurrent: 2,
        paused: false,
        autoUpdateEnabled: true,

        // Update status
        updateInfo: null,
        updateReady: false,

        // UI state
        toastMessage: '',
        toastTimeout: null,
        activeTab: 'overview',
        watchedFolders: [],

        // WebRTC File Transfer
        webrtcConnected: false,
        activeShares: [],
        transfers: [],

        // Authentication state
        isAuthenticated: false,
        currentUser: null
      };
    },
    computed: {
      vlmReady() {
        return !!(this.modelStatus.vlm && this.modelStatus.vlm.present);
      },
      queueState() {
        return this.paused ? 'Paused' : 'Running';
      },
      memoryPercent() {
        const parts = this.memoryUsage.split('/');
        if (parts.length !== 2) return '0%';
        const used = parseFloat(parts[0]);
        const total = parseFloat(parts[1]);
        if (!used || !total) return '0%';
        return `${Math.min(100, Math.round((used / total) * 100))}%`;
      },
      memoryPercentValue() {
        const parts = this.memoryUsage.split('/');
        if (parts.length !== 2) return 0;
        const used = parseFloat(parts[0]);
        const total = parseFloat(parts[1]);
        if (!used || !total) return 0;
        return Math.min(100, Math.round((used / total) * 100));
      },
      formattedProcessedSize() {
        return this.totalProcessedSize ? window.formatters.formatFileSize(this.totalProcessedSize) : '0 B';
      }
    },
    async mounted() {
      await this.loadInitialData();
      await this.subscribeToRealTimeUpdates();

      // Load app version info
      const v = await window.electronAPI.getAppVersion();
      if (v && v.success) {
        this.appVersion = v.version;
        this.buildType = v.buildType || '';
        this.buildId = v.buildId || '';
        this.apiBaseUrl = v.apiBaseUrl || '';
      }

      // Load LLM status
      const llm = await window.electronAPI.getLLMStatus();
      if (llm && llm.success) this.llmReady = llm.isInitialized;

      // Load processing settings
      const settings = await window.electronAPI.getProcessingSettings();
      if (settings && settings.success) {
        this.respectIdle = settings.respectIdle;
        this.maxConcurrent = settings.maxConcurrent;
        this.paused = settings.paused;
        this.autoUpdateEnabled = settings.autoUpdateEnabled;
      }

      // Load model status
      const models = await window.electronAPI.getModelStatus();
      if (models && models.success) this.modelStatus = models.status || {};

      // Setup WebRTC event listeners
      this.setupWebRTCEventListeners();

      // Check initial auth status
      try {
        const authStatus = await window.electronAPI.getAuthStatus();
        if (authStatus && authStatus.isAuthenticated) {
          this.isAuthenticated = true;
          this.currentUser = authStatus.user;
        }
      } catch (err) {
        console.error('Failed to check auth status:', err);
      }
    },
    methods: {
      // Toast notifications
      showToast(message) {
        // Handle object with type and message, or plain string
        if (typeof message === 'object' && message.message) {
          this.toastMessage = message.message;
        } else {
          this.toastMessage = message;
        }
        window.clearTimeout(this.toastTimeout);
        this.toastTimeout = window.setTimeout(() => {
          this.toastMessage = '';
        }, 3000);
      },

      // Auth status change handler
      handleAuthStatusChange(authData) {
        this.isAuthenticated = authData.isAuthenticated;
        this.currentUser = authData.user;
      },

      // Activity logging
      addLog(type, message) {
        this.logs.unshift({
          id: Date.now(),
          time: new Date().toLocaleTimeString(),
          type,
          message
        });
      },

      // Tab navigation
      setActiveTab(tab) {
        this.activeTab = tab;
      },

      // Update handling
      async checkForUpdates() {
        try {
          await window.electronAPI.triggerUpdateCheck();
          this.showToast('Checking for updates...');
        } catch (error) {
          this.showToast('Failed to check updates');
        }
      },

      async installUpdate() {
        try {
          await window.electronAPI.installUpdateNow();
        } catch (error) {
          this.showToast('Failed to install update');
        }
      },

      // Settings
      async applySettings() {
        await window.electronAPI.setProcessingSettings({
          respectIdle: this.respectIdle,
          maxConcurrent: this.maxConcurrent,
          autoUpdateEnabled: this.autoUpdateEnabled
        });
        this.showToast('Settings saved');
      },

      // Processing control
      async pauseProcessing() {
        const response = await window.electronAPI.pauseProcessing();
        if (response && response.success) {
          this.paused = true;
          this.showToast('Processing paused');
        }
      },

      async resumeProcessing() {
        const response = await window.electronAPI.resumeProcessing();
        if (response && response.success) {
          this.paused = false;
          this.showToast('Processing resumed');
        }
      },

      toggleProcessing() {
        if (this.paused) {
          this.resumeProcessing();
        } else {
          this.pauseProcessing();
        }
      },

      // Folder management
      handleFoldersUpdated(folders) {
        this.watchedFolders = folders;
      },

      handleFileShared(fileInfo) {
        this.refreshActiveShares();
        this.activeTab = 'transfer';
      },

      // Data loading
      async loadInitialData() {
        try {
          const config = await window.electronAPI.loadConfig();
          if (config && Array.isArray(config.selectedFolders)) {
            this.watchedFolders = config.selectedFolders;
          }
          const status = await window.electronAPI.getProcessingStatus();
          if (status && status.success) {
            this.filesInQueue = (status.pendingFiles || []).length;
          }
          this.logs = [];
          this.addLog(window.constants.LOG_TYPES.INFO, 'Dashboard initialised.');
        } catch (error) {
          console.error('Error loading initial data:', error);
        }
      },

      // Real-time updates
      async subscribeToRealTimeUpdates() {
        try {
          const result = await window.electronAPI.subscribeToProcessingUpdates();
          if (!result.success) {
            console.error('Failed to subscribe to processing updates:', result.error);
          }
          window.electronAPI.onRealTimeUpdate((event, data) => {
            this.handleRealTimeUpdate(data);
          });
        } catch (error) {
          console.error('Error subscribing to real-time updates:', error);
        }
      },

      async updateProcessedTotals(filePath) {
        try {
          const response = await window.electronAPI.getFileMetadata(filePath);
          if (response && response.success && response.metadata && typeof response.metadata.size === 'number') {
            this.totalProcessedSize += response.metadata.size;
          }
        } catch (error) {
          console.error('Failed to update processed totals:', error);
        }
      },

      handleRealTimeUpdate(payload) {
        const { EVENTS, LOG_TYPES } = window.constants;
        try {
          switch (payload.eventType) {
            case EVENTS.SYSTEM_METRICS:
              this.cpuUsage = payload.data.cpuUsage;
              this.memoryUsage = `${payload.data.usedMem}/${payload.data.totalMem}`;
              this.gotMetrics = true;
              break;
            case EVENTS.FILE_ADDED:
              this.addLog(LOG_TYPES.INFO, `File queued: ${payload.data.filePath}`);
              this.filesInQueue++;
              break;
            case EVENTS.FILE_MODIFIED:
              this.addLog(LOG_TYPES.INFO, `File updated: ${payload.data.filePath}`);
              break;
            case EVENTS.FILE_REMOVED:
              this.addLog(LOG_TYPES.INFO, `File removed: ${payload.data.filePath}`);
              break;
            case EVENTS.FILE_PROCESSED:
              this.addLog(LOG_TYPES.SUCCESS, `Processed: ${payload.data.filePath} (${(payload.data.qualityScore * 100).toFixed(1)}%)`);
              this.filesProcessed++;
              this.filesInQueue = Math.max(0, this.filesInQueue - 1);
              const valueIncrease = Math.round(payload.data.qualityScore * 100);
              const numericValue = parseInt(this.estimatedValue.replace(/,/g, ''), 10) || 0;
              this.estimatedValue = (numericValue + valueIncrease).toLocaleString();
              this.updateProcessedTotals(payload.data.filePath);
              break;
            case EVENTS.FILE_RESULT:
              this.addLog(LOG_TYPES.INFO, `Metadata saved: ${payload.data.filePath}`);
              break;
            case EVENTS.PROCESSING_ERROR:
              this.addLog(LOG_TYPES.ERROR, `Processing error: ${payload.data.filePath} – ${payload.data.error}`);
              this.showToast(`Error: ${payload.data.error}`);
              break;
            case EVENTS.BOOTSTRAP_INFO:
              this.addLog(LOG_TYPES.INFO, `Bootstrap: current ${payload.data.currentVersion}, latest ${payload.data.latestVersion}`);
              break;
            case EVENTS.UPDATE_AVAILABLE:
              this.addLog(LOG_TYPES.WARNING, `Update available ${payload.data.latestVersion}`);
              this.updateInfo = payload.data;
              break;
            case EVENTS.UPDATER_UPDATE_AVAILABLE:
              this.addLog(LOG_TYPES.WARNING, `Updater detected version ${payload.data?.version || '?'}`);
              break;
            case EVENTS.UPDATER_UPDATE_DOWNLOADED:
              this.addLog(LOG_TYPES.SUCCESS, 'Update downloaded and ready to install');
              this.updateReady = true;
              this.showToast('Update ready to install');
              break;
            case EVENTS.UPDATER_ERROR:
              this.addLog(LOG_TYPES.ERROR, `Updater error: ${payload.data?.message || 'Unknown error'}`);
              break;
            case EVENTS.MODEL_READY:
              this.addLog(LOG_TYPES.SUCCESS, `Model available: ${payload.data.type.toUpperCase()} (cached)`);
              this.modelStatus[payload.data.type] = { present: true, url: payload.data.url };
              delete this.modelProgress[payload.data.type];
              break;
            case EVENTS.MODEL_DOWNLOAD_STARTED:
              this.addLog(LOG_TYPES.INFO, `Downloading model: ${payload.data.type.toUpperCase()}`);
              this.modelProgress[payload.data.type] = { percent: 0 };
              break;
            case EVENTS.MODEL_DOWNLOAD_PROGRESS:
              this.modelProgress[payload.data.type] = { percent: payload.data.percent || 0 };
              break;
            case EVENTS.MODEL_DOWNLOAD_COMPLETED:
              this.addLog(LOG_TYPES.SUCCESS, `Model downloaded: ${payload.data.type.toUpperCase()}`);
              this.modelProgress[payload.data.type] = { percent: 100 };
              this.modelStatus[payload.data.type] = { present: true, url: payload.data.url };
              setTimeout(() => {
                delete this.modelProgress[payload.data.type];
              }, 2000);
              break;
            case EVENTS.MODEL_DOWNLOAD_ERROR:
              this.addLog(LOG_TYPES.ERROR, `Model download failed: ${payload.data.type.toUpperCase()} – ${payload.data.error}`);
              this.modelStatus[payload.data.type] = { present: false, error: payload.data.error };
              delete this.modelProgress[payload.data.type];
              break;
            case EVENTS.FOLDER_WATCHING:
              this.addLog(LOG_TYPES.INFO, `Folder ${payload.data.status}: ${payload.data.folderPath}`);
              break;
            case EVENTS.WATCHER_ERROR:
              this.addLog(LOG_TYPES.ERROR, `Watcher error: ${payload.data.folderPath} – ${payload.data.error}`);
              break;
            default:
              console.log('Unknown real-time update event:', payload.eventType);
          }

          // Keep log size manageable
          if (this.logs.length > 120) {
            this.logs = this.logs.slice(0, 120);
          }
        } catch (error) {
          console.error('Error handling real-time update:', error);
        }
      },

      // WebRTC File Transfer Methods
      async refreshActiveShares() {
        try {
          const result = await window.electronAPI.getActiveShares();
          if (result.success) {
            this.activeShares = result.shares;
          }
        } catch (error) {
          console.error('Error refreshing active shares:', error);
        }
      },

      async copyShareKey(hash) {
        try {
          await navigator.clipboard.writeText(hash);
          this.showToast('Share key copied to clipboard!');
        } catch (error) {
          // Fallback for older browsers
          const textArea = document.createElement('textarea');
          textArea.value = hash;
          document.body.appendChild(textArea);
          textArea.select();
          document.execCommand('copy');
          document.body.removeChild(textArea);
          this.showToast('Share key copied to clipboard!');
        }
      },

      async stopSharing(hash) {
        try {
          const result = await window.electronAPI.stopSharing(hash);
          if (result.success) {
            this.showToast('Sharing stopped');
            await this.refreshActiveShares();
          } else {
            this.showToast('Error stopping share: ' + result.error);
          }
        } catch (error) {
          console.error('Error stopping share:', error);
          this.showToast('Error stopping share');
        }
      },

      // Setup WebRTC event listeners for real-time updates
      setupWebRTCEventListeners() {
        // File sharing events
        window.electronAPI.onWebRTCFileShared((event, data) => {
          this.showToast(`File shared: ${data.fileName}`);
          this.refreshActiveShares();
        });

        // File received events
        window.electronAPI.onWebRTCFileReceived((event, data) => {
          this.showToast(`File received: ${data.fileName}`);
        });

        // Transfer progress events
        window.electronAPI.onWebRTCTransferProgress((event, data) => {
          const existingTransfer = this.transfers.find(t => t.id === data.transferId);
          if (existingTransfer) {
            existingTransfer.progress = data.progress;
            existingTransfer.transferredBytes = data.sentChunks ?
              (data.sentChunks / data.totalChunks) * existingTransfer.totalBytes :
              (data.receivedChunks / data.totalChunks) * existingTransfer.totalBytes;
          } else {
            // Add new transfer to list
            this.transfers.push({
              id: data.transferId,
              fileName: data.fileName || 'Unknown File',
              type: data.sentChunks ? 'send' : 'receive',
              progress: data.progress,
              totalBytes: data.totalBytes || 0,
              transferredBytes: data.sentChunks ?
                (data.sentChunks / data.totalChunks) * (data.totalBytes || 0) :
                (data.receivedChunks / data.totalChunks) * (data.totalBytes || 0),
              status: 'active'
            });
          }
        });

        // Transfer completion events
        window.electronAPI.onWebRTCTransferComplete((event, data) => {
          const transfer = this.transfers.find(t => t.id === data.transferId);
          if (transfer) {
            transfer.status = 'completed';
            transfer.progress = 100;
          }
          this.showToast('File transfer completed');
        });

        // Transfer error events
        window.electronAPI.onWebRTCTransferError((event, data) => {
          const transfer = this.transfers.find(t => t.id === data.transferId);
          if (transfer) {
            transfer.status = 'error';
          }
          this.showToast(`Transfer error: ${data.error}`);
        });

        // Connection state change events
        window.electronAPI.onWebRTCConnectionStateChange((event, data) => {
          if (data.state === 'connected') {
            this.webrtcConnected = true;
            this.showToast('WebRTC connection established');
          } else if (data.state === 'failed' || data.state === 'closed') {
            this.webrtcConnected = false;
            this.showToast('WebRTC connection lost');
          }
        });
      }
    }
  };

  const app = createApp(App);
  app.mount('#app');
});
