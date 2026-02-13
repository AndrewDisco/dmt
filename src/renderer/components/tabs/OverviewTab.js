/**
 * OverviewTab Component
 * Dashboard overview with metrics and file explorer
 */

(function(global) {
  'use strict';

  const OverviewTab = {
    name: 'OverviewTab',
    components: {
      'metric-card': global.MetricCard,
      'file-explorer': global.FileExplorer
    },
    props: {
      filesProcessed: {
        type: Number,
        default: 0
      },
      formattedProcessedSize: {
        type: String,
        default: '0 B'
      },
      estimatedValue: {
        type: String,
        default: '0'
      }
    },
    emits: ['folders-updated', 'show-toast', 'file-shared'],
    template: `
      <div class="space-y-6">
        <!-- Metrics Row -->
        <div class="flex gap-4">
          <metric-card
            class="flex-1"
            label="Files processed"
            :value="filesProcessed"
            variant="dark"
          />
          <metric-card
            class="flex-1"
            label="Total size"
            :value="formattedProcessedSize"
            variant="dark"
          />
          <metric-card
            class="flex-1"
            label="Projected value"
            :value="estimatedValue"
            prefix="$"
            variant="dark"
          />
        </div>

        <!-- File Explorer -->
        <div class="s-card">
          <file-explorer
            @folders-updated="$emit('folders-updated', $event)"
            @show-toast="$emit('show-toast', $event)"
            @file-shared="$emit('file-shared', $event)"
          />
        </div>
      </div>
    `
  };

  // Register globally
  global.OverviewTab = OverviewTab;

})(typeof window !== 'undefined' ? window : this);
