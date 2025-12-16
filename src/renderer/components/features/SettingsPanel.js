/**
 * SettingsPanel - Application settings tab component
 *
 * Props:
 * - appVersion: String
 * - updateInfo: Object - Available update info
 * - updateReady: Boolean - Update downloaded and ready
 * - respectIdle: Boolean - Only process when idle
 * - autoUpdateEnabled: Boolean - Auto-update enabled
 * - maxConcurrent: Number - Max concurrent processing
 * - paused: Boolean - Processing paused
 * - modelStatus: Object - Model availability status
 * - modelProgress: Object - Model download progress
 * - watchedFolders: Array - List of watched folders
 *
 * Events:
 * - check-updates: Request update check
 * - install-update: Install available update
 * - update:respectIdle
 * - update:autoUpdateEnabled
 * - update:maxConcurrent
 * - toggle-processing: Toggle pause/resume
 * - settings-changed: Settings have been changed
 */
const SettingsPanel = {
  name: 'SettingsPanel',
  props: {
    appVersion: { type: String, default: '' },
    updateInfo: { type: Object, default: null },
    updateReady: { type: Boolean, default: false },
    respectIdle: { type: Boolean, default: true },
    autoUpdateEnabled: { type: Boolean, default: true },
    maxConcurrent: { type: Number, default: 2 },
    paused: { type: Boolean, default: false },
    modelStatus: { type: Object, default: () => ({}) },
    modelProgress: { type: Object, default: () => ({}) },
    watchedFolders: { type: Array, default: () => [] }
  },
  emits: [
    'check-updates',
    'install-update',
    'update:respectIdle',
    'update:autoUpdateEnabled',
    'update:maxConcurrent',
    'toggle-processing',
    'settings-changed'
  ],
  template: `
    <div class="space-y-6">
      <section class="s-card p-6 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 class="section-title">Application settings</h3>
            <p class="section-subtitle">Review runtime configuration and update status.</p>
          </div>
          <div class="flex items-center gap-2">
            <base-button variant="secondary" size="sm" @click="$emit('check-updates')">
              Check for updates
            </base-button>
            <base-button
              v-if="updateReady"
              variant="success"
              size="sm"
              @click="$emit('install-update')"
            >
              Install update
            </base-button>
          </div>
        </div>

        <div class="grid gap-6 lg:grid-cols-2">
          <!-- Version Info -->
          <div class="rounded-2xl border border-slate-200 bg-white/70 p-4 space-y-3">
            <h4 class="text-sm font-semibold text-slate-700">Version</h4>
            <p class="text-sm text-slate-600">
              Current version: <span class="font-semibold text-slate-900">{{ appVersion || 'Unknown' }}</span>
            </p>
            <p v-if="updateInfo" class="text-sm text-slate-600">
              Latest available: <span class="font-semibold text-slate-900">{{ updateInfo.latestVersion }}</span>
            </p>
            <p v-if="updateReady" class="text-sm text-emerald-600">
              Update downloaded and ready to install.
            </p>
            <p v-else-if="!updateInfo" class="text-sm text-slate-600">
              You are on the latest known version.
            </p>
          </div>

          <!-- Queue Settings -->
          <div class="rounded-2xl border border-slate-200 bg-white/70 p-4 space-y-4">
            <h4 class="text-sm font-semibold text-slate-700">Queue settings</h4>

            <label class="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                class="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                :checked="respectIdle"
                @change="handleRespectIdleChange"
              />
              Run only when idle
            </label>

            <label class="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                class="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                :checked="autoUpdateEnabled"
                @change="handleAutoUpdateChange"
              />
              Enable auto updates
            </label>

            <div>
              <div class="flex items-center justify-between text-xs text-slate-600">
                <span id="concurrency-label">Concurrency</span>
                <span class="font-semibold text-slate-700">{{ maxConcurrent }}</span>
              </div>
              <input
                type="range"
                min="1"
                max="6"
                class="mt-2 w-full accent-slate-900"
                :value="maxConcurrent"
                aria-labelledby="concurrency-label"
                :aria-valuenow="maxConcurrent"
                aria-valuemin="1"
                aria-valuemax="6"
                @input="handleConcurrencyChange"
              />
            </div>

            <div class="flex items-center justify-between">
              <span class="text-sm text-slate-600">Processing</span>
              <base-button variant="secondary" size="sm" @click="$emit('toggle-processing')">
                {{ paused ? 'Resume' : 'Pause' }}
              </base-button>
            </div>
          </div>

          <!-- Model Status -->
          <div class="rounded-2xl border border-slate-200 bg-white/70 p-4 space-y-4">
            <h4 class="text-sm font-semibold text-slate-700">Model status</h4>
            <div class="space-y-4 text-sm">
              <!-- LLM -->
              <div class="flex items-center justify-between">
                <span class="font-medium text-slate-700">LLM</span>
                <badge :variant="modelStatus.llm?.present ? 'success' : 'default'">
                  {{ modelStatus.llm?.present ? 'Available' : 'Missing' }}
                </badge>
              </div>
              <progress-bar
                v-if="modelProgress.llm"
                :value="modelProgress.llm.percent || 0"
              />

              <!-- VLM -->
              <div class="flex items-center justify-between">
                <span class="font-medium text-slate-700">VLM</span>
                <badge :variant="modelStatus.vlm?.present ? 'success' : 'default'">
                  {{ modelStatus.vlm?.present ? 'Available' : 'Missing' }}
                </badge>
              </div>
              <progress-bar
                v-if="modelProgress.vlm"
                :value="modelProgress.vlm.percent || 0"
              />
            </div>
          </div>

          <!-- Watched Folders -->
          <div class="rounded-2xl border border-slate-200 bg-white/70 p-4 space-y-3 lg:col-span-2">
            <h4 class="text-sm font-semibold text-slate-700">Watched folders</h4>
            <ul v-if="watchedFolders.length" class="space-y-2 text-sm text-slate-600">
              <li
                v-for="folder in watchedFolders"
                :key="folder"
                class="flex items-center justify-between gap-3"
              >
                <span class="truncate">{{ folder }}</span>
                <chip>Watching</chip>
              </li>
            </ul>
            <p v-else class="text-sm text-slate-600">No folders selected yet.</p>
          </div>
        </div>
      </section>
    </div>
  `,
  methods: {
    handleRespectIdleChange(event) {
      this.$emit('update:respectIdle', event.target.checked);
      this.$emit('settings-changed');
    },
    handleAutoUpdateChange(event) {
      this.$emit('update:autoUpdateEnabled', event.target.checked);
      this.$emit('settings-changed');
    },
    handleConcurrencyChange(event) {
      this.$emit('update:maxConcurrent', parseInt(event.target.value, 10));
      this.$emit('settings-changed');
    }
  }
};

// Export for global registration
if (typeof window !== 'undefined') {
  window.SettingsPanel = SettingsPanel;
}
