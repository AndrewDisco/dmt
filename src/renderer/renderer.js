/**
 * IPTO-DMT Main Application
 * Slim app shell that orchestrates child components
 */

// Wait for the DOM to be fully loaded
document.addEventListener('DOMContentLoaded', () => {
  const { createApp } = Vue;

  // Tab configuration
  const TABS = [
    { id: 'overview', label: 'Overview' },
    { id: 'activity', label: 'Activity' },
    { id: 'transfer', label: 'Transfer' },
    { id: 'settings', label: 'Settings' }
  ];

  // Main Application Component
  const App = {
    components: {
      'file-explorer': FileExplorer,
      'sidebar': Sidebar,
      'tab-navigation': TabNavigation,
      'overview-tab': OverviewTab,
      'activity-feed': ActivityFeed,
      'file-transfer': FileTransfer,
      'settings-panel': SettingsPanel,
      'base-modal': BaseModal,
      'base-button': BaseButton,
      'base-card': BaseCard,
      'badge': Badge,
      'chip': Chip,
      'progress-bar': ProgressBar,
      'toast': Toast,
      'confirm-dialog': ConfirmDialog
    },

    template: `
      <div class="min-h-screen bg-slate-100">
        <div class="app-shell">
          <!-- Sidebar -->
          <sidebar
            :app-version="appVersion"
            :llm-ready="llmReady"
            :vlm-ready="vlmReady"
            :cpu-usage="cpuUsage"
            :memory-usage="memoryUsage"
            :got-metrics="gotMetrics"
            :paused="paused"
            :update-info="updateInfo"
            :queue-state="queueState"
            @check-updates="checkForUpdates"
            @toggle-processing="toggleProcessing"
          />

          <!-- Main Content -->
          <main class="app-main">
            <div class="space-y-6">
              <!-- Tab Navigation -->
              <tab-navigation
                :tabs="tabs"
                :active-tab="activeTab"
                @update:active-tab="setActiveTab"
              />

              <!-- Tab Content -->
              <overview-tab
                v-if="activeTab === 'overview'"
                :files-processed="filesProcessed"
                :total-processed-size="totalProcessedSize"
                :estimated-value="estimatedValue"
                @folders-updated="handleFoldersUpdated"
                @show-toast="showToast"
                @file-shared="handleFileShared"
              />

              <activity-feed
                v-else-if="activeTab === 'activity'"
                :logs="logs"
                @clear-logs="logs = []"
              />

              <file-transfer
                v-else-if="activeTab === 'transfer'"
                :webrtc-connected="webrtcConnected"
                :active-shares="activeShares"
                :transfers="transfers"
                @show-toast="showToast"
                @refresh-shares="refreshActiveShares"
              />

              <settings-panel
                v-else
                :app-version="appVersion"
                :update-info="updateInfo"
                :update-ready="updateReady"
                :respect-idle="respectIdle"
                :auto-update-enabled="autoUpdateEnabled"
                :max-concurrent="maxConcurrent"
                :paused="paused"
                :model-status="modelStatus"
                :model-progress="modelProgress"
                :watched-folders="watchedFolders"
                @check-updates="checkForUpdates"
                @install-update="installUpdate"
                @update:respect-idle="respectIdle = $event"
                @update:auto-update-enabled="autoUpdateEnabled = $event"
                @update:max-concurrent="maxConcurrent = $event"
                @toggle-processing="toggleProcessing"
                @settings-changed="applySettings"
              />
            </div>
          </main>
        </div>

        <!-- Toast Notification -->
        <toast
          :show="!!toastMessage"
          :message="toastMessage"
          @close="toastMessage = ''"
        />
      </div>
    `,

    data() {
      return {
        // Tab configuration
        tabs: TABS,
        activeTab: 'overview',

        // Processing metrics
        filesProcessed: 0,
        filesInQueue: 0,
        estimatedValue: '0',
        totalProcessedSize: 0,

        // System metrics
        cpuUsage: 0,
        memoryUsage: '0/0',
        gotMetrics: false,

        // Application state
        appVersion: '',
        llmReady: false,
        updateInfo: null,
        updateReady: false,
        paused: false,

        // Settings
        respectIdle: true,
        maxConcurrent: 2,
        autoUpdateEnabled: true,

        // Models
        modelProgress: {},
        modelStatus: {},

        // Activity logs
        logs: [],

        // WebRTC File Transfer
        webrtcConnected: false,
        activeShares: [],
        transfers: [],

        // Watched folders
        watchedFolders: [],

        // Toast
        toastMessage: '',
        toastTimeout: null
      };
    },

    computed: {
      vlmReady() {
        return !!(this.modelStatus.vlm && this.modelStatus.vlm.present);
      },
      queueState() {
        return this.paused ? 'Paused' : 'Running';
      }
    },

    async mounted() {
      await this.loadInitialData();
      await this.subscribeToRealTimeUpdates();
      this.setupWebRTCEventListeners();
    },

    methods: {
      // === Initialization ===
      async loadInitialData() {
        try {
          // Load config
          const config = await window.electronAPI.loadConfig();
          if (config && Array.isArray(config.selectedFolders)) {
            this.watchedFolders = config.selectedFolders;
          }

          // Load processing status
          const status = await window.electronAPI.getProcessingStatus();
          if (status && status.success) {
            this.filesInQueue = (status.pendingFiles || []).length;
          }

          // Load app version
          const v = await window.electronAPI.getAppVersion();
          if (v && v.success) this.appVersion = v.version;

          // Load LLM status
          const llm = await window.electronAPI.getLLMStatus();
          if (llm && llm.success) this.llmReady = llm.isInitialized;

          // Load settings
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

          // Initialize logs
          this.logs = [{
            id: Date.now(),
            time: new Date().toLocaleTimeString(),
            type: 'info',
            message: 'Dashboard initialised.'
          }];
        } catch (error) {
          console.error('Error loading initial data:', error);
        }
      },

      // === Real-time Updates ===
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

      handleRealTimeUpdate(payload) {
        try {
          switch (payload.eventType) {
            case 'system-metrics':
              this.cpuUsage = payload.data.cpuUsage;
              this.memoryUsage = `${payload.data.usedMem}/${payload.data.totalMem}`;
              this.gotMetrics = true;
              break;

            case 'file-added':
              this.addLog('info', `File queued: ${payload.data.filePath}`);
              this.filesInQueue++;
              break;

            case 'file-modified':
              this.addLog('info', `File updated: ${payload.data.filePath}`);
              break;

            case 'file-removed':
              this.addLog('info', `File removed: ${payload.data.filePath}`);
              break;

            case 'file-processed':
              this.addLog('success', `Processed: ${payload.data.filePath} (${(payload.data.qualityScore * 100).toFixed(1)}%)`);
              this.filesProcessed++;
              this.filesInQueue = Math.max(0, this.filesInQueue - 1);
              const valueIncrease = Math.round(payload.data.qualityScore * 100);
              const numericValue = parseInt(this.estimatedValue.replace(/,/g, ''), 10) || 0;
              this.estimatedValue = (numericValue + valueIncrease).toLocaleString();
              this.updateProcessedTotals(payload.data.filePath);
              break;

            case 'file-result':
              this.addLog('info', `Metadata saved: ${payload.data.filePath}`);
              break;

            case 'processing-error':
              this.addLog('error', `Processing error: ${payload.data.filePath} – ${payload.data.error}`);
              this.showToast(`Error: ${payload.data.error}`);
              break;

            case 'bootstrap-info':
              this.addLog('info', `Bootstrap: current ${payload.data.currentVersion}, latest ${payload.data.latestVersion}`);
              break;

            case 'update-available':
              this.addLog('warning', `Update available ${payload.data.latestVersion}`);
              this.updateInfo = payload.data;
              break;

            case 'updater-update-available':
              this.addLog('warning', `Updater detected version ${payload.data?.version || '?'}`);
              break;

            case 'updater-update-downloaded':
              this.addLog('success', 'Update downloaded and ready to install');
              this.updateReady = true;
              this.showToast('Update ready to install');
              break;

            case 'updater-error':
              this.addLog('error', `Updater error: ${payload.data?.message || 'Unknown error'}`);
              break;

            case 'model-download-started':
              this.addLog('info', `Model download started: ${payload.data.type}`);
              this.modelProgress[payload.data.type] = { percent: 0 };
              break;

            case 'model-download-progress':
              this.modelProgress[payload.data.type] = { percent: payload.data.percent || 0 };
              break;

            case 'model-download-completed':
              this.addLog('success', `Model ready: ${payload.data.type}`);
              this.modelProgress[payload.data.type] = { percent: 100 };
              this.modelStatus[payload.data.type] = { present: true };
              break;

            case 'model-download-error':
              this.addLog('error', `Model download failed: ${payload.data.type} – ${payload.data.error}`);
              break;

            case 'folder-watching':
              this.addLog('info', `Folder ${payload.data.status}: ${payload.data.folderPath}`);
              break;

            case 'watcher-error':
              this.addLog('error', `Watcher error: ${payload.data.folderPath} – ${payload.data.error}`);
              break;

            default:
              console.log('Unknown real-time update event:', payload.eventType);
          }

          // Trim logs to prevent memory issues
          if (this.logs.length > 120) {
            this.logs = this.logs.slice(0, 120);
          }
        } catch (error) {
          console.error('Error handling real-time update:', error);
        }
      },

      // === WebRTC Events ===
      setupWebRTCEventListeners() {
        window.electronAPI.onWebRTCFileShared((event, data) => {
          this.showToast(`File shared: ${data.fileName}`);
          this.refreshActiveShares();
        });

        window.electronAPI.onWebRTCFileReceived((event, data) => {
          this.showToast(`File received: ${data.fileName}`);
        });

        window.electronAPI.onWebRTCTransferProgress((event, data) => {
          const existingTransfer = this.transfers.find(t => t.id === data.transferId);
          if (existingTransfer) {
            existingTransfer.progress = data.progress;
            existingTransfer.transferredBytes = data.sentChunks ?
              (data.sentChunks / data.totalChunks) * existingTransfer.totalBytes :
              (data.receivedChunks / data.totalChunks) * existingTransfer.totalBytes;
          } else {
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

        window.electronAPI.onWebRTCTransferComplete((event, data) => {
          const transfer = this.transfers.find(t => t.id === data.transferId);
          if (transfer) {
            transfer.status = 'completed';
            transfer.progress = 100;
          }
          this.showToast('File transfer completed');
        });

        window.electronAPI.onWebRTCTransferError((event, data) => {
          const transfer = this.transfers.find(t => t.id === data.transferId);
          if (transfer) {
            transfer.status = 'error';
          }
          this.showToast(`Transfer error: ${data.error}`);
        });

        window.electronAPI.onWebRTCConnectionStateChange((event, data) => {
          if (data.state === 'connected') {
            this.webrtcConnected = true;
            this.showToast('WebRTC connection established');
          } else if (data.state === 'failed' || data.state === 'closed') {
            this.webrtcConnected = false;
            this.showToast('WebRTC connection lost');
          }
        });
      },

      // === Actions ===
      setActiveTab(tab) {
        this.activeTab = tab;
      },

      handleFoldersUpdated(folders) {
        this.watchedFolders = folders;
      },

      handleFileShared() {
        this.refreshActiveShares();
        this.activeTab = 'transfer';
      },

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

      async checkForUpdates() {
        try {
          await window.electronAPI.triggerUpdateCheck();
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

      async applySettings() {
        await window.electronAPI.setProcessingSettings({
          respectIdle: this.respectIdle,
          maxConcurrent: this.maxConcurrent,
          autoUpdateEnabled: this.autoUpdateEnabled
        });
        this.showToast('Settings saved');
      },

      async toggleProcessing() {
        if (this.paused) {
          const response = await window.electronAPI.resumeProcessing();
          if (response && response.success) {
            this.paused = false;
            this.showToast('Processing resumed');
          }
        } else {
          const response = await window.electronAPI.pauseProcessing();
          if (response && response.success) {
            this.paused = true;
            this.showToast('Processing paused');
          }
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

      // === Utilities ===
      showToast(message) {
        this.toastMessage = message;
        window.clearTimeout(this.toastTimeout);
        this.toastTimeout = window.setTimeout(() => {
          this.toastMessage = '';
        }, 3000);
      },

      addLog(type, message) {
        this.logs.unshift({
          id: Date.now(),
          time: new Date().toLocaleTimeString(),
          type,
          message
        });
      }
    }
  };

  // Create and mount the Vue app
  const app = createApp(App);
  app.mount('#app');
});
