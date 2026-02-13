/**
 * IPTO-DMT Main Application
 * Slim app shell that orchestrates child components
 */

// Wait for the DOM to be fully loaded
document.addEventListener('DOMContentLoaded', () => {
  const { createApp } = Vue;

<<<<<<< HEAD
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

=======
  const activityTabComponent = window.ActivityTab || {
    name: 'ActivityTabFallback',
    props: {
      logs: {
        type: Array,
        default: () => []
      },
      isAuthenticated: {
        type: Boolean,
        default: false
      }
    },
    template: `
      <div class="s-card p-6">
        <h3 class="section-title">Activity</h3>
        <p class="section-subtitle">Activity tab failed to load. Please reload the app.</p>
      </div>
    `
  };

  if (!window.ActivityTab) {
    console.warn('ActivityTab component failed to load; using fallback.');
  }

  const App = {
    components: {
      'file-explorer': window.FileExplorer,
      'overview-tab': window.OverviewTab,
      'activity-tab': activityTabComponent,
      'transfer-tab': window.TransferTab,
      'settings-tab': window.SettingsTab,
      'wallet-tab': window.WalletTab,
      'marketplace-tab': window.MarketplaceTab,
      'auth-modal': window.AuthModal,
      'base-modal': window.BaseModal
    },
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
    template: `
      <div class="min-h-screen bg-slate-100">
        <div class="app-shell">
          <!-- Sidebar -->
<<<<<<< HEAD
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
=======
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
                <span :class="['chip', apiOnline ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600']">API {{ apiOnline ? 'Online' : 'Offline' }}</span>
                <span :class="['chip', llmStatusClass]">LLM {{ llmStatusLabel }}</span>
                <span :class="['chip', vlmStatusClass]">VLM {{ vlmStatusLabel }}</span>
              </div>
            </div>

            <!-- Navigation Menu -->
            <div class="s-card p-3 space-y-2">
              <h2 class="text-xs uppercase text-slate-400 font-semibold tracking-wider px-1">Navigation</h2>
              <div class="grid gap-1">
                <button
                  type="button"
                  class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition"
                  :class="activeTab === 'transfer' ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'"
                  @click="setActiveTab('transfer')"
                >
                  <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                  </svg>
                  <span>Transfer</span>
                </button>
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
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e

          <!-- Main Content -->
          <main class="app-main">
            <div class="space-y-6">
              <!-- Tab Navigation -->
<<<<<<< HEAD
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
=======
              <nav class="s-card p-4" aria-label="Main navigation">
                <div class="flex items-center justify-between">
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
                      :class="{ 'tab-button--active': activeTab === 'marketplace' }"
                      @click="setActiveTab('marketplace')"
                      role="tab"
                      :aria-selected="activeTab === 'marketplace'"
                      aria-controls="tab-panel-marketplace"
                      id="tab-marketplace"
                    >
                      Marketplace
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
                      :class="{ 'tab-button--active': activeTab === 'settings' }"
                      @click="setActiveTab('settings')"
                      role="tab"
                      :aria-selected="activeTab === 'settings'"
                      aria-controls="tab-panel-settings"
                      id="tab-settings"
                    >
                      Settings
                    </button>
                  </div>

                  <!-- Auth Section -->
                  <div class="flex items-center gap-2 ml-4">
                    <!-- Logged Out: Sign In Button -->
                    <button
                      v-if="!isAuthenticated"
                      type="button"
                      class="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:ring-offset-2"
                      @click="openAuthModal"
                    >
                      Sign In
                    </button>

                    <!-- Logged In: User Menu -->
                    <div v-else class="relative group">
                      <button
                        type="button"
                        class="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-500"
                      >
                        <span class="h-6 w-6 rounded-full bg-slate-200 flex items-center justify-center text-xs font-semibold text-slate-600">
                          {{ currentUser?.email?.charAt(0)?.toUpperCase() || '?' }}
                        </span>
                        <span class="hidden sm:inline max-w-[120px] truncate">{{ currentUser?.email || 'User' }}</span>
                        <svg class="h-4 w-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>

                      <!-- Dropdown Menu -->
                      <div class="absolute right-0 mt-1 w-48 rounded-lg bg-white border border-slate-200 shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50">
                        <div class="px-4 py-3 border-b border-slate-100">
                          <p class="text-sm font-medium text-slate-900 truncate">{{ currentUser?.full_name || currentUser?.email }}</p>
                          <p class="text-xs text-slate-500 truncate">{{ currentUser?.email }}</p>
                        </div>
                        <div class="py-1">
                          <button
                            type="button"
                            class="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
                            @click="openAuthModal"
                          >
                            Account Settings
                          </button>
                          <button
                            type="button"
                            class="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                            @click="handleLogout"
                          >
                            Sign Out
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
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
                  :is-authenticated="isAuthenticated"
                  @clear-logs="logs = []"
                  @show-toast="showToast"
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
                  :api-mode="apiMode"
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
                  @update:apiMode="apiMode = $event"
                  @apply-settings="applySettings"
                  @apply-api-mode="applyApiMode"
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
                  @navigate-to-auth="openAuthModal"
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
                  @navigate-to-auth="openAuthModal"
                />
              </div>
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
            </div>
          </main>
        </div>

<<<<<<< HEAD
        <!-- Toast Notification -->
        <toast
          :show="!!toastMessage"
          :message="toastMessage"
          @close="toastMessage = ''"
        />
=======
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
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
      </div>

      <!-- Auth Modal -->
      <auth-modal
        :show="showAuthModal"
        @close="closeAuthModal"
        @show-toast="showToast"
        @auth-success="handleAuthSuccess"
      />

      <!-- Model Loading Modal -->
      <base-modal
        :show="isModelLoading"
        :close-on-backdrop="false"
        :close-on-escape="false"
        size="sm"
      >
        <div class="flex flex-col items-center gap-4 text-center">
          <div class="h-12 w-12 rounded-full border-2 border-slate-200 border-t-slate-900 animate-spin"></div>
          <div class="space-y-1">
            <h3 class="text-lg font-semibold text-slate-900">Loading models</h3>
            <p class="text-sm text-slate-600">{{ modelLoadingMessage }}</p>
          </div>
        </div>
      </base-modal>
    `,

    data() {
      return {
<<<<<<< HEAD
        // Tab configuration
        tabs: TABS,
        activeTab: 'overview',

        // Processing metrics
=======
        // Processing stats
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
        filesProcessed: 0,
        filesInQueue: 0,
        estimatedValue: '0',
        totalProcessedSize: 0,

        // System metrics
        cpuUsage: 0,
        memoryUsage: '0/0',
        gotMetrics: false,

<<<<<<< HEAD
        // Application state
        appVersion: '',
        llmReady: false,
        updateInfo: null,
        updateReady: false,
        paused: false,
=======
        // Activity logs
        logs: [],

        // App info
        appVersion: '',
        buildType: '',
        buildId: '',
        apiBaseUrl: '',
        apiMode: '',
        apiOnline: true,

        // Model status
        llmStatus: 'idle',
        vlmStatus: 'idle',
        modelProgress: {},
        modelStatus: {},
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e

        // Settings
        respectIdle: true,
        maxConcurrent: 2,
        autoUpdateEnabled: true,

<<<<<<< HEAD
        // Models
        modelProgress: {},
        modelStatus: {},

        // Activity logs
        logs: [],
=======
        // Update status
        updateInfo: null,
        updateReady: false,

        // UI state
        toastMessage: '',
        toastTimeout: null,
        activeTab: 'overview',
        watchedFolders: [],
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e

        // WebRTC File Transfer
        webrtcConnected: false,
        activeShares: [],
        transfers: [],

<<<<<<< HEAD
        // Watched folders
        watchedFolders: [],

        // Toast
        toastMessage: '',
        toastTimeout: null
=======
        // Authentication state
        isAuthenticated: false,
        currentUser: null,

        // Auth modal state
        showAuthModal: false,
        pendingTab: null,
        protectedTabs: ['marketplace', 'wallet']
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
      };
    },

    computed: {
      llmStatusLabel() {
        return this.formatStatusLabel(this.llmStatus);
      },
      llmStatusClass() {
        return this.formatStatusClass(this.llmStatus);
      },
      vlmStatusLabel() {
        return this.formatStatusLabel(this.vlmStatus);
      },
      vlmStatusClass() {
        return this.formatStatusClass(this.vlmStatus);
      },
      isModelLoading() {
        return this.llmStatus === 'loading' || this.vlmStatus === 'loading';
      },
      modelLoadingMessage() {
        const loading = [];
        if (this.llmStatus === 'loading') {
          loading.push('LLM');
        }
        if (this.vlmStatus === 'loading') {
          loading.push('VLM');
        }
        if (loading.length === 0) {
          return '';
        }
        if (loading.length === 1) {
          return `${loading[0]} model is starting up. This can take a moment.`;
        }
        return `${loading.join(' and ')} models are starting up. This can take a moment.`;
      },
      queueState() {
        return this.paused ? 'Paused' : 'Running';
<<<<<<< HEAD
=======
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
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
      }
    },

    async mounted() {
      await this.loadInitialData();
      await this.subscribeToRealTimeUpdates();
<<<<<<< HEAD
=======

      // Load app version info
      const v = await window.electronAPI.getAppVersion();
      if (v && v.success) {
        this.appVersion = v.version;
        this.buildType = v.buildType || '';
        this.buildId = v.buildId || '';
        this.apiBaseUrl = v.apiBaseUrl || '';
        this.apiMode = v.apiMode || '';
      }

      // Load LLM status
      const llm = await window.electronAPI.getLLMStatus();
      if (llm && llm.success) {
        this.llmStatus = llm.state || (llm.isInitialized ? 'ready' : 'idle');
      }

      // Load VLM status
      const vlm = await window.electronAPI.getVLMStatus();
      if (vlm && vlm.success) {
        this.vlmStatus = vlm.state || 'idle';
      }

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
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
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
<<<<<<< HEAD
      // === Initialization ===
=======
      formatStatusLabel(status) {
        switch (status) {
          case 'loading':
            return 'Loading';
          case 'ready':
            return 'Ready';
          case 'error':
            return 'Error';
          default:
            return 'Idle';
        }
      },
      formatStatusClass(status) {
        switch (status) {
          case 'loading':
            return 'bg-amber-50 text-amber-600';
          case 'ready':
            return 'bg-emerald-50 text-emerald-600';
          case 'error':
            return 'bg-rose-50 text-rose-600';
          default:
            return '';
        }
      },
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
        // Check if tab requires authentication
        if (this.protectedTabs.includes(tab) && !this.isAuthenticated) {
          this.pendingTab = tab;
          this.showAuthModal = true;
          return;
        }
        this.activeTab = tab;
      },

      // Auth modal methods
      openAuthModal() {
        this.showAuthModal = true;
      },

      closeAuthModal() {
        this.showAuthModal = false;
        this.pendingTab = null;
      },

      handleAuthSuccess(authData) {
        // Handle logout case
        if (authData.isLogout) {
          this.isAuthenticated = false;
          this.currentUser = null;
          // Navigate away from protected tabs
          if (this.protectedTabs.includes(this.activeTab)) {
            this.activeTab = 'overview';
          }
          return;
        }

        this.isAuthenticated = true;
        this.currentUser = authData.user;
        this.showAuthModal = false;

        // Navigate to pending tab if set
        if (this.pendingTab) {
          this.activeTab = this.pendingTab;
          this.pendingTab = null;
        }
      },

      async handleLogout() {
        try {
          await window.electronAPI.logout();
          this.isAuthenticated = false;
          this.currentUser = null;
          // Navigate away from protected tabs
          if (this.protectedTabs.includes(this.activeTab)) {
            this.activeTab = 'overview';
          }
          this.showToast('Successfully logged out');
        } catch (err) {
          console.error('Failed to logout:', err);
          this.showToast('Failed to logout');
        }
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

      async applyApiMode(mode) {
        const nextMode = mode || this.apiMode;
        if (!nextMode) {
          this.showToast('Select an API environment first.');
          return;
        }
        try {
          const result = await window.electronAPI.setApiMode(nextMode);
          if (result && result.success) {
            this.apiMode = result.apiMode;
            this.apiBaseUrl = result.apiBaseUrl;
            this.showToast(`API environment set to ${result.apiMode}.`);
          } else {
            this.showToast(result?.error || 'Failed to update API environment');
          }
        } catch (error) {
          console.error('Failed to update API mode:', error);
          this.showToast('Failed to update API environment');
        }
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
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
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
<<<<<<< HEAD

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
=======
          this.logs = [];
          this.addLog(window.constants.LOG_TYPES.INFO, 'Dashboard initialised.');
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
        } catch (error) {
          console.error('Error loading initial data:', error);
        }
      },

<<<<<<< HEAD
      // === Real-time Updates ===
=======
      // Real-time updates
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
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

<<<<<<< HEAD
=======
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

>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
      handleRealTimeUpdate(payload) {
        const { EVENTS, LOG_TYPES } = window.constants;
        try {
          switch (payload.eventType) {
            case EVENTS.SYSTEM_METRICS:
              this.cpuUsage = payload.data.cpuUsage;
              this.memoryUsage = `${payload.data.usedMem}/${payload.data.totalMem}`;
              this.gotMetrics = true;
              break;
<<<<<<< HEAD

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
=======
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
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
              this.filesProcessed++;
              this.filesInQueue = Math.max(0, this.filesInQueue - 1);
              const valueIncrease = Math.round(payload.data.qualityScore * 100);
              const numericValue = parseInt(this.estimatedValue.replace(/,/g, ''), 10) || 0;
              this.estimatedValue = (numericValue + valueIncrease).toLocaleString();
              this.updateProcessedTotals(payload.data.filePath);
              break;
<<<<<<< HEAD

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
=======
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
            case EVENTS.API_STATUS:
              this.apiOnline = payload.data?.online !== false;
              this.addLog(LOG_TYPES.INFO, `API ${this.apiOnline ? 'online' : 'offline'}`);
              break;
            case EVENTS.LLM_STATUS:
              this.llmStatus = payload.data?.state || 'idle';
              if (payload.data?.state === 'error') {
                this.addLog(LOG_TYPES.ERROR, `LLM error: ${payload.data?.message || 'Initialization failed'}`);
              } else if (payload.data?.state === 'loading') {
                this.addLog(LOG_TYPES.INFO, 'LLM loading...');
              } else if (payload.data?.state === 'ready') {
                this.addLog(LOG_TYPES.SUCCESS, 'LLM ready');
              }
              break;
            case EVENTS.VLM_STATUS:
              this.vlmStatus = payload.data?.state || 'idle';
              if (payload.data?.state === 'error') {
                this.addLog(LOG_TYPES.ERROR, `VLM error: ${payload.data?.message || 'Initialization failed'}`);
              } else if (payload.data?.state === 'loading') {
                this.addLog(LOG_TYPES.INFO, 'VLM loading...');
              } else if (payload.data?.state === 'ready') {
                this.addLog(LOG_TYPES.SUCCESS, 'VLM ready');
              }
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
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
              this.modelProgress[payload.data.type] = { percent: 100 };
              this.modelStatus[payload.data.type] = { present: true, url: payload.data.url };
              setTimeout(() => {
                delete this.modelProgress[payload.data.type];
              }, 2000);
              break;
<<<<<<< HEAD

            case 'model-download-error':
              this.addLog('error', `Model download failed: ${payload.data.type} – ${payload.data.error}`);
              break;

            case 'folder-watching':
              this.addLog('info', `Folder ${payload.data.status}: ${payload.data.folderPath}`);
              break;

            case 'watcher-error':
              this.addLog('error', `Watcher error: ${payload.data.folderPath} – ${payload.data.error}`);
=======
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
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
              break;

            default:
              console.log('Unknown real-time update event:', payload.eventType);
          }

<<<<<<< HEAD
          // Trim logs to prevent memory issues
=======
          // Keep log size manageable
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
          if (this.logs.length > 120) {
            this.logs = this.logs.slice(0, 120);
          }
        } catch (error) {
          console.error('Error handling real-time update:', error);
        }
      },

<<<<<<< HEAD
      // === WebRTC Events ===
=======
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
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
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
<<<<<<< HEAD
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
=======
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
      }
    }
  };

  // Create and mount the Vue app
  const app = createApp(App);
  app.mount('#app');
});
