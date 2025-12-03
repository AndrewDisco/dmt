// Wait for the DOM to be fully loaded
document.addEventListener('DOMContentLoaded', () => {
  const { createApp } = Vue;

  // FileExplorer component is loaded from components/FileExplorer.js
  const App = {
    components: {
      'file-explorer': FileExplorer
    },
    template: `
      <div class="min-h-screen bg-slate-100">
        <div class="app-shell">
          <aside class="app-sidebar hidden lg:flex lg:flex-col gap-4">
          <div class="s-card p-6 space-y-5">
            <div class="flex items-center gap-4">
              <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-base font-semibold text-white">AI</div>
              <div>
                <h1 class="text-lg font-semibold text-slate-900">IPTO.AI</h1>
              </div>
            </div>
            <div class="flex flex-wrap gap-2">
              <span v-if="appVersion" class="chip">v{{ appVersion }}</span>
              <span :class="['chip', llmReady ? 'bg-emerald-50 text-emerald-600' : '']">LLM · {{ llmReady ? 'Ready' : 'Idle' }}</span>
              <span :class="['chip', vlmReady ? 'bg-emerald-50 text-emerald-600' : '']">VLM · {{ vlmReady ? 'Ready' : 'Idle' }}</span>
            </div>
          </div>

          <div class="s-card p-3 space-y-2">
            <div class="flex items-center justify-between">
              <h2 class="text-sm font-semibold text-slate-800">Quick actions</h2>
              <span class="chip text-xs">Runtime</span>
            </div>
            <div class="grid gap-1.5">
              <button type="button" class="flex items-center justify-between rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium transition hover:border-slate-300 hover:bg-slate-50" @click="checkForUpdates">
                <span>Check updates</span>
                <span v-if="updateInfo" class="chip text-xs">{{ updateInfo.latestVersion }}</span>
              </button>
              <button type="button" class="flex items-center justify-between rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium transition hover:border-slate-300 hover:bg-slate-50" :class="{ 'border-slate-900 bg-slate-900 text-white': paused }" @click="toggleProcessing">
                <span>{{ paused ? 'Resume' : 'Pause' }}</span>
              </button>
            </div>
          </div>

          <div class="s-card p-6 space-y-5">
            <div class="flex items-center justify-between">
              <div>
                <h2 class="section-title">System health</h2>
                <p class="section-subtitle">Live metrics from the orchestrator.</p>
              </div>
              <span class="chip">{{ queueState }}</span>
            </div>
            <div class="space-y-4 text-sm">
              <div>
                <p class="text-xs uppercase text-slate-400">CPU</p>
                <div class="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                  <div class="h-full bg-violet-500 transition-all" :style="{ width: gotMetrics ? cpuUsage + '%' : '20%' }"></div>
                </div>
                <p class="mt-1 text-sm text-slate-600">{{ gotMetrics ? cpuUsage + '%' : 'Waiting for metrics...' }}</p>
              </div>
              <div>
                <p class="text-xs uppercase text-slate-400">Memory</p>
                <div class="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                  <div class="h-full bg-sky-500 transition-all" :style="{ width: memoryPercent }"></div>
                </div>
                <p class="mt-1 text-sm text-slate-600">{{ memoryUsage }}</p>
              </div>
            </div>
          </div>
        </aside>

          <main class="app-main">
            <div class="space-y-6">
              <div class="s-card p-4">
                <div class="flex flex-wrap items-center gap-2">
              <button
                type="button"
                class="tab-button"
                :class="{ 'tab-button--active': activeTab === 'overview' }"
                  @click="setActiveTab('overview')"
                >
                  Overview
                </button>
                <button
                  type="button"
                  class="tab-button"
                  :class="{ 'tab-button--active': activeTab === 'activity' }"
                  @click="setActiveTab('activity')"
                >
                  Activity
                </button>
                <button
                  type="button"
                  class="tab-button"
                  :class="{ 'tab-button--active': activeTab === 'transfer' }"
                  @click="setActiveTab('transfer')"
                >
                  Transfer
                </button>
                <button
                  type="button"
                  class="tab-button"
                  :class="{ 'tab-button--active': activeTab === 'settings' }"
                  @click="setActiveTab('settings')"
                >
                  Settings
                </button>
                </div>
              </div>

            <div v-if="activeTab === 'overview'" class="space-y-6">
              <div class="flex gap-4">
                <div class="flex-1 s-card s-card--dark p-4 text-center">
                  <div class="space-y-1">
                    <p class="text-xs uppercase tracking-wide text-white/60">Files processed</p>
                    <p class="text-2xl font-semibold text-white">{{ filesProcessed }}</p>
                  </div>
                </div>
                <div class="flex-1 s-card s-card--dark p-4 text-center">
                  <div class="space-y-1">
                    <p class="text-xs uppercase tracking-wide text-white/60">Total size</p>
                    <p class="text-2xl font-semibold text-white">{{ formattedProcessedSize }}</p>
                  </div>
                </div>
                <div class="flex-1 s-card s-card--dark p-4 text-center">
                  <div class="space-y-1">
                    <p class="text-xs uppercase tracking-wide text-white/60">Projected value</p>
                    <p class="text-2xl font-semibold text-white">{{ '$' + estimatedValue }}</p>
                  </div>
                </div>
              </div>
              <div class="s-card">
                <file-explorer
                  @folders-updated="handleFoldersUpdated"
                  @show-toast="showToast"
                  @file-shared="handleFileShared"
                />
              </div>
            </div>

            <div v-else-if="activeTab === 'activity'" class="space-y-6">
              <section class="s-card p-6 space-y-4">
                <div class="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 class="section-title">Activity feed</h3>
                    <p class="section-subtitle">Latest events from the orchestrator.</p>
                  </div>
                  <button
                    type="button"
                    class="rounded-full border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 hover:border-slate-400 hover:text-slate-900"
                    @click="logs = []"
                  >
                    Clear log
                  </button>
                </div>
                <div class="max-h-[460px] overflow-y-auto space-y-3 pr-2">
                  <div v-if="!logs.length" class="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center text-sm text-slate-500">
                    Everything is quiet for now. New activity will appear here.
                  </div>
                  <article
                    v-for="log in logs"
                    :key="log.id"
                    class="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white/80 px-4 py-3"
                  >
                    <span class="mt-1.5 h-2.5 w-2.5 flex-shrink-0 rounded-full" :class="logAccent(log.type)"></span>
                    <div class="min-w-0 flex-1">
                      <div class="flex items-center justify-between text-xs text-slate-500">
                        <span>{{ log.time }}</span>
                        <span :class="logTone(log.type)">{{ log.type }}</span>
                      </div>
                      <p class="mt-1 text-sm text-slate-700">{{ log.message }}</p>
                    </div>
                  </article>
                </div>
              </section>
            </div>

            <div v-else-if="activeTab === 'transfer'" class="space-y-6">
              <section class="s-card p-6 space-y-4">
                <div class="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 class="section-title">File Transfer</h3>
                    <p class="section-subtitle">Share and receive files securely via WebRTC.</p>
                  </div>
                  <div class="flex items-center gap-2">
                    <span :class="['chip', webrtcConnected ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600']">
                      {{ webrtcConnected ? 'Connected' : 'Disconnected' }}
                    </span>
                  </div>
                </div>

                <div class="grid gap-6 lg:grid-cols-2">
                  <!-- Share File Section -->
                  <div class="rounded-2xl border border-slate-200 bg-white/70 p-4 space-y-4">
                    <h4 class="text-sm font-semibold text-slate-700">Share a File</h4>
                    <div class="space-y-3">
                      <button
                        type="button"
                        class="w-full rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/70 p-6 text-center transition hover:border-slate-400 hover:bg-slate-100/70"
                        @click="selectFileToShare"
                      >
                        <div class="space-y-2">
                          <div class="mx-auto h-12 w-12 rounded-full bg-slate-200 flex items-center justify-center">
                            <span class="text-xl">📁</span>
                          </div>
                          <p class="text-sm font-medium text-slate-700">Click to select a file</p>
                          <p class="text-xs text-slate-500">Generate a secure share link</p>
                        </div>
                      </button>

                      <div v-if="selectedFile" class="p-3 bg-blue-50 rounded-lg">
                        <p class="text-sm font-medium text-blue-800">{{ selectedFile.name }}</p>
                        <p class="text-xs text-blue-600">{{ formatFileSize(selectedFile.size) }}</p>
                      </div>

                      <button
                        v-if="selectedFile"
                        type="button"
                        class="w-full rounded-full bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow hover:bg-slate-800"
                        @click="shareSelectedFile"
                        :disabled="sharingFile"
                      >
                        {{ sharingFile ? 'Sharing...' : 'Share File' }}
                      </button>
                    </div>
                  </div>

                  <!-- Receive File Section -->
                  <div class="rounded-2xl border border-slate-200 bg-white/70 p-4 space-y-4">
                    <h4 class="text-sm font-semibold text-slate-700">Receive a File</h4>
                    <div class="space-y-3">
                      <div>
                        <label class="block text-xs font-medium text-slate-700 mb-2">Enter Share Key</label>
                        <input
                          type="text"
                          v-model="shareKey"
                          placeholder="Enter 16-character share key"
                          class="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                          maxlength="16"
                        />
                      </div>

                      <button
                        type="button"
                        class="w-full rounded-full bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow hover:bg-blue-700"
                        @click="requestFileByKey"
                        :disabled="!shareKey || shareKey.length !== 16 || receivingFile"
                      >
                        {{ receivingFile ? 'Connecting...' : 'Request File' }}
                      </button>
                    </div>
                  </div>
                </div>
              </section>

              <!-- Active Shares -->
              <section class="s-card p-6 space-y-4">
                <div class="flex items-center justify-between">
                  <div>
                    <h3 class="section-title">Active Shares</h3>
                    <p class="section-subtitle">Files you're currently sharing.</p>
                  </div>
                  <button
                    type="button"
                    class="rounded-full border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 hover:border-slate-400 hover:text-slate-900"
                    @click="refreshActiveShares"
                  >
                    Refresh
                  </button>
                </div>

                <div class="space-y-3">
                  <div v-if="!activeShares.length" class="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center text-sm text-slate-500">
                    No active shares. Share a file to see it here.
                  </div>

                  <div
                    v-for="share in activeShares"
                    :key="share.hash"
                    class="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white/80 px-4 py-3"
                  >
                    <div class="min-w-0 flex-1">
                      <p class="text-sm font-medium text-slate-800">{{ share.fileName }}</p>
                      <p class="text-xs text-slate-500">
                        Key: {{ share.hash }} • {{ formatFileSize(share.fileSize) }} •
                        {{ share.downloads }}/{{ share.maxDownloads }} downloads
                      </p>
                    </div>
                    <div class="flex items-center gap-2">
                      <button
                        type="button"
                        class="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-200"
                        @click="copyShareKey(share.hash)"
                      >
                        Copy Key
                      </button>
                      <button
                        type="button"
                        class="rounded-full bg-red-100 px-3 py-1 text-xs font-medium text-red-600 hover:bg-red-200"
                        @click="stopSharing(share.hash)"
                      >
                        Stop
                      </button>
                    </div>
                  </div>
                </div>
              </section>

              <!-- Transfer Progress -->
              <section v-if="transfers.length" class="s-card p-6 space-y-4">
                <h3 class="section-title">Active Transfers</h3>
                <div class="space-y-3">
                  <div
                    v-for="transfer in transfers"
                    :key="transfer.id"
                    class="rounded-2xl border border-slate-200 bg-white/80 px-4 py-3"
                  >
                    <div class="flex items-center justify-between mb-2">
                      <p class="text-sm font-medium text-slate-800">{{ transfer.fileName }}</p>
                      <span class="text-xs text-slate-500">{{ Math.round(transfer.progress) }}%</span>
                    </div>
                    <div class="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        class="h-full bg-blue-500 transition-all duration-300"
                        :style="{ width: transfer.progress + '%' }"
                      ></div>
                    </div>
                    <p class="text-xs text-slate-500 mt-1">
                      {{ transfer.type === 'send' ? 'Sending' : 'Receiving' }} •
                      {{ formatFileSize(transfer.transferredBytes) }} / {{ formatFileSize(transfer.totalBytes) }}
                    </p>
                  </div>
                </div>
              </section>
            </div>

            <div v-else class="space-y-6">
              <section class="s-card p-6 space-y-4">
                <div class="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 class="section-title">Application settings</h3>
                    <p class="section-subtitle">Review runtime configuration and update status.</p>
                  </div>
                  <div class="flex items-center gap-2">
                    <button
                      type="button"
                      class="rounded-full border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 hover:border-slate-400 hover:text-slate-900"
                      @click="checkForUpdates"
                    >
                      Check for updates
                    </button>
                    <button
                      v-if="updateReady"
                      type="button"
                      class="rounded-full bg-emerald-500 px-3 py-1.5 text-xs font-medium text-white shadow hover:bg-emerald-600"
                      @click="installUpdate"
                    >
                      Install update
                    </button>
                  </div>
                </div>

                <div class="grid gap-6 lg:grid-cols-2">
                  <div class="rounded-2xl border border-slate-200 bg-white/70 p-4 space-y-3">
                    <h4 class="text-sm font-semibold text-slate-700">Version</h4>
                    <p class="text-sm text-slate-600">Current version: <span class="font-semibold text-slate-900">{{ appVersion || 'Unknown' }}</span></p>
                    <p v-if="updateInfo" class="text-sm text-slate-600">Latest available: <span class="font-semibold text-slate-900">{{ updateInfo.latestVersion }}</span></p>
                    <p v-if="updateReady" class="text-sm text-emerald-600">Update downloaded and ready to install.</p>
                    <p v-else-if="!updateInfo" class="text-sm text-slate-500">You are on the latest known version.</p>
                  </div>

                  <div class="rounded-2xl border border-slate-200 bg-white/70 p-4 space-y-4">
                    <h4 class="text-sm font-semibold text-slate-700">Queue settings</h4>
                    <label class="flex items-center gap-2 text-sm text-slate-600">
                      <input type="checkbox" class="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900" v-model="respectIdle" @change="applySettings" />
                      Run only when idle
                    </label>
                    <label class="flex items-center gap-2 text-sm text-slate-600">
                      <input type="checkbox" class="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900" v-model="autoUpdateEnabled" @change="applySettings" />
                      Enable auto updates
                    </label>
                    <div>
                      <div class="flex items-center justify-between text-xs text-slate-500">
                        <span>Concurrency</span>
                        <span class="font-semibold text-slate-700">{{ maxConcurrent }}</span>
                      </div>
                      <input type="range" min="1" max="6" class="mt-2 w-full accent-slate-900" v-model.number="maxConcurrent" @change="applySettings" />
                    </div>
                    <div class="flex items-center justify-between">
                      <span class="text-sm text-slate-600">Processing</span>
                      <button
                        type="button"
                        class="rounded-full border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 hover:border-slate-400 hover:text-slate-900"
                        @click="toggleProcessing"
                      >
                        {{ paused ? 'Resume' : 'Pause' }}
                      </button>
                    </div>
                  </div>

                  <div class="rounded-2xl border border-slate-200 bg-white/70 p-4 space-y-4">
                    <h4 class="text-sm font-semibold text-slate-700">Model status</h4>
                    <div class="space-y-4 text-sm">
                      <div class="flex items-center justify-between">
                        <span class="font-medium text-slate-700">LLM</span>
                        <span :class="['badge', modelStatus.llm?.present ? 'badge--success' : '']">{{ modelStatus.llm?.present ? 'Available' : 'Missing' }}</span>
                      </div>
                      <div v-if="modelProgress.llm" class="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                        <div class="h-full bg-slate-900 transition-all" :style="{ width: (modelProgress.llm.percent || 0) + '%' }"></div>
                      </div>
                      <div class="flex items-center justify-between">
                        <span class="font-medium text-slate-700">VLM</span>
                        <span :class="['badge', modelStatus.vlm?.present ? 'badge--success' : '']">{{ modelStatus.vlm?.present ? 'Available' : 'Missing' }}</span>
                      </div>
                      <div v-if="modelProgress.vlm" class="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                        <div class="h-full bg-slate-900 transition-all" :style="{ width: (modelProgress.vlm.percent || 0) + '%' }"></div>
                      </div>
                    </div>
                  </div>

                  <div class="rounded-2xl border border-slate-200 bg-white/70 p-4 space-y-3 lg:col-span-2">
                    <h4 class="text-sm font-semibold text-slate-700">Watched folders</h4>
                    <ul v-if="watchedFolders.length" class="space-y-2 text-sm text-slate-600">
                      <li v-for="folder in watchedFolders" :key="folder" class="flex items-center justify-between gap-3">
                        <span class="truncate">{{ folder }}</span>
                        <span class="chip">Watching</span>
                      </li>
                    </ul>
                    <p v-else class="text-sm text-slate-500">No folders selected yet.</p>
                  </div>
                </div>
              </section>
            </div>
            </div>
          </main>
        </div>
      </div>

      <div v-if="toastMessage" class="fixed bottom-6 right-6 z-50">
        <div class="rounded-2xl bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-xl">
          {{ toastMessage }}
        </div>
      </div>
    `,
    data() {
      return {
        filesProcessed: 0,
        filesInQueue: 0,
        estimatedValue: '0',
        totalProcessedSize: 0,
        cpuUsage: 0,
        memoryUsage: '0/0',
        logs: [],
        toastMessage: '',
        appVersion: '',
        llmReady: false,
        gotMetrics: false,
        updateInfo: null,
        modelProgress: {},
        modelStatus: {},
        respectIdle: true,
        maxConcurrent: 2,
        paused: false,
        autoUpdateEnabled: true,
        updateReady: false,
        toastTimeout: null,
        watchedFolders: [],
        activeTab: 'overview',
        // WebRTC File Transfer
        webrtcConnected: false,
        selectedFile: null,
        shareKey: '',
        sharingFile: false,
        receivingFile: false,
        activeShares: [],
        transfers: []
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
      formattedProcessedSize() {
        return this.totalProcessedSize ? this.formatBytes(this.totalProcessedSize) : '0 B';
      }
    },
    async mounted() {
      await this.loadInitialData();
      await this.subscribeToRealTimeUpdates();
      const v = await window.electronAPI.getAppVersion();
      if (v && v.success) this.appVersion = v.version;
      const llm = await window.electronAPI.getLLMStatus();
      if (llm && llm.success) this.llmReady = llm.isInitialized;
      const settings = await window.electronAPI.getProcessingSettings();
      if (settings && settings.success) {
        this.respectIdle = settings.respectIdle;
        this.maxConcurrent = settings.maxConcurrent;
        this.paused = settings.paused;
        this.autoUpdateEnabled = settings.autoUpdateEnabled;
      }
      const models = await window.electronAPI.getModelStatus();
      if (models && models.success) this.modelStatus = models.status || {};

      // Setup WebRTC event listeners
      this.setupWebRTCEventListeners();
    },
    methods: {
      showToast(message) {
        this.toastMessage = message;
        window.clearTimeout(this.toastTimeout);
        this.toastTimeout = window.setTimeout(() => {
          this.toastMessage = '';
        }, 3000);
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
      setActiveTab(tab) {
        this.activeTab = tab;
      },
      handleFoldersUpdated(folders) {
        this.watchedFolders = folders;
      },
      handleFileShared(fileInfo) {
        // Add the shared file to active shares if needed
        this.refreshActiveShares();
        // Switch to Transfer tab to show the shared file
        this.activeTab = 'transfer';
      },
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
          this.logs = [
            {
              id: Date.now(),
              time: new Date().toLocaleTimeString(),
              type: 'info',
              message: 'Dashboard initialised.'
            }
          ];
        } catch (error) {
          console.error('Error loading initial data:', error);
        }
      },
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
      logAccent(type) {
        switch (type) {
          case 'success':
            return 'bg-emerald-500';
          case 'warning':
            return 'bg-amber-500';
          case 'error':
            return 'bg-rose-500';
          default:
            return 'bg-slate-400';
        }
      },
      logTone(type) {
        switch (type) {
          case 'success':
            return 'text-emerald-600';
          case 'warning':
            return 'text-amber-600';
          case 'error':
            return 'text-rose-600';
          default:
            return 'text-slate-500';
        }
      },
      formatBytes(bytes) {
        if (!bytes || bytes <= 0) return '0 B';
        const units = ['B', 'KB', 'MB', 'GB', 'TB'];
        const exponent = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
        const value = bytes / Math.pow(1024, exponent);
        return `${value.toFixed(value >= 100 || exponent === 0 ? 0 : 2)} ${units[exponent]}`;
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
        try {
          switch (payload.eventType) {
            case 'system-metrics':
              this.cpuUsage = payload.data.cpuUsage;
              this.memoryUsage = `${payload.data.usedMem}/${payload.data.totalMem}`;
              this.gotMetrics = true;
              break;
            case 'file-added':
              this.logs.unshift({
                id: Date.now(),
                time: new Date().toLocaleTimeString(),
                type: 'info',
                message: `File queued: ${payload.data.filePath}`
              });
              this.filesInQueue++;
              break;
            case 'file-modified':
              this.logs.unshift({
                id: Date.now(),
                time: new Date().toLocaleTimeString(),
                type: 'info',
                message: `File updated: ${payload.data.filePath}`
              });
              break;
            case 'file-removed':
              this.logs.unshift({
                id: Date.now(),
                time: new Date().toLocaleTimeString(),
                type: 'info',
                message: `File removed: ${payload.data.filePath}`
              });
              break;
            case 'file-processed':
              this.logs.unshift({
                id: Date.now(),
                time: new Date().toLocaleTimeString(),
                type: 'success',
                message: `Processed: ${payload.data.filePath} (${(payload.data.qualityScore * 100).toFixed(1)}%)`
              });
              this.filesProcessed++;
              this.filesInQueue = Math.max(0, this.filesInQueue - 1);
              const valueIncrease = Math.round(payload.data.qualityScore * 100);
              const numericValue = parseInt(this.estimatedValue.replace(/,/g, ''), 10) || 0;
              this.estimatedValue = (numericValue + valueIncrease).toLocaleString();
              this.updateProcessedTotals(payload.data.filePath);
              break;
            case 'file-result':
              this.logs.unshift({
                id: Date.now(),
                time: new Date().toLocaleTimeString(),
                type: 'info',
                message: `Metadata saved: ${payload.data.filePath}`
              });
              break;
            case 'processing-error':
              this.logs.unshift({
                id: Date.now(),
                time: new Date().toLocaleTimeString(),
                type: 'error',
                message: `Processing error: ${payload.data.filePath} – ${payload.data.error}`
              });
              this.showToast(`Error: ${payload.data.error}`);
              break;
            case 'bootstrap-info':
              this.logs.unshift({
                id: Date.now(),
                time: new Date().toLocaleTimeString(),
                type: 'info',
                message: `Bootstrap: current ${payload.data.currentVersion}, latest ${payload.data.latestVersion}`
              });
              break;
            case 'update-available':
              this.logs.unshift({
                id: Date.now(),
                time: new Date().toLocaleTimeString(),
                type: 'warning',
                message: `Update available ${payload.data.latestVersion}`
              });
              this.updateInfo = payload.data;
              break;
            case 'updater-update-available':
              this.logs.unshift({
                id: Date.now(),
                time: new Date().toLocaleTimeString(),
                type: 'warning',
                message: `Updater detected version ${payload.data?.version || '?'}`
              });
              break;
            case 'updater-update-downloaded':
              this.logs.unshift({
                id: Date.now(),
                time: new Date().toLocaleTimeString(),
                type: 'success',
                message: 'Update downloaded and ready to install'
              });
              this.updateReady = true;
              this.showToast('Update ready to install');
              break;
            case 'updater-error':
              this.logs.unshift({
                id: Date.now(),
                time: new Date().toLocaleTimeString(),
                type: 'error',
                message: `Updater error: ${payload.data?.message || 'Unknown error'}`
              });
              break;
            case 'model-download-started':
              this.logs.unshift({
                id: Date.now(),
                time: new Date().toLocaleTimeString(),
                type: 'info',
                message: `Model download started: ${payload.data.type}`
              });
              this.modelProgress[payload.data.type] = { percent: 0 };
              break;
            case 'model-download-progress':
              this.modelProgress[payload.data.type] = { percent: payload.data.percent || 0 };
              break;
            case 'model-download-completed':
              this.logs.unshift({
                id: Date.now(),
                time: new Date().toLocaleTimeString(),
                type: 'success',
                message: `Model ready: ${payload.data.type}`
              });
              this.modelProgress[payload.data.type] = { percent: 100 };
              this.modelStatus[payload.data.type] = { present: true };
              break;
            case 'model-download-error':
              this.logs.unshift({
                id: Date.now(),
                time: new Date().toLocaleTimeString(),
                type: 'error',
                message: `Model download failed: ${payload.data.type} – ${payload.data.error}`
              });
              break;
            case 'folder-watching':
              this.logs.unshift({
                id: Date.now(),
                time: new Date().toLocaleTimeString(),
                type: 'info',
                message: `Folder ${payload.data.status}: ${payload.data.folderPath}`
              });
              break;
            case 'watcher-error':
              this.logs.unshift({
                id: Date.now(),
                time: new Date().toLocaleTimeString(),
                type: 'error',
                message: `Watcher error: ${payload.data.folderPath} – ${payload.data.error}`
              });
              break;
            default:
              console.log('Unknown real-time update event:', payload.eventType);
          }

          if (this.logs.length > 120) {
            this.logs = this.logs.slice(0, 120);
          }
        } catch (error) {
          console.error('Error handling real-time update:', error);
        }
      },

      // WebRTC File Transfer Methods
      async selectFileToShare() {
        try {
          const result = await window.electronAPI.selectFileToShare();
          if (result.success) {
            this.selectedFile = result.file;
            console.log('File selected:', this.selectedFile);
          }
        } catch (error) {
          console.error('Error selecting file:', error);
          this.showToast('Error selecting file');
        }
      },

      async shareSelectedFile() {
        if (!this.selectedFile) return;

        try {
          this.sharingFile = true;
          const result = await window.electronAPI.shareFile(this.selectedFile.path);

          if (result.success) {
            this.showToast(`File shared! Key: ${result.hash}`);
            this.selectedFile = null;
            await this.refreshActiveShares();
          } else {
            this.showToast('Error sharing file: ' + result.error);
          }
        } catch (error) {
          console.error('Error sharing file:', error);
          this.showToast('Error sharing file');
        } finally {
          this.sharingFile = false;
        }
      },

      async requestFileByKey() {
        if (!this.shareKey || this.shareKey.length !== 16) return;

        try {
          this.receivingFile = true;
          const result = await window.electronAPI.requestFile(this.shareKey);

          if (result.success) {
            this.showToast('File request sent! Waiting for connection...');
            this.shareKey = '';
          } else {
            this.showToast('Error requesting file: ' + result.error);
          }
        } catch (error) {
          console.error('Error requesting file:', error);
          this.showToast('Error requesting file');
        } finally {
          this.receivingFile = false;
        }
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
      },

      // Format file size for display
      formatFileSize(bytes) {
        if (!bytes || bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
      }
    }
  };

  const app = createApp(App);
  app.mount('#app');
});
