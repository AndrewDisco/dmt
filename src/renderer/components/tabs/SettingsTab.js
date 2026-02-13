/**
 * SettingsTab Component
 * Application settings and configuration
 */

(function(global) {
  'use strict';

  const SettingsTab = {
    name: 'SettingsTab',
    components: {
      'progress-bar': global.ProgressBar,
      'badge': global.Badge
    },
    props: {
      appVersion: {
        type: String,
        default: ''
      },
      buildType: {
        type: String,
        default: ''
      },
      buildId: {
        type: String,
        default: ''
      },
      apiBaseUrl: {
        type: String,
        default: ''
      },
      apiMode: {
        type: String,
        default: ''
      },
      updateInfo: {
        type: Object,
        default: null
      },
      updateReady: {
        type: Boolean,
        default: false
      },
      modelStatus: {
        type: Object,
        default: () => ({})
      },
      modelProgress: {
        type: Object,
        default: () => ({})
      },
      watchedFolders: {
        type: Array,
        default: () => []
      },
      respectIdle: {
        type: Boolean,
        default: true
      },
      maxConcurrent: {
        type: Number,
        default: 2
      },
      paused: {
        type: Boolean,
        default: false
      },
      autoUpdateEnabled: {
        type: Boolean,
        default: true
      }
    },
    emits: [
      'check-updates',
      'install-update',
      'toggle-processing',
      'update:respectIdle',
      'update:maxConcurrent',
      'update:autoUpdateEnabled',
      'update:apiMode',
      'apply-settings',
      'apply-api-mode'
    ],
    computed: {
      buildTypeVariant() {
        const variants = {
          production: 'success',
          staging: 'warning',
          development: 'info'
        };
        return variants[this.buildType] || 'default';
      }
    },
    methods: {
      handleRespectIdleChange(e) {
        this.$emit('update:respectIdle', e.target.checked);
        this.$emit('apply-settings');
      },
      handleAutoUpdateChange(e) {
        this.$emit('update:autoUpdateEnabled', e.target.checked);
        this.$emit('apply-settings');
      },
      handleConcurrencyChange(e) {
        this.$emit('update:maxConcurrent', parseInt(e.target.value, 10));
        this.$emit('apply-settings');
      },
      handleApiModeChange(e) {
        const selectedMode = e.target.value;
        this.$emit('update:apiMode', selectedMode);
        this.$emit('apply-api-mode', selectedMode);
      }
    },
    template: `
      <div class="space-y-6">
        <section class="s-card p-6 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 class="section-title">Application settings</h3>
              <p class="section-subtitle">Review runtime configuration and update status.</p>
            </div>
            <div class="flex items-center gap-2">
              <button
                type="button"
                class="rounded-full border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 hover:border-slate-400 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-500"
                @click="$emit('check-updates')"
              >
                Check for updates
              </button>
              <button
                v-if="updateReady"
                type="button"
                class="rounded-full bg-emerald-500 px-3 py-1.5 text-xs font-medium text-white shadow hover:bg-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                @click="$emit('install-update')"
              >
                Install update
              </button>
            </div>
          </div>

          <div class="grid gap-6 lg:grid-cols-2">
            <!-- Version Info -->
            <div class="rounded-2xl border border-slate-200 bg-white/70 p-4 space-y-3">
              <h4 class="text-sm font-semibold text-slate-700">Version</h4>
              <dl class="space-y-2 text-sm">
                <div class="flex justify-between">
                  <dt class="text-slate-600">Current version</dt>
                  <dd class="font-semibold text-slate-900">{{ appVersion || 'Unknown' }}</dd>
                </div>
                <div v-if="buildType" class="flex justify-between items-center">
                  <dt class="text-slate-600">Build type</dt>
                  <dd>
                    <badge :variant="buildTypeVariant">{{ buildType }}</badge>
                  </dd>
                </div>
                <div v-if="buildId" class="flex justify-between">
                  <dt class="text-slate-600">Build ID</dt>
                  <dd class="font-mono text-xs text-slate-500">{{ buildId }}</dd>
                </div>
                <div v-if="apiBaseUrl" class="flex justify-between">
                  <dt class="text-slate-600">API</dt>
                  <dd class="font-mono text-xs text-slate-500 truncate max-w-[200px]" :title="apiBaseUrl">{{ apiBaseUrl }}</dd>
                </div>
                <div v-if="updateInfo">
                  <dt class="text-slate-600">Latest available</dt>
                  <dd class="font-semibold text-slate-900">{{ updateInfo.latestVersion }}</dd>
                </div>
              </dl>
              <div class="pt-3 border-t border-slate-200 space-y-2">
                <label class="text-xs font-semibold uppercase tracking-wide text-slate-500">API environment</label>
                <select
                  class="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-300"
                  :value="apiMode || 'production'"
                  @change="handleApiModeChange"
                >
                  <option value="production">Production (api.ipto.ai)</option>
                  <option value="staging">Staging (dev-api.ipto.ai)</option>
                  <option value="local">Local (https://localhost:8000)</option>
                </select>
                <p class="text-xs text-slate-500">
                  Switching environments changes the backend for auth, telemetry, and billing.
                </p>
              </div>
              <p v-if="updateReady" class="text-sm text-emerald-600 font-medium">
                Update downloaded and ready to install.
              </p>
              <p v-else-if="!updateInfo" class="text-sm text-slate-500">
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
                <div class="flex items-center justify-between text-xs text-slate-500 mb-2">
                  <label for="concurrency-slider">Concurrency</label>
                  <span class="font-semibold text-slate-700">{{ maxConcurrent }}</span>
                </div>
                <input
                  id="concurrency-slider"
                  type="range"
                  min="1"
                  max="6"
                  class="w-full accent-slate-900"
                  :value="maxConcurrent"
                  @change="handleConcurrencyChange"
                />
              </div>

              <div class="flex items-center justify-between pt-2">
                <span class="text-sm text-slate-600">Processing</span>
                <button
                  type="button"
                  class="rounded-full border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 hover:border-slate-400 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-500"
                  :class="{ 'bg-slate-900 text-white border-slate-900': paused }"
                  @click="$emit('toggle-processing')"
                >
                  {{ paused ? 'Resume' : 'Pause' }}
                </button>
              </div>
            </div>

            <!-- Model Status -->
            <div class="rounded-2xl border border-slate-200 bg-white/70 p-4 space-y-4">
              <h4 class="text-sm font-semibold text-slate-700">Model status</h4>
              <div class="space-y-4 text-sm">
                <!-- LLM -->
                <div>
                  <div class="flex items-center justify-between mb-2">
                    <span class="font-medium text-slate-700">LLM</span>
                    <badge :variant="modelStatus.llm?.present ? 'success' : 'default'">
                      {{ modelStatus.llm?.present ? 'Available' : 'Missing' }}
                    </badge>
                  </div>
                  <progress-bar
                    v-if="modelProgress.llm"
                    :value="modelProgress.llm.percent || 0"
                    variant="default"
                    size="sm"
                  />
                </div>

                <!-- VLM -->
                <div>
                  <div class="flex items-center justify-between mb-2">
                    <span class="font-medium text-slate-700">VLM</span>
                    <badge :variant="modelStatus.vlm?.present ? 'success' : 'default'">
                      {{ modelStatus.vlm?.present ? 'Available' : 'Missing' }}
                    </badge>
                  </div>
                  <progress-bar
                    v-if="modelProgress.vlm"
                    :value="modelProgress.vlm.percent || 0"
                    variant="default"
                    size="sm"
                  />
                </div>
              </div>
            </div>

            <!-- Watched Folders -->
            <div class="rounded-2xl border border-slate-200 bg-white/70 p-4 space-y-3">
              <h4 class="text-sm font-semibold text-slate-700">Watched folders</h4>
              <ul v-if="watchedFolders.length" class="space-y-2 text-sm text-slate-600">
                <li
                  v-for="folder in watchedFolders"
                  :key="folder"
                  class="flex items-center justify-between gap-3"
                >
                  <span class="truncate" :title="folder">{{ folder }}</span>
                  <span class="chip flex-shrink-0">Watching</span>
                </li>
              </ul>
              <p v-else class="text-sm text-slate-500">
                No folders selected yet. Add folders from the Overview tab.
              </p>
            </div>
          </div>
        </section>
      </div>
    `
  };

  // Register globally
  global.SettingsTab = SettingsTab;

})(typeof window !== 'undefined' ? window : this);
