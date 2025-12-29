/**
 * TransferTab Component
 * File transfer via WebRTC
 */

(function(global) {
  'use strict';

  const TransferTab = {
    name: 'TransferTab',
    components: {
      'progress-bar': global.ProgressBar,
      'confirm-dialog': global.ConfirmDialog
    },
    props: {
      webrtcConnected: {
        type: Boolean,
        default: false
      },
      activeShares: {
        type: Array,
        default: () => []
      },
      transfers: {
        type: Array,
        default: () => []
      }
    },
    emits: ['select-file', 'share-file', 'request-file', 'refresh-shares', 'copy-key', 'stop-sharing', 'show-toast'],
    data() {
      return {
        selectedFile: null,
        shareKey: '',
        sharingFile: false,
        receivingFile: false,
        showStopConfirm: false,
        stopShareHash: null
      };
    },
    methods: {
      formatFileSize(bytes) {
        return window.formatters.formatFileSize(bytes);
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
      confirmStopSharing(hash) {
        this.stopShareHash = hash;
        this.showStopConfirm = true;
      },
      async stopSharing() {
        if (!this.stopShareHash) return;

        try {
          const result = await window.electronAPI.stopSharing(this.stopShareHash);
          if (result.success) {
            this.$emit('show-toast', 'Sharing stopped');
            this.$emit('refresh-shares');
          } else {
            this.$emit('show-toast', 'Error stopping share: ' + result.error);
          }
        } catch (error) {
          console.error('Error stopping share:', error);
          this.$emit('show-toast', 'Error stopping share');
        } finally {
          this.showStopConfirm = false;
          this.stopShareHash = null;
        }
      }
    },
    template: `
      <div class="space-y-6">
        <!-- Main Transfer Section -->
        <section class="s-card p-6 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 class="section-title">File Transfer</h3>
              <p class="section-subtitle">Share and receive files securely via WebRTC.</p>
            </div>
            <div class="flex items-center gap-2">
              <span
                :class="['chip', webrtcConnected ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600']"
                role="status"
              >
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
                  class="w-full rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/70 p-6 text-center transition hover:border-slate-400 hover:bg-slate-100/70 focus:outline-none focus:ring-2 focus:ring-slate-500"
                  @click="selectFileToShare"
                  aria-label="Select a file to share"
                >
                  <div class="space-y-2">
                    <div class="mx-auto h-12 w-12 rounded-full bg-slate-200 flex items-center justify-center">
                      <span class="text-xl" aria-hidden="true">📁</span>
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
                  class="w-full rounded-full bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  @click="shareSelectedFile"
                  :disabled="sharingFile"
                >
                  <span v-if="sharingFile" class="inline-flex items-center gap-2">
                    <span class="animate-spin h-4 w-4 border-2 border-current border-t-transparent rounded-full"></span>
                    Sharing...
                  </span>
                  <span v-else>Share File</span>
                </button>
              </div>
            </div>

            <!-- Receive File Section -->
            <div class="rounded-2xl border border-slate-200 bg-white/70 p-4 space-y-4">
              <h4 class="text-sm font-semibold text-slate-700">Receive a File</h4>
              <div class="space-y-3">
                <div>
                  <label for="share-key" class="block text-xs font-medium text-slate-700 mb-2">
                    Enter Share Key
                  </label>
                  <input
                    id="share-key"
                    type="text"
                    v-model="shareKey"
                    placeholder="Enter 16-character share key"
                    class="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                    maxlength="16"
                    autocomplete="off"
                  />
                </div>

                <button
                  type="button"
                  class="w-full rounded-full bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  @click="requestFileByKey"
                  :disabled="!shareKey || shareKey.length !== 16 || receivingFile"
                >
                  <span v-if="receivingFile" class="inline-flex items-center gap-2">
                    <span class="animate-spin h-4 w-4 border-2 border-current border-t-transparent rounded-full"></span>
                    Connecting...
                  </span>
                  <span v-else>Request File</span>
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
              class="rounded-full border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 hover:border-slate-400 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-500"
              @click="$emit('refresh-shares')"
              aria-label="Refresh active shares"
            >
              Refresh
            </button>
          </div>

          <div class="space-y-3">
            <div
              v-if="!activeShares.length"
              class="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center text-sm text-slate-500"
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
                <p class="text-xs text-slate-500">
                  Key: <code class="font-mono">{{ share.hash }}</code> ·
                  {{ formatFileSize(share.fileSize) }} ·
                  {{ share.downloads }}/{{ share.maxDownloads }} downloads
                </p>
              </div>
              <div class="flex items-center gap-2">
                <button
                  type="button"
                  class="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-500"
                  @click="copyShareKey(share.hash)"
                  aria-label="Copy share key"
                >
                  Copy Key
                </button>
                <button
                  type="button"
                  class="rounded-full bg-red-100 px-3 py-1 text-xs font-medium text-red-600 hover:bg-red-200 focus:outline-none focus:ring-2 focus:ring-red-500"
                  @click="confirmStopSharing(share.hash)"
                  aria-label="Stop sharing"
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
              <progress-bar
                :value="transfer.progress"
                variant="accent"
                size="md"
              />
              <p class="text-xs text-slate-500 mt-1">
                {{ transfer.type === 'send' ? 'Sending' : 'Receiving' }} ·
                {{ formatFileSize(transfer.transferredBytes) }} / {{ formatFileSize(transfer.totalBytes) }}
              </p>
            </div>
          </div>
        </section>

        <!-- Stop Sharing Confirmation -->
        <confirm-dialog
          :show="showStopConfirm"
          title="Stop Sharing?"
          message="This will immediately stop sharing this file. Anyone currently downloading will be disconnected."
          confirm-text="Stop Sharing"
          variant="danger"
          @confirm="stopSharing"
          @cancel="showStopConfirm = false"
        />
      </div>
    `
  };

  // Register globally
  global.TransferTab = TransferTab;

})(typeof window !== 'undefined' ? window : this);
