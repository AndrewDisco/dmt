/**
<<<<<<< HEAD
 * FileExplorer Vue component
 * Manages watched folders and file browsing
 */
const FileExplorer = {
  name: 'FileExplorer',
  template: `
    <section class="flex min-h-[400px] max-h-[600px] flex-col gap-6">
      <!-- Header -->
      <header class="flex flex-col gap-1 border-b border-slate-200 pb-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 class="text-lg font-semibold text-slate-900">Library</h3>
            <p class="text-sm text-slate-600">Manage watched folders and drill into processed files.</p>
          </div>
          <div class="flex items-center gap-2">
            <base-button variant="primary" aria-label="Add a new folder to watch" @click="selectFolder">
              <span class="text-base mr-1" aria-hidden="true">+</span>
              Add folder
            </base-button>
            <base-button
              v-if="currentPath"
              variant="secondary"
              aria-label="Refresh current folder"
              @click="refreshCurrentFolder"
            >
              Refresh
            </base-button>
          </div>
        </div>
      </header>

      <!-- Main Content -->
      <div class="grid flex-1 gap-4 grid-cols-1 lg:grid-cols-[18rem,1fr]">
        <!-- Folder Sidebar -->
        <aside class="flex min-h-0 flex-col rounded-2xl border border-slate-200 bg-white/60 p-4">
          <div class="flex items-center justify-between px-1 text-xs uppercase tracking-wide text-slate-600">
            <span>Watched folders</span>
            <span class="font-semibold text-slate-500">{{ folders.length }}</span>
          </div>
          <div class="mt-3 flex-1 space-y-2 overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-slate-300 scrollbar-track-transparent">
            <!-- Empty State -->
            <div
              v-if="!folders.length"
              class="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-6 text-center text-sm text-slate-700"
            >
              <p>No folders yet.</p>
              <p class="mt-1">Click <strong>Add folder</strong> above to begin.</p>
            </div>

            <!-- Folder List -->
            <div
              v-for="folder in folders"
              :key="folder"
              class="group rounded-2xl border border-transparent bg-white/70 transition hover:border-slate-200"
            >
              <div
                role="button"
                tabindex="0"
                :aria-pressed="currentPath === folder"
                :aria-label="'Navigate to folder ' + getFolderName(folder)"
                class="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left focus:outline-none focus:ring-2 focus:ring-slate-500"
                :class="{ 'border-slate-900/20 bg-slate-900/5': currentPath === folder }"
                @click="navigateToFolder(folder)"
                @keydown.enter.prevent="navigateToFolder(folder)"
                @keydown.space.prevent="navigateToFolder(folder)"
              >
                <span class="text-lg" aria-hidden="true">&#128193;</span>
                <div class="min-w-0 flex-1">
                  <div class="truncate text-sm font-medium text-slate-800" :title="getFolderName(folder)">
                    {{ getFolderName(folder) }}
                  </div>
                  <div class="truncate text-xs text-slate-600" :title="folder">{{ folder }}</div>
                </div>
                <button
                  type="button"
                  class="rounded px-2 py-1 text-xs font-medium text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 focus:outline-none focus:ring-2 focus:ring-rose-500"
                  :aria-label="'Remove folder ' + getFolderName(folder)"
                  @click.stop="confirmRemoveFolder(folder)"
                >
                  Remove
                </button>
              </div>
              <div v-if="getSubfolders(folder).length" class="ml-8 pb-3">
                <button
                  v-for="subfolder in getSubfolders(folder)"
                  :key="subfolder.path"
                  type="button"
                  class="block w-full truncate py-1 text-left text-xs text-slate-500 transition hover:text-slate-900"
                  @click="navigateToFolder(subfolder.path)"
                >
                  &#8627; {{ subfolder.name }}
                </button>
              </div>
            </div>
          </div>
        </aside>

        <!-- File List -->
        <section class="flex min-h-0 flex-col rounded-2xl border border-slate-200 bg-white/70">
          <header class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
            <div class="min-w-0">
              <p class="text-xs uppercase tracking-wide text-slate-600">Active path</p>
              <p class="truncate text-sm font-medium text-slate-800" :title="currentPath || 'Select a folder to explore'">
                {{ currentPath || 'Select a folder from the left to explore files' }}
              </p>
            </div>
            <base-button
              variant="secondary"
              size="sm"
              :disabled="isAtRoot"
              aria-label="Navigate to parent folder"
              @click="goUp"
            >
              <span class="text-base mr-1" aria-hidden="true">&#8593;</span>
              Up
            </base-button>
          </header>

          <div class="relative flex-1 min-h-0">
            <!-- Loading State -->
            <div v-if="isLoadingFolder" class="space-y-3 p-4">
              <div v-for="n in 8" :key="n" class="skeleton h-10"></div>
            </div>

            <!-- File List -->
            <div v-else class="h-full overflow-y-auto scrollbar-thin scrollbar-thumb-slate-300 scrollbar-track-transparent">
              <div class="divide-y divide-slate-100">
                <!-- Back Button -->
                <button
                  v-if="!isAtRoot && currentPath"
                  type="button"
                  @click="goUp"
                  class="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-medium text-slate-600 transition hover:bg-slate-100"
                >
                  <span class="text-lg">&#8630;</span>
                  Back to parent
                </button>

                <!-- Empty State -->
                <div v-if="!currentItems.length" class="p-8 text-center text-sm text-slate-600">
                  Choose a folder to load its files or use the buttons above to add one.
                </div>

                <!-- File/Folder Items -->
                <article
                  v-for="item in currentItems"
                  :key="item.path"
                  class="flex items-center justify-between gap-3 px-4 py-3 transition hover:bg-slate-50"
                >
                  <div
                    class="flex min-w-0 items-center gap-3 cursor-pointer"
                    @click="item.type === 'folder' ? navigateToFolder(item.path) : null"
                  >
                    <span class="text-xl">{{ item.type === 'folder' ? '&#128193;' : '&#128196;' }}</span>
                    <div class="min-w-0 flex-1">
                      <p
                        class="break-words text-sm font-medium text-slate-800 leading-tight"
                        :title="item.name"
                        style="word-break: break-word; hyphens: auto;"
                      >
                        {{ item.name }}
                      </p>
                      <p v-if="item.type === 'file'" class="text-xs text-slate-600">
                        {{ formatFileSize(item.size) }}
                      </p>
                    </div>
                  </div>

                  <div v-if="item.type === 'file'" class="flex items-center gap-2">
                    <base-button
                      variant="secondary"
                      size="sm"
                      :loading="loadingMetadataPath === item.path"
                      :aria-label="'View info for ' + item.name"
                      @click.stop="showFileMetadata(item.path)"
                    >
                      Info
                    </base-button>
                    <base-button
                      variant="primary"
                      size="sm"
                      class="bg-blue-500 hover:bg-blue-600"
                      :loading="sendingFilePath === item.path"
                      :aria-label="'Share ' + item.name"
                      @click.stop="sendFileFromExplorer(item.path, item.name)"
                    >
                      Send
                    </base-button>
                    <base-button
                      v-if="isDocumentOrImage(item.name)"
                      variant="primary"
                      size="sm"
                      class="bg-amber-500 hover:bg-amber-600"
                      :aria-label="'Annotate ' + item.name"
                      @click.stop="openAnnotationModal(item.path)"
                    >
                      Annotate
                    </base-button>
                  </div>
                </article>
              </div>
            </div>
          </div>
        </section>
      </div>

      <!-- Annotation Modal -->
      <base-modal
        :show="showAnnotationModal"
        title="Add annotation"
        :subtitle="currentAnnotationPath"
        size="xl"
        @close="closeAnnotationModal"
      >
        <textarea
          v-model="annotationText"
          class="h-32 w-full rounded-2xl border border-slate-300 bg-white/70 p-3 text-sm text-slate-700 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
          placeholder="Enter your annotation here..."
        ></textarea>
        <template #footer>
          <base-button variant="secondary" :disabled="savingAnnotation" @click="closeAnnotationModal">Cancel</base-button>
          <base-button variant="primary" :loading="savingAnnotation" @click="saveAnnotation">Save annotation</base-button>
        </template>
      </base-modal>

      <!-- Confirmation Dialog -->
      <confirm-dialog
        :show="showRemoveConfirm"
        title="Remove folder?"
        :message="'This will stop watching \\'' + getFolderName(folderToRemove) + '\\'. Files will not be deleted.'"
        confirm-text="Remove"
        cancel-text="Cancel"
        variant="danger"
        @confirm="executeRemoveFolder"
        @cancel="cancelRemoveFolder"
      />

      <!-- File Metadata Modal -->
      <base-modal
        :show="showFileMetadataModal"
        title="File metadata"
        size="xl"
        @close="closeFileMetadataModal"
      >
        <div v-if="currentFileMetadata" class="grid gap-3 text-sm text-slate-600">
          <div>
            <p class="text-xs uppercase text-slate-400">Name</p>
            <p class="truncate font-medium text-slate-800">{{ currentFileMetadata.name }}</p>
          </div>
          <div>
            <p class="text-xs uppercase text-slate-400">Path</p>
            <p class="truncate font-medium text-slate-800">{{ currentFileMetadata.path }}</p>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <p class="text-xs uppercase text-slate-400">Size</p>
              <p class="font-medium text-slate-800">{{ formatFileSize(currentFileMetadata.size) }}</p>
            </div>
            <div>
              <p class="text-xs uppercase text-slate-400">Type</p>
              <p class="font-medium text-slate-800">{{ currentFileMetadata.fileType }}</p>
            </div>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <p class="text-xs uppercase text-slate-400">Created</p>
              <p class="font-medium text-slate-800">{{ formatDate(currentFileMetadata.created) }}</p>
            </div>
            <div>
              <p class="text-xs uppercase text-slate-400">Modified</p>
              <p class="font-medium text-slate-800">{{ formatDate(currentFileMetadata.modified) }}</p>
            </div>
          </div>
          <div>
            <p class="text-xs uppercase text-slate-400">Processing status</p>
            <badge
              :variant="getStatusVariant(currentFileMetadata.processingStatus)"
            >
              {{ currentFileMetadata.processingStatus }}
            </badge>
          </div>
          <div v-if="currentFileMetadata.qualityScore">
            <p class="text-xs uppercase text-slate-400">Quality score</p>
            <p class="font-medium text-slate-800">{{ (currentFileMetadata.qualityScore * 100).toFixed(2) }}%</p>
          </div>
          <div v-if="currentFileMetadata.annotations">
            <p class="text-xs uppercase text-slate-400">Annotations</p>
            <p class="text-slate-700">{{ currentFileMetadata.annotations }}</p>
          </div>
        </div>
        <template #footer>
          <base-button variant="primary" @click="closeFileMetadataModal">Close</base-button>
        </template>
      </base-modal>
    </section>
  `,
  emits: ['folders-updated', 'show-toast', 'file-shared'],
  data() {
    return {
      folders: [],
      folderContents: {},
      currentPath: '',
      currentItems: [],
      showAnnotationModal: false,
      currentAnnotationPath: '',
      annotationText: '',
      showFileMetadataModal: false,
      currentFileMetadata: null,
      isLoadingFolder: false,
      // Loading states for individual operations
      loadingMetadataPath: '',
      sendingFilePath: '',
      savingAnnotation: false,
      // Confirmation dialog state
      showRemoveConfirm: false,
      folderToRemove: ''
    };
  },
  computed: {
    isAtRoot() {
      return this.currentPath === '';
    }
  },
  async mounted() {
    const config = await window.electronAPI.loadConfig();
    this.folders = config.selectedFolders || [];
    this.ensureInitialSelection();
  },
  methods: {
    // Formatters
    formatFileSize(bytes) {
      if (bytes === 0) return '0 Bytes';
      const k = 1024;
      const sizes = ['Bytes', 'KB', 'MB', 'GB'];
      const i = Math.floor(Math.log(bytes) / Math.log(k));
      return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    },

    formatDate(dateString) {
      if (!dateString) return 'N/A';
      const date = new Date(dateString);
      return date.toLocaleString();
    },

    getFolderName(folderPath) {
      return folderPath.split('/').pop();
    },

    getStatusVariant(status) {
      const variants = {
        completed: 'success',
        processing: 'warning',
        failed: 'danger',
        pending: 'default'
      };
      return variants[status] || 'default';
    },

    // Events
    notifyFoldersUpdated() {
      this.$emit('folders-updated', [...this.folders]);
    },

    ensureInitialSelection() {
      if (!this.currentPath && this.folders.length > 0) {
        const firstFolder = this.folders[0];
        this.currentPath = firstFolder;
        this.loadFolderContents(firstFolder);
      }
      this.notifyFoldersUpdated();
    },

    // Folder operations
    async selectFolder() {
      try {
        const result = await window.electronAPI.selectFolder();
        if (result.success) {
          const config = await window.electronAPI.loadConfig();
          this.folders = config.selectedFolders || [];
          this.ensureInitialSelection();
          this.$emit('show-toast', 'Folder added successfully');
        } else if (result.error) {
          this.$emit('show-toast', 'Failed to add folder: ' + result.error);
        }
      } catch (error) {
        console.error('Error selecting folder:', error);
        this.$emit('show-toast', 'Failed to select folder');
      }
    },

    // Confirmation dialog for folder removal
    confirmRemoveFolder(folderPath) {
      this.folderToRemove = folderPath;
      this.showRemoveConfirm = true;
    },

    cancelRemoveFolder() {
      this.showRemoveConfirm = false;
      this.folderToRemove = '';
    },

    async executeRemoveFolder() {
      const folderPath = this.folderToRemove;
      this.showRemoveConfirm = false;
      this.folderToRemove = '';

      try {
        const result = await window.electronAPI.removeFolder(folderPath);
        if (result && result.success) {
          const config = await window.electronAPI.loadConfig();
          this.folders = config.selectedFolders || [];
          if (this.currentPath === folderPath) {
            this.currentPath = '';
            this.currentItems = [];
            this.ensureInitialSelection();
          } else {
            this.notifyFoldersUpdated();
          }
          this.$emit('show-toast', 'Folder removed');
        } else if (result && result.error) {
          this.$emit('show-toast', 'Failed to remove folder: ' + result.error);
        }
      } catch (error) {
        console.error('Error removing folder:', error);
        this.$emit('show-toast', 'Failed to remove folder');
      }
    },

    async navigateToFolder(folderPath) {
      this.currentPath = folderPath;
      await this.loadFolderContents(folderPath);
    },

    goUp() {
      if (this.isAtRoot) return;
      const pathParts = this.currentPath.split('/');
      pathParts.pop();
      const parentPath = pathParts.join('/');
      if (!this.folders.some(folder => parentPath.startsWith(folder))) {
        this.currentPath = '';
        this.currentItems = [];
        return;
      }
      this.currentPath = parentPath;
      this.loadFolderContents(parentPath);
    },

    async loadFolderContents(folderPath) {
      if (!folderPath) return;
      try {
        this.isLoadingFolder = true;
        const result = await window.electronAPI.getFolderContents(folderPath);
        if (result.success) {
          this.currentItems = result.contents;
          this.folderContents[folderPath] = result.contents;
          this.notifyFoldersUpdated();
        } else {
          console.error('Error loading folder contents:', result.error);
          this.currentItems = [];
        }
      } catch (error) {
        console.error('Error loading folder contents:', error);
        this.currentItems = [];
      } finally {
        this.isLoadingFolder = false;
      }
    },

    refreshCurrentFolder() {
      if (this.currentPath) {
        this.loadFolderContents(this.currentPath);
      }
    },

    getSubfolders(folderPath) {
      if (this.folderContents[folderPath]) {
        return this.folderContents[folderPath].filter(item => item.type === 'folder');
      }
      return [];
    },

    // Annotations
    async getAnnotation(filePath) {
      try {
        const result = await window.electronAPI.getAnnotation(filePath);
        if (result.success) {
          return result.annotation;
        } else {
          console.error('Error getting annotation:', result.error);
          return '';
        }
      } catch (error) {
        console.error('Error getting annotation:', error);
        return '';
      }
    },

    async setAnnotation(filePath, annotation) {
      try {
        const result = await window.electronAPI.setAnnotation(filePath, annotation);
        if (!result.success) {
          console.error('Error setting annotation:', result.error);
        }
      } catch (error) {
        console.error('Error setting annotation:', error);
      }
    },

    async openAnnotationModal(filePath) {
      this.currentAnnotationPath = filePath;
      this.annotationText = await this.getAnnotation(filePath);
      this.showAnnotationModal = true;
    },

    closeAnnotationModal() {
      this.showAnnotationModal = false;
      this.currentAnnotationPath = '';
      this.annotationText = '';
    },

    async saveAnnotation() {
      if (this.savingAnnotation) return;
      try {
        this.savingAnnotation = true;
        const result = await this.setAnnotation(this.currentAnnotationPath, this.annotationText);
        this.closeAnnotationModal();
        this.$emit('show-toast', 'Annotation saved');
      } catch (error) {
        console.error('Error saving annotation:', error);
        this.$emit('show-toast', 'Failed to save annotation: ' + (error.message || 'Unknown error'));
      } finally {
        this.savingAnnotation = false;
      }
    },

    // File metadata
    async showFileMetadata(filePath) {
      if (this.loadingMetadataPath) return;
      try {
        this.loadingMetadataPath = filePath;
        const result = await window.electronAPI.getFileMetadata(filePath);
        if (result.success) {
          this.currentFileMetadata = result.metadata;
          this.showFileMetadataModal = true;
        } else {
          console.error('Error getting file metadata:', result.error);
          this.$emit('show-toast', 'Failed to load file info: ' + (result.error || 'Unknown error'));
        }
      } catch (error) {
        console.error('Error getting file metadata:', error);
        this.$emit('show-toast', 'Failed to load file info: Could not connect to file system');
      } finally {
        this.loadingMetadataPath = '';
      }
    },

    closeFileMetadataModal() {
      this.showFileMetadataModal = false;
      this.currentFileMetadata = null;
    },

    // File type check
    isDocumentOrImage(fileName) {
      const documentExtensions = ['.txt', '.md', '.csv', '.json', '.xml', '.html', '.htm', '.css', '.js', '.ts', '.py', '.java', '.c', '.cpp', '.h', '.hpp', '.cs', '.php', '.rb', '.go', '.rs', '.swift', '.kt', '.scala', '.pl', '.sh', '.bat', '.ps1', '.sql', '.yaml', '.yml', '.tex', '.rtf', '.doc', '.docx', '.pdf', '.odt', '.ott', '.ods', '.ots', '.odp', '.otp'];
      const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.tiff', '.tif', '.svg', '.webp', '.ico', '.psd', '.ai', '.eps', '.raw', '.cr2', '.nef', '.orf', '.sr2'];
      const ext = fileName.toLowerCase().substring(fileName.lastIndexOf('.'));
      return documentExtensions.includes(ext) || imageExtensions.includes(ext);
    },

    // File sharing
    async sendFileFromExplorer(filePath, fileName) {
      if (this.sendingFilePath) return;
      try {
        this.sendingFilePath = filePath;
        const result = await window.electronAPI.shareFile(filePath);

        if (result.success) {
          this.$emit('show-toast', 'File "' + fileName + '" shared! Key: ' + result.hash);
          this.$emit('file-shared', {
            filePath,
            fileName,
            hash: result.hash,
            fileSize: result.fileSize,
            expiresAt: result.expiresAt
          });
        } else {
          const errorMsg = result.error || 'Unknown error';
          this.$emit('show-toast', 'Failed to share "' + fileName + '": ' + errorMsg);
        }
      } catch (error) {
        console.error('Error sharing file from explorer:', error);
        this.$emit('show-toast', 'Failed to share "' + fileName + '": Network or connection error');
      } finally {
        this.sendingFilePath = '';
      }
    }
  }
};

