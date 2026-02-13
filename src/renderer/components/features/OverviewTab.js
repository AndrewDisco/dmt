/**
 * OverviewTab - Overview dashboard tab
 *
 * Props:
 * - filesProcessed: Number
 * - totalProcessedSize: Number
 * - estimatedValue: String
 *
 * Events:
 * - folders-updated: Folder list updated
 * - show-toast: Show toast message
 * - file-shared: File was shared
 */
const OverviewTab = {
  name: 'OverviewTab',
  components: {
    'file-explorer': window.FileExplorer,
    'base-button': window.BaseButton,
    'base-modal': window.BaseModal,
    'base-card': window.BaseCard,
    'badge': window.Badge,
    'confirm-dialog': window.ConfirmDialog
  },
  props: {
    filesProcessed: { type: Number, default: 0 },
    totalProcessedSize: { type: Number, default: 0 },
    estimatedValue: { type: String, default: '0' }
  },
  emits: ['folders-updated', 'show-toast', 'file-shared'],
  template: `
    <div class="space-y-6">
      <!-- Stats Cards -->
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div class="s-card s-card--dark p-4 text-center">
          <div class="space-y-1">
            <p class="text-xs uppercase tracking-wide text-white/70">Files processed</p>
            <p class="text-2xl font-semibold text-white">{{ filesProcessed }}</p>
          </div>
        </div>
        <div class="s-card s-card--dark p-4 text-center">
          <div class="space-y-1">
            <p class="text-xs uppercase tracking-wide text-white/70">Total size</p>
            <p class="text-2xl font-semibold text-white">{{ formattedSize }}</p>
          </div>
        </div>
        <div class="s-card s-card--dark p-4 text-center">
          <div class="space-y-1">
            <p class="text-xs uppercase tracking-wide text-white/70">Projected value</p>
            <p class="text-2xl font-semibold text-white">\${{ estimatedValue }}</p>
          </div>
        </div>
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
  `,
  computed: {
    formattedSize() {
      return this.formatBytes(this.totalProcessedSize);
    }
  },
  methods: {
    formatBytes(bytes) {
      if (!bytes || bytes <= 0) return '0 B';
      const units = ['B', 'KB', 'MB', 'GB', 'TB'];
      const exponent = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
      const value = bytes / Math.pow(1024, exponent);
      return `${value.toFixed(value >= 100 || exponent === 0 ? 0 : 2)} ${units[exponent]}`;
    }
  }
};

// Export for global registration
if (typeof window !== 'undefined') {
  window.OverviewTab = OverviewTab;
}
