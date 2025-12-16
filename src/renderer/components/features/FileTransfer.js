/**
 * FileTransfer - WebRTC file transfer tab component
 *
 * Props:
 * - webrtcConnected: Boolean - Connection status
 * - activeShares: Array - Active file shares
 * - transfers: Array - Active transfers
 *
 * Events:
 * - show-toast: Show toast message
 * - refresh-shares: Refresh active shares
 */
const FileTransfer = {
  name: 'FileTransfer',
  props: {
    webrtcConnected: { type: Boolean, default: false },
    activeShares: { type: Array, default: () => [] },
    transfers: { type: Array, default: () => [] }
  },
  emits: ['show-toast', 'refresh-shares'],
  data() {
    return {
      selectedFile: null,
      shareKey: '',
      sharingFile: false,
      receivingFile: false,
      // Confirmation dialog
      showStopConfirm: false,
      shareToStop: null
    };
  },
  template: `
    <div class="space-y-6">
      <!-- Share/Receive Section -->
      <section class="s-card p-6 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 class="section-title">File Transfer</h3>
            <p class="section-subtitle">Share and receive files securely via WebRTC.</p>
          </div>
          <chip :variant="webrtcConnected ? 'success' : 'default'">
            {{ webrtcConnected ? 'Connected' : 'Disconnected' }}
          </chip>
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
                    <span class="text-xl">&#128193;</span>
                  </div>
                  <p class="text-sm font-medium text-slate-700">Click to select a file</p>
                  <p class="text-xs text-slate-600">Generate a secure share link</p>
                </div>
              </button>

              <div v-if="selectedFile" class="p-3 bg-blue-50 rounded-lg">
                <p class="text-sm font-medium text-blue-800">{{ selectedFile.name }}</p>
                <p class="text-xs text-blue-600">{{ formatFileSize(selectedFile.size) }}</p>
              </div>

              <base-button
                v-if="selectedFile"
                variant="primary"
                class="w-full"
                :loading="sharingFile"
                @click="shareSelectedFile"
              >
                {{ sharingFile ? 'Sharing...' : 'Share File' }}
              </base-button>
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

              <base-button
                variant="primary"
                class="w-full bg-blue-600 hover:bg-blue-700"
                :disabled="!shareKey || shareKey.length !== 16"
                :loading="receivingFile"
                @click="requestFileByKey"
              >
                {{ receivingFile ? 'Connecting...' : 'Request File' }}
              </base-button>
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
          <base-button variant="secondary" size="sm" @click="$emit('refresh-shares')">
            Refresh
          </base-button>
        </div>

        <div class="space-y-3">
          <div
            v-if="!activeShares.length"
            class="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center text-sm text-slate-600"
          >
            No active shares. Share a file to see it here.
          </div>

          <div
            v-for="share in activeShares"
            :key="share.hash"
            class="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white/80 px-4 py-3"
          >
            <div class="min-w-0 flex-1">
              <p class="text-sm font-medium text-slate-800">{{ share.fileName }}</p>
              <p class="text-xs text-slate-600">
                Key: {{ share.hash }} &bull; {{ formatFileSize(share.fileSize) }} &bull;
                {{ share.downloads }}/{{ share.maxDownloads }} downloads
              </p>
            </div>
            <div class="flex items-center gap-2">
              <base-button variant="secondary" size="sm" :aria-label="'Copy share key for ' + share.fileName" @click="copyShareKey(share.hash)">
                Copy Key
              </base-button>
              <base-button variant="danger" size="sm" :aria-label="'Stop sharing ' + share.fileName" @click="confirmStopSharing(share)">
                Stop
              </base-button>
            </div>
          </div>
        </div>
      </section>

      <!-- Stop Sharing Confirmation -->
      <confirm-dialog
        :show="showStopConfirm"
        title="Stop sharing?"
        :message="shareToStop ? 'This will stop sharing \\'' + shareToStop.fileName + '\\'. Anyone with the key will no longer be able to download it.' : ''"
        confirm-text="Stop Sharing"
        cancel-text="Cancel"
        variant="warning"
        @confirm="executeStopSharing"
        @cancel="cancelStopSharing"
      />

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
              <span class="text-xs text-slate-600">{{ Math.round(transfer.progress) }}%</span>
            </div>
            <progress-bar :value="transfer.progress" variant="info" />
            <p class="text-xs text-slate-600 mt-1">
              {{ transfer.type === 'send' ? 'Sending' : 'Receiving' }} &bull;
              {{ formatFileSize(transfer.transferredBytes) }} / {{ formatFileSize(transfer.totalBytes) }}
            </p>
          </div>
        </div>
      </section>
    </div>
  `,
  methods: {
    formatFileSize(bytes) {
      if (!bytes || bytes === 0) return '0 B';
      const k = 1024;
      const sizes = ['B', 'KB', 'MB', 'GB'];
      const i = Math.floor(Math.log(bytes) / Math.log(k));
      return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
    },

    async selectFileToShare() {
      try {
        const result = await window.electronAPI.selectFileToShare();
        if (result.success) {
          this.selectedFile = result.file;
        }
      } catch (error) {
        console.error('Error selecting file:', error);
        this.$emit('show-toast', 'Error selecting file');
      }
    },

    async shareSelectedFile() {
      if (!this.selectedFile) return;

      try {
        this.sharingFile = true;
        const result = await window.electronAPI.shareFile(this.selectedFile.path);

        if (result.success) {
          this.$emit('show-toast', `File shared! Key: ${result.hash}`);
          this.selectedFile = null;
          this.$emit('refresh-shares');
        } else {
          this.$emit('show-toast', 'Error sharing file: ' + result.error);
        }
      } catch (error) {
        console.error('Error sharing file:', error);
        this.$emit('show-toast', 'Error sharing file');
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
          this.$emit('show-toast', 'File request sent! Waiting for connection...');
          this.shareKey = '';
        } else {
          this.$emit('show-toast', 'Error requesting file: ' + result.error);
        }
      } catch (error) {
        console.error('Error requesting file:', error);
        this.$emit('show-toast', 'Error requesting file');
      } finally {
        this.receivingFile = false;
      }
    },

    async copyShareKey(hash) {
      try {
        await navigator.clipboard.writeText(hash);
        this.$emit('show-toast', 'Share key copied to clipboard!');
      } catch (error) {
        // Fallback for older browsers
        const textArea = document.createElement('textarea');
        textArea.value = hash;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
        this.$emit('show-toast', 'Share key copied to clipboard!');
      }
    },

    // Confirmation for stopping shares
    confirmStopSharing(share) {
      this.shareToStop = share;
      this.showStopConfirm = true;
    },

    cancelStopSharing() {
      this.showStopConfirm = false;
      this.shareToStop = null;
    },

    async executeStopSharing() {
      const hash = this.shareToStop?.hash;
      this.showStopConfirm = false;
      this.shareToStop = null;

      if (!hash) return;

      try {
        const result = await window.electronAPI.stopSharing(hash);
        if (result.success) {
          this.$emit('show-toast', 'Sharing stopped');
          this.$emit('refresh-shares');
        } else {
          this.$emit('show-toast', 'Error stopping share: ' + result.error);
        }
      } catch (error) {
        console.error('Error stopping share:', error);
        this.$emit('show-toast', 'Error stopping share');
      }
    }
  }
};

// Export for global registration
if (typeof window !== 'undefined') {
  window.FileTransfer = FileTransfer;
}
