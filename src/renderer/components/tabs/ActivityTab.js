/**
 * ActivityTab Component
 * Combined Activity feed and Telemetry view with sub-navigation
 */

(function(global) {
  'use strict';

  const ActivityTab = {
    name: 'ActivityTab',
    components: {
      'metric-card': global.MetricCard,
      'badge': global.Badge
    },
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
    emits: ['clear-logs', 'show-toast'],
    data() {
      return {
        // Sub-navigation
        activeSection: 'activity',

        // Telemetry state
        loading: false,
        deviceSummary: null,
        topFiles: [],
        claimStatus: null,
        insights: null,
        claimedDevices: [],
        error: null
      };
    },
    computed: {
      formattedTotalSize() {
        if (!this.deviceSummary?.total_size) return '0 B';
        return this.formatBytes(this.deviceSummary.total_size);
      },
      formattedEstimatedValue() {
        if (!this.deviceSummary?.estimated_value) return '0.00';
        return parseFloat(this.deviceSummary.estimated_value).toFixed(2);
      }
    },
    async mounted() {
      // Load telemetry data in background
      await this.loadTelemetryData();
    },
    watch: {
      isAuthenticated() {
        this.loadTelemetryData();
      },
      activeSection(newVal) {
        if (newVal === 'telemetry' && !this.deviceSummary && !this.loading) {
          this.loadTelemetryData();
        }
      }
    },
    methods: {
      // Activity log methods
      logAccent(type) {
        return window.formatters.getLogAccentClass(type);
      },
      logTone(type) {
        return window.formatters.getLogToneClass(type);
      },

      // Telemetry methods
      async loadTelemetryData() {
        this.loading = true;
        this.error = null;

        try {
          const [summaryResult, topFilesResult, claimResult] = await Promise.all([
            window.electronAPI.getTelemetryDeviceSummary(),
            window.electronAPI.getTelemetryTopFiles({ limit: 20 }),
            window.electronAPI.getTelemetryClaimStatus()
          ]);

          if (summaryResult.success) {
            this.deviceSummary = summaryResult.data;
          }

          if (topFilesResult.success) {
            this.topFiles = topFilesResult.data?.files || [];
          }

          if (claimResult.success) {
            this.claimStatus = claimResult.data;
          }

          if (this.isAuthenticated) {
            const [insightsResult, devicesResult] = await Promise.all([
              window.electronAPI.getTelemetryInsights(),
              window.electronAPI.getClaimedDevices()
            ]);

            if (insightsResult.success) {
              this.insights = insightsResult.data;
            }

            if (devicesResult.success) {
              this.claimedDevices = devicesResult.data?.devices || [];
            }
          }
        } catch (err) {
          this.error = err.message || 'Failed to load telemetry data';
        } finally {
          this.loading = false;
        }
      },

      async claimDevice() {
        try {
          const result = await window.electronAPI.claimDevice();
          if (result.success) {
            this.$emit('show-toast', {
              type: 'success',
              message: 'Device claimed successfully!'
            });
            await this.loadTelemetryData();
          } else {
            this.$emit('show-toast', {
              type: 'error',
              message: result.error || 'Failed to claim device'
            });
          }
        } catch (err) {
          this.$emit('show-toast', {
            type: 'error',
            message: 'Failed to claim device'
          });
        }
      },

      async flushBatch() {
        try {
          const result = await window.electronAPI.flushTelemetryBatch();
          if (result.success) {
            this.$emit('show-toast', {
              type: 'success',
              message: `Synced ${result.data?.files_synced || 0} files`
            });
          }
        } catch (err) {
          this.$emit('show-toast', {
            type: 'error',
            message: 'Failed to sync telemetry'
          });
        }
      },

      formatBytes(bytes) {
        if (!bytes || bytes === 0) return '0 B';
        const units = ['B', 'KB', 'MB', 'GB', 'TB'];
        const k = 1024;
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + units[i];
      },

      getQualityBadgeVariant(tier) {
        const variants = {
          platinum: 'success',
          gold: 'warning',
          silver: 'info',
          bronze: 'default'
        };
        return variants[tier?.toLowerCase()] || 'default';
      },

      truncatePath(filePath, maxLength = 40) {
        if (!filePath || filePath.length <= maxLength) return filePath;
        const parts = filePath.split('/');
        const fileName = parts.pop();
        if (fileName.length > maxLength) {
          return '...' + fileName.slice(-maxLength);
        }
        return '.../' + fileName;
      }
    },
    template: `
      <div class="space-y-6">
        <!-- Sub-Navigation Pills -->
        <div class="s-card p-2">
          <div class="flex gap-1" role="tablist">
            <button
              type="button"
              class="flex-1 rounded-lg px-4 py-2 text-sm font-medium transition"
              :class="activeSection === 'activity' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'"
              @click="activeSection = 'activity'"
              role="tab"
              :aria-selected="activeSection === 'activity'"
            >
              Activity Log
            </button>
            <button
              type="button"
              class="flex-1 rounded-lg px-4 py-2 text-sm font-medium transition"
              :class="activeSection === 'telemetry' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'"
              @click="activeSection = 'telemetry'"
              role="tab"
              :aria-selected="activeSection === 'telemetry'"
            >
              Telemetry
            </button>
          </div>
        </div>

        <!-- Activity Log Section -->
        <section v-show="activeSection === 'activity'" class="s-card p-6 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 class="section-title">Activity feed</h3>
              <p class="section-subtitle">Latest events from the orchestrator.</p>
            </div>
            <button
              type="button"
              class="rounded-full border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 hover:border-slate-400 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-500"
              @click="$emit('clear-logs')"
              :disabled="!logs.length"
              aria-label="Clear activity log"
            >
              Clear log
            </button>
          </div>

          <div
            class="max-h-[460px] overflow-y-auto space-y-3 pr-2 scrollbar-thin scrollbar-thumb-slate-300 scrollbar-track-transparent"
            role="log"
            aria-live="polite"
            aria-label="Activity feed"
          >
            <div
              v-if="!logs.length"
              class="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center text-sm text-slate-500"
            >
              Everything is quiet for now. New activity will appear here.
            </div>

            <article
              v-for="log in logs"
              :key="log.id"
              class="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white/80 px-4 py-3"
            >
              <span
                class="mt-1.5 h-2.5 w-2.5 flex-shrink-0 rounded-full"
                :class="logAccent(log.type)"
                aria-hidden="true"
              ></span>
              <div class="min-w-0 flex-1">
                <div class="flex items-center justify-between text-xs text-slate-500">
                  <time>{{ log.time }}</time>
                  <span :class="logTone(log.type)">{{ log.type }}</span>
                </div>
                <p class="mt-1 text-sm text-slate-700">{{ log.message }}</p>
              </div>
            </article>
          </div>
        </section>

        <!-- Telemetry Section -->
        <section v-show="activeSection === 'telemetry'" class="s-card p-6">
          <div class="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div>
              <h3 class="section-title">Telemetry</h3>
              <p class="section-subtitle">View your device's file processing statistics.</p>
            </div>
            <div class="flex gap-2">
              <button
                type="button"
                class="rounded-full border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 hover:border-slate-400 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-500"
                @click="flushBatch"
              >
                Sync Now
              </button>
              <button
                type="button"
                class="rounded-full border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 hover:border-slate-400 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-500"
                @click="loadTelemetryData"
              >
                Refresh
              </button>
            </div>
          </div>

          <!-- Loading State -->
          <div v-if="loading" class="flex items-center justify-center py-12">
            <div class="animate-spin h-8 w-8 border-2 border-slate-900 border-t-transparent rounded-full"></div>
          </div>

          <!-- Error State -->
          <div v-else-if="error" class="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-700">
            {{ error }}
          </div>

          <div v-else class="space-y-6">
            <!-- Summary Cards -->
            <div class="flex gap-4">
              <metric-card
                class="flex-1"
                label="Total files"
                :value="deviceSummary?.total_files || 0"
                variant="dark"
              />
              <metric-card
                class="flex-1"
                label="Total size"
                :value="formattedTotalSize"
                variant="dark"
              />
              <metric-card
                class="flex-1"
                label="Estimated value"
                :value="formattedEstimatedValue"
                prefix="$"
                variant="dark"
              />
            </div>

            <!-- Quality Tier Breakdown -->
            <div class="grid gap-4 lg:grid-cols-2">
              <div class="rounded-2xl border border-slate-200 bg-white/70 p-4 space-y-3">
                <h4 class="text-sm font-semibold text-slate-700">Quality Distribution</h4>
                <div class="grid grid-cols-2 gap-3">
                  <div class="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
                    <span class="flex items-center gap-2">
                      <badge variant="success">Platinum</badge>
                    </span>
                    <span class="font-semibold text-slate-900">{{ deviceSummary?.quality_breakdown?.platinum || 0 }}</span>
                  </div>
                  <div class="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
                    <span class="flex items-center gap-2">
                      <badge variant="warning">Gold</badge>
                    </span>
                    <span class="font-semibold text-slate-900">{{ deviceSummary?.quality_breakdown?.gold || 0 }}</span>
                  </div>
                  <div class="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
                    <span class="flex items-center gap-2">
                      <badge variant="info">Silver</badge>
                    </span>
                    <span class="font-semibold text-slate-900">{{ deviceSummary?.quality_breakdown?.silver || 0 }}</span>
                  </div>
                  <div class="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
                    <span class="flex items-center gap-2">
                      <badge variant="default">Bronze</badge>
                    </span>
                    <span class="font-semibold text-slate-900">{{ deviceSummary?.quality_breakdown?.bronze || 0 }}</span>
                  </div>
                </div>
              </div>

              <!-- Claim Status -->
              <div class="rounded-2xl border border-slate-200 bg-white/70 p-4 space-y-3">
                <h4 class="text-sm font-semibold text-slate-700">Device Claim Status</h4>
                <div v-if="claimStatus?.is_claimed" class="space-y-2">
                  <div class="flex items-center gap-2 text-emerald-600">
                    <span class="text-lg">✓</span>
                    <span class="text-sm font-medium">Device claimed</span>
                  </div>
                  <p class="text-xs text-slate-500">
                    This device is linked to your account. Telemetry data contributes to your portfolio.
                  </p>
                </div>
                <div v-else class="space-y-3">
                  <p class="text-sm text-slate-600">
                    Claim this device to link telemetry to your account.
                  </p>
                  <button
                    v-if="isAuthenticated"
                    type="button"
                    class="w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900"
                    @click="claimDevice"
                  >
                    Claim Device
                  </button>
                  <p v-else class="text-xs text-slate-500">
                    Sign in to claim this device.
                  </p>
                </div>
              </div>
            </div>

            <!-- Top Files -->
            <div class="rounded-2xl border border-slate-200 bg-white/70 p-4 space-y-3">
              <h4 class="text-sm font-semibold text-slate-700">Top Valuable Files</h4>
              <div v-if="topFiles.length > 0" class="overflow-x-auto">
                <table class="w-full text-sm">
                  <thead>
                    <tr class="border-b border-slate-200">
                      <th class="text-left py-2 px-2 font-medium text-slate-600">File</th>
                      <th class="text-left py-2 px-2 font-medium text-slate-600">Type</th>
                      <th class="text-left py-2 px-2 font-medium text-slate-600">Quality</th>
                      <th class="text-right py-2 px-2 font-medium text-slate-600">Value</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="file in topFiles" :key="file.file_hash" class="border-b border-slate-100 last:border-0">
                      <td class="py-2 px-2">
                        <span class="font-mono text-xs text-slate-700" :title="file.file_name">
                          {{ truncatePath(file.file_name, 30) }}
                        </span>
                      </td>
                      <td class="py-2 px-2 text-slate-600">{{ file.media_type || '-' }}</td>
                      <td class="py-2 px-2">
                        <badge :variant="getQualityBadgeVariant(file.quality_tier)">
                          {{ file.quality_tier || 'Unknown' }}
                        </badge>
                      </td>
                      <td class="py-2 px-2 text-right font-medium text-slate-900">
                        {{ '$' + parseFloat(file.estimated_value || 0).toFixed(2) }}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p v-else class="text-sm text-slate-500 text-center py-4">
                No files processed yet. Add folders to start processing.
              </p>
            </div>

            <!-- Authenticated-only: Insights and Claimed Devices -->
            <div v-if="isAuthenticated && (insights || claimedDevices.length > 0)" class="grid gap-4 lg:grid-cols-2">
              <!-- Insights -->
              <div v-if="insights" class="rounded-2xl border border-slate-200 bg-white/70 p-4 space-y-3">
                <h4 class="text-sm font-semibold text-slate-700">Portfolio Insights</h4>
                <dl class="space-y-2 text-sm">
                  <div class="flex justify-between">
                    <dt class="text-slate-600">Total portfolio value</dt>
                    <dd class="font-semibold text-slate-900">\${{ parseFloat(insights.total_value || 0).toFixed(2) }}</dd>
                  </div>
                  <div class="flex justify-between">
                    <dt class="text-slate-600">Files across devices</dt>
                    <dd class="font-semibold text-slate-900">{{ insights.total_files || 0 }}</dd>
                  </div>
                  <div class="flex justify-between">
                    <dt class="text-slate-600">Devices claimed</dt>
                    <dd class="font-semibold text-slate-900">{{ insights.device_count || 0 }}</dd>
                  </div>
                </dl>
              </div>

              <!-- Claimed Devices -->
              <div v-if="claimedDevices.length > 0" class="rounded-2xl border border-slate-200 bg-white/70 p-4 space-y-3">
                <h4 class="text-sm font-semibold text-slate-700">Claimed Devices</h4>
                <ul class="space-y-2">
                  <li v-for="device in claimedDevices" :key="device.hardware_id" class="flex items-center justify-between text-sm">
                    <span class="text-slate-700 font-mono text-xs truncate max-w-[150px]" :title="device.hardware_id">
                      {{ device.hardware_id?.slice(0, 12) }}...
                    </span>
                    <span class="text-slate-500">{{ device.file_count || 0 }} files</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>
      </div>
    `
  };

  // Register globally
  global.ActivityTab = ActivityTab;

})(typeof window !== 'undefined' ? window : this);
