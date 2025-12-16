/**
 * Sidebar - Application sidebar layout component
 *
 * Props:
 * - appVersion: String - Current app version
 * - llmReady: Boolean - LLM status
 * - vlmReady: Boolean - VLM status
 * - cpuUsage: Number - CPU usage percentage
 * - memoryUsage: String - Memory usage (e.g., "4/16")
 * - gotMetrics: Boolean - Whether metrics have been received
 * - paused: Boolean - Processing paused state
 * - updateInfo: Object - Available update info
 * - queueState: String - Queue state label
 *
 * Events:
 * - check-updates: Request update check
 * - toggle-processing: Toggle pause/resume
 */
const Sidebar = {
  name: 'Sidebar',
  props: {
    appVersion: { type: String, default: '' },
    llmReady: { type: Boolean, default: false },
    vlmReady: { type: Boolean, default: false },
    cpuUsage: { type: Number, default: 0 },
    memoryUsage: { type: String, default: '0/0' },
    gotMetrics: { type: Boolean, default: false },
    paused: { type: Boolean, default: false },
    updateInfo: { type: Object, default: null },
    queueState: { type: String, default: 'Idle' }
  },
  emits: ['check-updates', 'toggle-processing'],
  template: `
    <aside class="app-sidebar flex flex-col gap-4 lg:gap-4">
      <!-- Brand Card -->
      <div class="s-card p-6 space-y-5">
        <div class="flex items-center gap-4">
          <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-base font-semibold text-white">
            AI
          </div>
          <div>
            <h1 class="text-lg font-semibold text-slate-900">IPTO.AI</h1>
          </div>
        </div>
        <div class="flex flex-wrap gap-2">
          <chip v-if="appVersion">v{{ appVersion }}</chip>
          <chip :variant="llmReady ? 'success' : 'default'">LLM {{ llmReady ? 'Ready' : 'Idle' }}</chip>
          <chip :variant="vlmReady ? 'success' : 'default'">VLM {{ vlmReady ? 'Ready' : 'Idle' }}</chip>
        </div>
      </div>

      <!-- Quick Actions Card -->
      <div class="s-card p-3 space-y-2">
        <div class="flex items-center justify-between">
          <h2 class="text-sm font-semibold text-slate-800">Quick actions</h2>
          <chip>Runtime</chip>
        </div>
        <div class="grid gap-1.5">
          <button
            type="button"
            class="flex items-center justify-between rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium transition hover:border-slate-300 hover:bg-slate-50"
            @click="$emit('check-updates')"
          >
            <span>Check updates</span>
            <chip v-if="updateInfo">{{ updateInfo.latestVersion }}</chip>
          </button>
          <button
            type="button"
            class="flex items-center justify-between rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium transition hover:border-slate-300 hover:bg-slate-50"
            :class="{ 'border-slate-900 bg-slate-900 text-white': paused }"
            @click="$emit('toggle-processing')"
          >
            <span>{{ paused ? 'Resume' : 'Pause' }}</span>
          </button>
        </div>
      </div>

      <!-- System Health Card -->
      <div class="s-card p-6 space-y-5">
        <div class="flex items-center justify-between">
          <div>
            <h2 class="section-title">System health</h2>
            <p class="section-subtitle">Live metrics from the orchestrator.</p>
          </div>
          <chip>{{ queueState }}</chip>
        </div>
        <div class="space-y-4 text-sm">
          <!-- CPU -->
          <div>
            <p class="text-xs uppercase text-slate-400">CPU</p>
            <progress-bar
              :value="gotMetrics ? cpuUsage : 20"
              variant="primary"
              class="mt-2"
            />
            <p class="mt-1 text-sm text-slate-600">
              {{ gotMetrics ? cpuUsage + '%' : 'Waiting for metrics...' }}
            </p>
          </div>
          <!-- Memory -->
          <div>
            <p class="text-xs uppercase text-slate-400">Memory</p>
            <progress-bar
              :value="memoryPercent"
              variant="info"
              class="mt-2"
            />
            <p class="mt-1 text-sm text-slate-600">{{ memoryUsage }}</p>
          </div>
        </div>
      </div>
    </aside>
  `,
  computed: {
    memoryPercent() {
      const parts = this.memoryUsage.split('/');
      if (parts.length !== 2) return 0;
      const used = parseFloat(parts[0]);
      const total = parseFloat(parts[1]);
      if (!used || !total) return 0;
      return Math.min(100, Math.round((used / total) * 100));
    }
  }
};

// Export for global registration
if (typeof window !== 'undefined') {
  window.Sidebar = Sidebar;
}