// Export for use in other scripts
if (typeof window !== 'undefined') {
  window.FileExplorer = FileExplorer;
}
=======
 * FileExplorer Component
 * File browser with folder navigation and file actions
 */

(function(global) {
  'use strict';

  const FileExplorer = {
    name: 'FileExplorer',
    template: `
      <section class="flex h-[500px] flex-col gap-6">
        <header class="flex flex-col gap-1 border-b border-slate-200 pb-4">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 class="text-lg font-semibold text-slate-900">Library</h3>
              <p class="text-sm text-slate-500">Manage watched folders and drill into processed files.</p>
            </div>
            <div class="flex items-center gap-2">
              <button
                @click="selectFolder"
                type="button"
                class="inline-flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:ring-offset-2"
                aria-label="Add a new folder to watch"
              >
                <span class="text-base" aria-hidden="true">+</span>
                Add folder
              </button>
              <button
                v-if="currentPath"
                @click="refreshCurrentFolder"
                type="button"
                class="inline-flex items-center gap-2 rounded-full border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 transition hover:border-slate-400 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-500"
                aria-label="Refresh current folder"
              >
                Refresh
              </button>
            </div>
          </div>
        </header>

        <div class="grid flex-1 gap-4 lg:grid-cols-[18rem,1fr]">
          <!-- Sidebar: Watched Folders -->
          <aside
            class="flex min-h-0 flex-col rounded-2xl border border-slate-200 bg-white/60 p-4"
            role="navigation"
            aria-label="Watched folders"
          >
            <div class="flex items-center justify-between px-1 text-xs uppercase tracking-wide text-slate-500">
              <span>Watched folders</span>
              <span class="font-semibold text-slate-400">{{ folders.length }}</span>
            </div>
            <div class="mt-3 flex-1 space-y-2 overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-slate-300 scrollbar-track-transparent">
              <div v-if="!folders.length" class="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-6 text-center text-sm text-slate-500">
                No folders yet. Add your first source to begin.
              </div>

              <div
                v-for="folder in folders"
                :key="folder"
                class="group rounded-2xl border border-transparent bg-white/70 transition hover:border-slate-200"
              >
                <div
                  role="button"
                  tabindex="0"
                  class="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left focus:outline-none focus:ring-2 focus:ring-slate-900/20"
                  :class="{ 'border-slate-900/20 bg-slate-900/5': currentPath === folder }"
                  :aria-current="currentPath === folder ? 'true' : undefined"
                  @click="navigateToFolder(folder)"
                  @keydown.enter.prevent="navigateToFolder(folder)"
                  @keydown.space.prevent="navigateToFolder(folder)"
                >
                  <span class="text-lg" aria-hidden="true">&#128193;</span>
                  <div class="min-w-0 flex-1">
                    <div class="truncate text-sm font-medium text-slate-800" :title="getFolderName(folder)">{{ getFolderName(folder) }}</div>
                    <div class="truncate text-xs text-slate-500" :title="folder">{{ folder }}</div>
                  </div>
                  <button
                    type="button"
                    class="text-xs font-medium text-slate-400 transition hover:text-rose-600 focus:outline-none focus:ring-2 focus:ring-rose-500 rounded px-1"
                    @click.stop="removeFolder(folder)"
                    :aria-label="'Remove folder ' + getFolderName(folder)"
                  >
                    Remove
                  </button>
                </div>
                <div v-if="getSubfolders(folder).length" class="ml-8 pb-3">
                  <button
                    v-for="subfolder in getSubfolders(folder)"
                    :key="subfolder.path"
                    type="button"
                    class="block w-full truncate py-1 text-left text-xs text-slate-500 transition hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-500 rounded"
                    @click="navigateToFolder(subfolder.path)"
                  >
                    &#8627; {{ subfolder.name }}
                  </button>
                </div>
              </div>
            </div>
          </aside>

          <!-- Main: File Browser -->
          <section
            class="flex min-h-0 flex-col rounded-2xl border border-slate-200 bg-white/70"
            aria-label="File browser"
          >
            <header class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
              <div class="min-w-0">
                <p class="text-xs uppercase tracking-wide text-slate-500">Active path</p>
                <p class="truncate text-sm font-medium text-slate-800" :title="currentPath || 'Select a folder to explore'">
                  {{ currentPath || 'Select a folder from the left to explore files' }}
                </p>
              </div>
              <div class="flex items-center gap-2">
                <button
                  type="button"
                  @click="goUp"
                  :disabled="isAtRoot"
                  class="inline-flex items-center gap-2 rounded-full border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-600 transition hover:border-slate-400 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40 focus:outline-none focus:ring-2 focus:ring-slate-500"
                  aria-label="Navigate to parent folder"
                >
                  <span class="text-base" aria-hidden="true">&#8593;</span>
                  Up
                </button>
              </div>
            </header>

            <div class="relative flex-1 min-h-0">
              <!-- Loading State -->
              <div v-if="isLoadingFolder" class="space-y-3 p-4" aria-busy="true" aria-label="Loading folder contents">
                <div v-for="n in 8" :key="n" class="skeleton h-10"></div>
              </div>

              <!-- File List -->
              <div v-else class="h-full overflow-y-auto scrollbar-thin scrollbar-thumb-slate-300 scrollbar-track-transparent">
                <div class="divide-y divide-slate-100" role="list" aria-label="Files and folders">
                  <button
                    v-if="!isAtRoot && currentPath"
                    type="button"
                    @click="goUp"
                    class="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-medium text-slate-600 transition hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-slate-500"
                  >
                    <span class="text-lg" aria-hidden="true">&#8630;</span>
                    Back to parent
                  </button>

                  <div v-if="!currentItems.length" class="p-8 text-center text-sm text-slate-500">
                    Choose a folder to load its files or use the buttons above to add one.
                  </div>

                  <article
                    v-for="item in currentItems"
                    :key="item.path"
                    class="flex items-center justify-between gap-3 px-4 py-3 transition hover:bg-slate-50"
                    role="listitem"
                  >
                    <div
                      class="flex min-w-0 items-center gap-3"
                      :class="{ 'cursor-pointer': item.type === 'folder' }"
                      @click="item.type === 'folder' ? navigateToFolder(item.path) : null"
                    >
                      <span class="text-xl" aria-hidden="true">{{ item.type === 'folder' ? '&#128193;' : '&#128196;' }}</span>
                      <div class="min-w-0 flex-1">
                        <p class="break-words text-sm font-medium text-slate-800 leading-tight" :title="item.name" style="word-break: break-word; hyphens: auto;">{{ item.name }}</p>
                        <p v-if="item.type === 'file'" class="text-xs text-slate-500" :title="formatFileSize(item.size)">{{ formatFileSize(item.size) }}</p>
                      </div>
                    </div>

                    <div class="flex items-center gap-2" v-if="item.type === 'file'">
                      <button
                        type="button"
                        @click.stop="showFileMetadata(item.path)"
                        class="inline-flex items-center gap-1 rounded-full border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:border-slate-400 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-500"
                        :aria-label="'View info for ' + item.name"
                      >
                        Info
                      </button>
                      <button
                        type="button"
                        @click.stop="sendFileFromExplorer(item.path, item.name)"
                        class="inline-flex items-center gap-1 rounded-full bg-blue-500 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        :aria-label="'Share ' + item.name"
                      >
                        Send
                      </button>
                      <button
                        v-if="isDocumentOrImage(item.name)"
                        type="button"
                        @click.stop="openAnnotationModal(item.path)"
                        class="inline-flex items-center gap-1 rounded-full bg-amber-500 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-500"
                        :aria-label="'Annotate ' + item.name"
                      >
                        Annotate
                      </button>
                    </div>
                  </article>
                </div>
              </div>
            </div>
          </section>
        </div>

        <!-- Annotation Modal -->
        <div
          v-if="showAnnotationModal"
          class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="annotation-modal-title"
          @keydown.escape="closeAnnotationModal"
        >
          <div class="w-full max-w-xl rounded-3xl bg-white p-6 shadow-xl">
            <div class="flex items-start justify-between gap-3">
              <div>
                <h3 id="annotation-modal-title" class="text-lg font-semibold text-slate-900">Add annotation</h3>
                <p class="text-sm text-slate-500">{{ currentAnnotationPath }}</p>
              </div>
              <button
                type="button"
                class="text-slate-400 hover:text-slate-600 focus:outline-none focus:ring-2 focus:ring-slate-500 rounded"
                @click="closeAnnotationModal"
                aria-label="Close annotation modal"
              >
                &#10005;
              </button>
            </div>
            <textarea
              ref="annotationTextarea"
              v-model="annotationText"
              class="mt-4 h-32 w-full rounded-2xl border border-slate-300 bg-white/70 p-3 text-sm text-slate-700 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
              placeholder="Enter your annotation here..."
              aria-label="Annotation text"
            ></textarea>
            <div class="mt-4 flex justify-end gap-2">
              <button
                type="button"
                class="rounded-full border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:border-slate-400 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-500"
                @click="closeAnnotationModal"
              >
                Cancel
              </button>
              <button
                type="button"
                class="rounded-full bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900"
                @click="saveAnnotation"
              >
                Save annotation
              </button>
            </div>
          </div>
        </div>

        <!-- File Metadata Modal -->
        <div
          v-if="showFileMetadataModal"
          class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="metadata-modal-title"
          @keydown.escape="closeFileMetadataModal"
        >
          <div class="w-full max-w-xl rounded-3xl bg-white p-6 shadow-xl">
            <div class="flex items-start justify-between gap-3">
              <h3 id="metadata-modal-title" class="text-lg font-semibold text-slate-900">File metadata</h3>
              <button
                type="button"
                class="text-slate-400 hover:text-slate-600 focus:outline-none focus:ring-2 focus:ring-slate-500 rounded"
                @click="closeFileMetadataModal"
                aria-label="Close metadata modal"
              >
                &#10005;
              </button>
            </div>
            <div v-if="currentFileMetadata" class="mt-4 grid gap-3 text-sm text-slate-600">
              <div>
                <p class="text-xs uppercase text-slate-400">Name</p>
                <p class="truncate font-medium text-slate-800">{{ currentFileMetadata.name }}</p>
              </div>
              <div>
                <p class="text-xs uppercase text-slate-400">Path</p>
                <p class="truncate font-medium text-slate-800">{{ currentFileMetadata.path }}</p>
              </div>
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <p class="text-xs uppercase text-slate-400">Size</p>
                  <p class="font-medium text-slate-800">{{ formatFileSize(currentFileMetadata.size) }}</p>
                </div>
                <div>
                  <p class="text-xs uppercase text-slate-400">Type</p>
                  <p class="font-medium text-slate-800">{{ currentFileMetadata.fileType }}</p>
                </div>
              </div>
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <p class="text-xs uppercase text-slate-400">Created</p>
                  <p class="font-medium text-slate-800">{{ formatDate(currentFileMetadata.created) }}</p>
                </div>
                <div>
                  <p class="text-xs uppercase text-slate-400">Modified</p>
                  <p class="font-medium text-slate-800">{{ formatDate(currentFileMetadata.modified) }}</p>
                </div>
              </div>
              <div>
                <p class="text-xs uppercase text-slate-400">Processing status</p>
                <span
                  class="badge"
                  :class="{
                    'badge--success': currentFileMetadata.processingStatus === 'completed',
                    'badge--warning': currentFileMetadata.processingStatus === 'processing',
                    'badge--danger': currentFileMetadata.processingStatus === 'failed'
                  }"
                >
                  {{ currentFileMetadata.processingStatus }}
                </span>
              </div>
              <div v-if="currentFileMetadata.qualityScore">
                <p class="text-xs uppercase text-slate-400">Quality score</p>
                <p class="font-medium text-slate-800">{{ (currentFileMetadata.qualityScore * 100).toFixed(2) }}%</p>
              </div>
              <div v-if="currentFileMetadata.annotations">
                <p class="text-xs uppercase text-slate-400">Annotations</p>
                <p class="text-slate-700">{{ currentFileMetadata.annotations }}</p>
              </div>
            </div>
            <div class="mt-6 flex justify-end">
              <button
                type="button"
                class="rounded-full bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900"
                @click="closeFileMetadataModal"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </section>
    `,
    emits: ['folders-updated', 'show-toast', 'file-shared'],
    data() {
      return {
        folders: [],
        folderContents: {},
        currentPath: '',
        currentItems: [],
        showAnnotationModal: false,
        currentAnnotationPath: '',
        annotationText: '',
        showFileMetadataModal: false,
        currentFileMetadata: null,
        isLoadingFolder: false
      };
    },
    computed: {
      isAtRoot() {
        return this.currentPath === '';
      }
    },
    async mounted() {
      const config = await window.electronAPI.loadConfig();
      this.folders = config.selectedFolders || [];
      this.ensureInitialSelection();
    },
    methods: {
      notifyFoldersUpdated() {
        this.$emit('folders-updated', [...this.folders]);
      },
      ensureInitialSelection() {
        if (!this.currentPath && this.folders.length > 0) {
          const firstFolder = this.folders[0];
          this.currentPath = firstFolder;
          this.loadFolderContents(firstFolder);
        }
        this.notifyFoldersUpdated();
      },
      async selectFolder() {
        try {
          const result = await window.electronAPI.selectFolder();
          if (result.success) {
            const config = await window.electronAPI.loadConfig();
            this.folders = config.selectedFolders || [];
            this.ensureInitialSelection();
          }
        } catch (error) {
          console.error('Error selecting folder:', error);
          this.$emit('show-toast', 'Error selecting folder');
        }
      },
      async removeFolder(folderPath) {
        try {
          const result = await window.electronAPI.removeFolder(folderPath);
          if (result && result.success) {
            const config = await window.electronAPI.loadConfig();
            this.folders = config.selectedFolders || [];
            if (this.currentPath === folderPath) {
              this.currentPath = '';
              this.currentItems = [];
              this.ensureInitialSelection();
            } else {
              this.notifyFoldersUpdated();
            }
          } else if (result && result.error) {
            console.error('Failed to remove folder:', result.error);
            this.$emit('show-toast', 'Failed to remove folder');
          }
        } catch (error) {
          console.error('Error removing folder:', error);
          this.$emit('show-toast', 'Error removing folder');
        }
      },
      getFolderName(folderPath) {
        return window.formatters.getFolderName(folderPath);
      },
      async navigateToFolder(folderPath) {
        this.currentPath = folderPath;
        await this.loadFolderContents(folderPath);
      },
      goUp() {
        if (this.isAtRoot) return;
        const pathParts = this.currentPath.split('/');
        pathParts.pop();
        const parentPath = pathParts.join('/');
        if (!this.folders.some(folder => parentPath.startsWith(folder))) {
          this.currentPath = '';
          this.currentItems = [];
          return;
        }
        this.currentPath = parentPath;
        this.loadFolderContents(parentPath);
      },
      async loadFolderContents(folderPath) {
        if (!folderPath) return;
        try {
          this.isLoadingFolder = true;
          const result = await window.electronAPI.getFolderContents(folderPath);
          if (result.success) {
            this.currentItems = result.contents;
            this.folderContents[folderPath] = result.contents;
            this.notifyFoldersUpdated();
          } else {
            console.error('Error loading folder contents:', result.error);
            this.currentItems = [];
            this.$emit('show-toast', 'Error loading folder contents');
          }
        } catch (error) {
          console.error('Error loading folder contents:', error);
          this.currentItems = [];
        } finally {
          this.isLoadingFolder = false;
        }
      },
      refreshCurrentFolder() {
        if (this.currentPath) {
          this.loadFolderContents(this.currentPath);
        }
      },
      getSubfolders(folderPath) {
        if (this.folderContents[folderPath]) {
          return this.folderContents[folderPath].filter(item => item.type === 'folder');
        }
        return [];
      },
      async getAnnotation(filePath) {
        try {
          const result = await window.electronAPI.getAnnotation(filePath);
          if (result.success) {
            return result.annotation;
          } else {
            console.error('Error getting annotation:', result.error);
            return '';
          }
        } catch (error) {
          console.error('Error getting annotation:', error);
          return '';
        }
      },
      async setAnnotation(filePath, annotation) {
        try {
          const result = await window.electronAPI.setAnnotation(filePath, annotation);
          if (!result.success) {
            console.error('Error setting annotation:', result.error);
            this.$emit('show-toast', 'Error saving annotation');
          }
        } catch (error) {
          console.error('Error setting annotation:', error);
          this.$emit('show-toast', 'Error saving annotation');
        }
      },
      async openAnnotationModal(filePath) {
        this.currentAnnotationPath = filePath;
        this.annotationText = await this.getAnnotation(filePath);
        this.showAnnotationModal = true;
        // Focus the textarea after modal opens
        this.$nextTick(() => {
          if (this.$refs.annotationTextarea) {
            this.$refs.annotationTextarea.focus();
          }
        });
      },
      closeAnnotationModal() {
        this.showAnnotationModal = false;
        this.currentAnnotationPath = '';
        this.annotationText = '';
      },
      async saveAnnotation() {
        await this.setAnnotation(this.currentAnnotationPath, this.annotationText);
        this.$emit('show-toast', 'Annotation saved');
        this.closeAnnotationModal();
      },
      async showFileMetadata(filePath) {
        try {
          const result = await window.electronAPI.getFileMetadata(filePath);
          if (result.success) {
            this.currentFileMetadata = result.metadata;
            this.showFileMetadataModal = true;
          } else {
            console.error('Error getting file metadata:', result.error);
            this.$emit('show-toast', 'Error loading file metadata');
          }
        } catch (error) {
          console.error('Error getting file metadata:', error);
          this.$emit('show-toast', 'Error loading file metadata');
        }
      },
      closeFileMetadataModal() {
        this.showFileMetadataModal = false;
        this.currentFileMetadata = null;
      },
      formatFileSize(bytes) {
        return window.formatters.formatFileSize(bytes);
      },
      formatDate(dateString) {
        return window.formatters.formatDate(dateString);
      },
      isDocumentOrImage(fileName) {
        return window.formatters.isDocumentOrImage(fileName);
      },
      async sendFileFromExplorer(filePath, fileName) {
        try {
          const result = await window.electronAPI.shareFile(filePath);

          if (result.success) {
            this.$emit('show-toast', `File "${fileName}" shared! Key: ${result.hash}`);
            this.$emit('file-shared', {
              filePath,
              fileName,
              hash: result.hash,
              fileSize: result.fileSize,
              expiresAt: result.expiresAt
            });
          } else {
            this.$emit('show-toast', `Error sharing file: ${result.error}`);
          }
        } catch (error) {
          console.error('Error sharing file from explorer:', error);
          this.$emit('show-toast', 'Error sharing file');
        }
      }
    }
  };

  // Register globally
  global.FileExplorer = FileExplorer;

})(typeof window !== 'undefined' ? window : this);
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
