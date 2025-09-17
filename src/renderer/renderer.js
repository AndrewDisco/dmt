// Wait for the DOM to be fully loaded
document.addEventListener('DOMContentLoaded', () => {
  const { createApp } = Vue;
  
  // FileExplorer component
  const FileExplorer = {
    template: `
      <div class="file-explorer flex flex-col h-full">
        <!-- Mac-like file explorer -->
        <div class="flex flex-1 border border-gray-300 rounded-lg overflow-hidden">
          <!-- Sidebar with folder tree -->
          <div class="w-64 bg-gray-50 border-r border-gray-300 overflow-y-auto">
            <div class="p-2 font-semibold text-gray-700 border-b border-gray-200 flex justify-between items-center">
              <span>Folders</span>
              <button 
                @click="selectFolder"
                class="bg-blue-600 hover:bg-blue-700 text-white text-xs py-1 px-2 rounded"
              >
                Add
              </button>
            </div>
            <div class="p-2">
              <div v-for="folder in folders" :key="folder" class="mb-1">
                <div 
                  @click="navigateToFolder(folder)" 
                  class="flex items-center p-2 rounded cursor-pointer hover:bg-gray-200"
                  :class="{ 'bg-blue-100': currentPath === folder }"
                >
                  <span class="mr-2">📁</span>
                  <span class="truncate">{{ getFolderName(folder) }}</span>
                </div>
                
                <!-- Subfolders -->
                <div v-if="expandedFolders.includes(folder)" class="ml-4">
                  <div 
                    v-for="subfolder in getSubfolders(folder)" 
                    :key="subfolder.path"
                    @click="navigateToFolder(subfolder.path)" 
                    class="flex items-center p-2 rounded cursor-pointer hover:bg-gray-200"
                    :class="{ 'bg-blue-100': currentPath === subfolder.path }"
                  >
                    <span class="mr-2">📁</span>
                    <span class="truncate">{{ subfolder.name }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          <!-- Main content area -->
          <div class="flex-1 flex flex-col">
            <!-- Navigation bar -->
            <div class="p-2 border-b border-gray-300 flex items-center">
              <button 
                @click="goUp" 
                :disabled="isAtRoot"
                class="p-1 rounded hover:bg-gray-200 disabled:opacity-50"
              >
                ⬆️ Up
              </button>
              <div class="ml-2 text-sm text-gray-600 truncate">{{ currentPath }}</div>
            </div>
            
            <!-- File list -->
            <div class="flex-1 overflow-y-auto">
              <div class="grid grid-cols-1">
                <!-- Loading skeletons -->
                <div v-if="isLoadingFolder" class="p-2 space-y-2">
                  <div v-for="n in 5" :key="n" class="h-6 bg-gray-200 rounded animate-pulse"></div>
                </div>
                <!-- Parent directory link -->
                <div 
                  v-if="!isAtRoot" 
                  @click="goUp" 
                  class="flex items-center p-2 hover:bg-gray-100 cursor-pointer border-b border-gray-100"
                >
                  <span class="mr-2">📁</span>
                  <span class="text-blue-600">..</span>
                </div>
                
                <!-- Files and folders -->
                <div 
                  v-for="item in currentItems" 
                  :key="item.path"
                  class="flex items-center justify-between p-2 hover:bg-gray-100 cursor-pointer border-b border-gray-100"
                >
                  <div 
                    @click="item.type === 'folder' ? navigateToFolder(item.path) : null"
                    class="flex items-center flex-1"
                  >
                    <span class="mr-2">{{ item.type === 'folder' ? '📁' : '📄' }}</span>
                    <span class="truncate max-w-xs">{{ item.name }}</span>
                    <span v-if="item.type === 'file'" class="text-xs text-gray-500 ml-2">
                      {{ formatFileSize(item.size) }}
                    </span>
                  </div>
                  <div class="flex space-x-1">
                    <button 
                      v-if="item.type === 'file'"
                      @click.stop="showFileMetadata(item.path)"
                      class="text-xs bg-gray-500 hover:bg-gray-600 text-white px-2 py-1 rounded"
                    >
                      Info
                    </button>
                    <button 
                      v-if="item.type === 'file' && isDocumentOrImage(item.name)"
                      @click.stop="openAnnotationModal(item.path)"
                      class="text-xs bg-yellow-500 hover:bg-yellow-600 text-white px-2 py-1 rounded"
                    >
                      Annotate
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <!-- Annotation Modal -->
        <div v-if="showAnnotationModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div class="bg-white rounded-lg p-6 w-96">
            <h3 class="text-lg font-semibold mb-4">Add Annotation</h3>
            <p class="text-sm text-gray-600 mb-2">File/Folder: {{ currentAnnotationPath }}</p>
            <textarea 
              v-model="annotationText" 
              class="w-full h-32 p-2 border border-gray-300 rounded mb-4" 
              placeholder="Enter your annotation here..."
            ></textarea>
            <div class="flex justify-end space-x-2">
              <button 
                @click="closeAnnotationModal" 
                class="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded"
              >
                Cancel
              </button>
              <button 
                @click="saveAnnotation" 
                class="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                Save
              </button>
            </div>
          </div>
        </div>
        
        <!-- File Metadata Modal -->
        <div v-if="showFileMetadataModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div class="bg-white rounded-lg p-6 w-96 max-w-md">
            <h3 class="text-lg font-semibold mb-4">File Metadata</h3>
            <div v-if="currentFileMetadata">
              <div class="mb-3">
                <label class="text-sm font-medium text-gray-700">Name:</label>
                <p class="text-sm text-gray-900 truncate">{{ currentFileMetadata.name }}</p>
              </div>
              <div class="mb-3">
                <label class="text-sm font-medium text-gray-700">Path:</label>
                <p class="text-sm text-gray-900 truncate">{{ currentFileMetadata.path }}</p>
              </div>
              <div class="mb-3">
                <label class="text-sm font-medium text-gray-700">Size:</label>
                <p class="text-sm text-gray-900">{{ formatFileSize(currentFileMetadata.size) }}</p>
              </div>
              <div class="mb-3">
                <label class="text-sm font-medium text-gray-700">Created:</label>
                <p class="text-sm text-gray-900">{{ formatDate(currentFileMetadata.created) }}</p>
              </div>
              <div class="mb-3">
                <label class="text-sm font-medium text-gray-700">Modified:</label>
                <p class="text-sm text-gray-900">{{ formatDate(currentFileMetadata.modified) }}</p>
              </div>
              <div class="mb-3">
                <label class="text-sm font-medium text-gray-700">Processing Status:</label>
                <p class="text-sm text-gray-900">
                  <span :class="{
                    'text-green-600': currentFileMetadata.processingStatus === 'completed',
                    'text-yellow-600': currentFileMetadata.processingStatus === 'processing',
                    'text-red-600': currentFileMetadata.processingStatus === 'failed',
                    'text-gray-600': currentFileMetadata.processingStatus === 'pending'
                  }">
                    {{ currentFileMetadata.processingStatus }}
                  </span>
                </p>
              </div>
              <div class="mb-3" v-if="currentFileMetadata.qualityScore">
                <label class="text-sm font-medium text-gray-700">Quality Score:</label>
                <p class="text-sm text-gray-900">{{ (currentFileMetadata.qualityScore * 100).toFixed(2) }}%</p>
              </div>
              <div class="mb-3">
                <label class="text-sm font-medium text-gray-700">File Type:</label>
                <p class="text-sm text-gray-900">{{ currentFileMetadata.fileType }}</p>
              </div>
              <div class="mb-3" v-if="currentFileMetadata.annotations">
                <label class="text-sm font-medium text-gray-700">Annotations:</label>
                <p class="text-sm text-gray-900">{{ currentFileMetadata.annotations }}</p>
              </div>
            </div>
            <div class="flex justify-end">
              <button 
                @click="closeFileMetadataModal" 
                class="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    `,
    data() {
      return {
        folders: [],
        expandedFolders: [],
        folderContents: {},
        showAnnotationModal: false,
        currentAnnotationPath: '',
        annotationText: '',
        currentPath: '',
        currentItems: [],
        showFileMetadataModal: false,
        currentFileMetadata: null,
        isLoadingFolder: false
      }
    },
    async mounted() {
      // Load initial config
      const config = await window.electronAPI.loadConfig();
      this.folders = config.selectedFolders || [];
    },
    methods: {
      async selectFolder() {
        try {
          const result = await window.electronAPI.selectFolder();
          if (result.success) {
            // Reload config to get updated folder list
            const config = await window.electronAPI.loadConfig();
            this.folders = config.selectedFolders || [];
          }
        } catch (error) {
          console.error('Error selecting folder:', error);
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
            }
          } else if (result && result.error) {
            console.error('Failed to remove folder:', result.error);
          }
        } catch (error) {
          console.error('Error removing folder:', error);
        }
      },
      getFolderName(folderPath) {
        return folderPath.split('/').pop();
      },
      async navigateToFolder(folderPath) {
        this.currentPath = folderPath;
        await this.loadFolderContents(folderPath);
      },
      goUp() {
        if (this.isAtRoot) return;
        
        // Get parent directory
        const pathParts = this.currentPath.split('/');
        pathParts.pop();
        const parentPath = pathParts.join('/');
        
        // If we're going above the root folders, go to the root
        if (!this.folders.some(folder => parentPath.startsWith(folder))) {
          this.currentPath = '';
          this.currentItems = [];
          return;
        }
        
        this.currentPath = parentPath;
        this.loadFolderContents(parentPath);
      },
      async loadFolderContents(folderPath) {
        try {
          this.isLoadingFolder = true;
          const result = await window.electronAPI.getFolderContents(folderPath);
          if (result.success) {
            this.currentItems = result.contents;
            // Store in folderContents for sidebar
            this.folderContents[folderPath] = result.contents;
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
          if (result.success) {
            console.log('Annotation saved successfully');
          } else {
            console.error('Error setting annotation:', result.error);
          }
        } catch (error) {
          console.error('Error setting annotation:', error);
        }
      },
      openAnnotationModal(filePath) {
        this.currentAnnotationPath = filePath;
        // In a real implementation, we would load the existing annotation
        this.annotationText = '';
        this.showAnnotationModal = true;
      },
      closeAnnotationModal() {
        this.showAnnotationModal = false;
        this.currentAnnotationPath = '';
        this.annotationText = '';
      },
      async saveAnnotation() {
        await this.setAnnotation(this.currentAnnotationPath, this.annotationText);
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
          }
        } catch (error) {
          console.error('Error getting file metadata:', error);
        }
      },
      closeFileMetadataModal() {
        this.showFileMetadataModal = false;
        this.currentFileMetadata = null;
      },
      formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
      },
      formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleString();
      },
      isDocumentOrImage(fileName) {
        const documentExtensions = ['.txt', '.md', '.csv', '.json', '.xml', '.html', '.htm', '.css', '.js', '.ts', '.py', '.java', '.c', '.cpp', '.h', '.hpp', '.cs', '.php', '.rb', '.go', '.rs', '.swift', '.kt', '.scala', '.pl', '.sh', '.bat', '.ps1', '.sql', '.yaml', '.yml', '.tex', '.rtf', '.doc', '.docx', '.pdf', '.odt', '.ott', '.ods', '.ots', '.odp', '.otp'];
        const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.tiff', '.tif', '.svg', '.webp', '.ico', '.psd', '.ai', '.eps', '.raw', '.cr2', '.nef', '.orf', '.sr2'];
        
        const ext = fileName.toLowerCase().substring(fileName.lastIndexOf('.'));
        return documentExtensions.includes(ext) || imageExtensions.includes(ext);
      }
    },
    computed: {
      isAtRoot() {
        return this.currentPath === '';
      }
    }
  };
  
  const App = {
    template: `
      <div id="app" class="min-h-screen bg-gray-100">
        <!-- Toast -->
        <div v-if="toastMessage" class="fixed top-4 right-4 bg-black text-white px-4 py-2 rounded shadow-lg z-50">
          {{ toastMessage }}
        </div>
        <div class="container mx-auto px-4 py-6">
          <!-- Update Banner -->
          <div v-if="updateInfo || updateReady" class="mb-4 p-4 rounded border border-yellow-300 bg-yellow-50 flex items-center justify-between">
            <div>
              <div class="font-semibold text-yellow-800">Update available</div>
              <div class="text-sm text-yellow-700" v-if="updateInfo">Latest: {{ updateInfo.latestVersion }}</div>
              <div class="text-sm text-yellow-700" v-if="updateReady">Update downloaded and ready to install.</div>
            </div>
            <div>
              <button v-if="!updateReady" @click="checkForUpdates" class="text-sm bg-yellow-600 hover:bg-yellow-700 text-white px-3 py-1 rounded">Download</button>
              <button v-else @click="installUpdate" class="text-sm bg-green-600 hover:bg-green-700 text-white px-3 py-1 rounded">Install Update</button>
            </div>
          </div>
          <!-- Data Boxes -->
          <div class="grid grid-cols-1 md:grid-cols-5 gap-6 mb-6">
            <div class="bg-white rounded-lg shadow-md p-6">
              <div class="text-sm text-gray-600 mb-1">Files Processed</div>
              <div class="text-3xl font-bold text-green-600">{{ filesProcessed }}</div>
            </div>
            <div class="bg-white rounded-lg shadow-md p-6">
              <div class="text-sm text-gray-600 mb-1">In Queue</div>
              <div class="text-3xl font-bold text-yellow-600">{{ filesInQueue }}</div>
            </div>
            <div class="bg-white rounded-lg shadow-md p-6">
              <div class="text-sm text-gray-600 mb-1">Estimated Value</div>
              <div class="text-3xl font-bold text-blue-600">\${{ estimatedValue }}</div>
            </div>
            <div class="bg-white rounded-lg shadow-md p-6">
              <div class="text-sm text-gray-600 mb-1">CPU Usage</div>
              <div v-if="gotMetrics" class="text-3xl font-bold text-purple-600">{{ cpuUsage }}%</div>
              <div v-else class="h-8 bg-gray-200 rounded animate-pulse"></div>
            </div>
            <div class="bg-white rounded-lg shadow-md p-6">
              <div class="text-sm text-gray-600 mb-1">Memory</div>
              <div v-if="gotMetrics" class="text-3xl font-bold text-indigo-600">{{ memoryUsage }}GB</div>
              <div v-else class="h-8 bg-gray-200 rounded animate-pulse"></div>
            </div>
          </div>
          
          <!-- Advanced Link -->
          <div class="mb-4">
            <button 
              @click="showAdvanced = !showAdvanced"
              class="text-blue-600 hover:text-blue-800 text-sm font-medium"
            >
              {{ showAdvanced ? 'Hide Advanced' : 'Show Advanced' }} ▼
            </button>
            <button 
              @click="checkForUpdates"
              class="ml-4 text-sm bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded"
            >
              Check for updates
            </button>
            <span class="ml-2 text-xs text-gray-600" v-if="appVersion">v{{ appVersion }}</span>
            <span class="ml-2 text-xs" :class="llmReady ? 'text-green-600' : 'text-gray-500'">
              LLM: {{ llmReady ? 'ready' : 'not ready' }}
            </span>
          </div>
          
          <!-- Advanced Section (Processing Logs + Settings) -->
          <div v-if="showAdvanced" class="bg-white rounded-lg shadow-md p-6 mb-6">
            <h2 class="text-xl font-semibold mb-4">Processing Logs</h2>
            <div class="border border-gray-300 rounded-lg p-4 h-64 overflow-y-auto font-mono text-sm">
              <div v-for="log in logs" :key="log.id" class="mb-1">
                <span class="text-gray-500">[{{ log.time }}]</span>
                <span :class="{
                  'text-green-600': log.type === 'success',
                  'text-yellow-600': log.type === 'warning',
                  'text-red-600': log.type === 'error',
                  'text-blue-600': log.type === 'info'
                }"> {{ log.message }}</span>
              </div>
            </div>
            <div class="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
              <div class="p-4 border rounded">
                <div class="font-medium mb-2">Processing Settings</div>
                <label class="flex items-center space-x-2 mb-2">
                  <input type="checkbox" v-model="respectIdle" @change="applySettings" />
                  <span>Run only when idle</span>
                </label>
                <label class="block text-sm text-gray-600">Concurrency: {{ maxConcurrent }}</label>
                <input type="range" min="1" max="6" v-model.number="maxConcurrent" @change="applySettings" class="w-full"/>
                <div class="mt-2">
                  <button v-if="!paused" @click="pauseProcessing" class="text-xs bg-gray-700 hover:bg-gray-800 text-white px-3 py-1 rounded">Pause</button>
                  <button v-else @click="resumeProcessing" class="text-xs bg-green-700 hover:bg-green-800 text-white px-3 py-1 rounded">Resume</button>
                </div>
                <label class="flex items-center space-x-2 mt-3">
                  <input type="checkbox" v-model="autoUpdateEnabled" @change="applySettings" />
                  <span>Auto update</span>
                </label>
              </div>
              <div class="p-4 border rounded md:col-span-2">
                <div class="font-medium mb-2">Model Downloads</div>
                <div v-for="(m, key) in modelProgress" :key="key" class="mb-3">
                  <div class="text-sm mb-1">{{ key.toUpperCase() }} <span class="text-xs text-gray-500" v-if="m.percent !== undefined">{{ m.percent }}%</span></div>
                  <div class="w-full bg-gray-200 rounded h-2">
                    <div class="bg-blue-600 h-2 rounded" :style="{ width: (m.percent || 0) + '%' }"></div>
                  </div>
                </div>
                <div v-if="Object.keys(modelStatus).length" class="text-xs text-gray-600">
                  <div v-for="(s, key) in modelStatus" :key="key">{{ key.toUpperCase() }}: {{ s.present ? 'present' : 'missing' }}</div>
                </div>
              </div>
            </div>
          </div>
          
          <!-- File Explorer -->
          <file-explorer></file-explorer>
        </div>
      </div>
    `,
    data() {
      return {
        showAdvanced: false,
        logs: [],
        filesProcessed: 0,
        filesInQueue: 0,
        estimatedValue: '0',
        cpuUsage: 0,
        memoryUsage: '0.0',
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
        updateReady: false
      }
    },
    async mounted() {
      // Load initial data
      await this.loadInitialData();
      
      // Subscribe to real-time updates
      await this.subscribeToRealTimeUpdates();
      // Get app version
      const v = await window.electronAPI.getAppVersion();
      if (v && v.success) this.appVersion = v.version;
      const llm = await window.electronAPI.getLLMStatus();
      if (llm && llm.success) this.llmReady = llm.isInitialized;
      const s = await window.electronAPI.getProcessingSettings();
      if (s && s.success) {
        this.respectIdle = s.respectIdle;
        this.maxConcurrent = s.maxConcurrent;
        this.paused = s.paused;
        this.autoUpdateEnabled = s.autoUpdateEnabled;
      }
      const ms = await window.electronAPI.getModelStatus();
      if (ms && ms.success) this.modelStatus = ms.status || {};
    },
    methods: {
      showToast(message) {
        this.toastMessage = message;
        setTimeout(() => { this.toastMessage = ''; }, 3000);
      },
      async checkForUpdates() {
        try {
          await window.electronAPI.triggerUpdateCheck();
        } catch (e) {
          this.showToast('Failed to check updates');
        }
      },
      async installUpdate() {
        try {
          await window.electronAPI.installUpdateNow();
        } catch (e) {
          this.showToast('Failed to install update');
        }
      },
      async applySettings() {
        await window.electronAPI.setProcessingSettings({ respectIdle: this.respectIdle, maxConcurrent: this.maxConcurrent, autoUpdateEnabled: this.autoUpdateEnabled });
        this.showToast('Settings saved');
      },
      async pauseProcessing() {
        const r = await window.electronAPI.pauseProcessing();
        if (r && r.success) { this.paused = true; this.showToast('Paused'); }
      },
      async resumeProcessing() {
        const r = await window.electronAPI.resumeProcessing();
        if (r && r.success) { this.paused = false; this.showToast('Resumed'); }
      },
      async loadInitialData() {
        try {
          // Load config to get initial folder count
          const config = await window.electronAPI.loadConfig();
          if (config && config.selectedFolders) {
            this.filesProcessed = config.selectedFolders.length;
          }
          
          // Load processing status
          const status = await window.electronAPI.getProcessingStatus();
          if (status && status.success && status.pendingFiles) {
            this.filesInQueue = status.pendingFiles.length;
          }
          
          // Initialize with some default logs
          this.logs = [
            { id: Date.now(), time: new Date().toLocaleTimeString(), type: 'info', message: 'Application started' }
          ];
        } catch (error) {
          console.error('Error loading initial data:', error);
        }
      },
      async subscribeToRealTimeUpdates() {
        try {
          // Subscribe to processing updates
          const result = await window.electronAPI.subscribeToProcessingUpdates();
          if (result.success) {
            console.log('Subscribed to processing updates');
          } else {
            console.error('Failed to subscribe to processing updates:', result.error);
          }
          
          // Listen for real-time updates
          window.electronAPI.onRealTimeUpdate((event, data) => {
            this.handleRealTimeUpdate(data);
          });
        } catch (error) {
          console.error('Error subscribing to real-time updates:', error);
        }
      },
      handleRealTimeUpdate(data) {
        try {
          console.log('Received real-time update:', data);
          
          // Handle different types of updates
          switch (data.eventType) {
            case 'system-metrics':
              this.cpuUsage = data.data.cpuUsage;
              this.memoryUsage = data.data.usedMem + '/' + data.data.totalMem;
              this.gotMetrics = true;
              break;
            case 'file-added':
              this.logs.unshift({
                id: Date.now(),
                time: new Date().toLocaleTimeString(),
                type: 'info',
                message: `File added: ${data.data.filePath}`
              });
              this.filesInQueue++;
              break;
              
            case 'file-modified':
              this.logs.unshift({
                id: Date.now(),
                time: new Date().toLocaleTimeString(),
                type: 'info',
                message: `File modified: ${data.data.filePath}`
              });
              break;
              
            case 'file-removed':
              this.logs.unshift({
                id: Date.now(),
                time: new Date().toLocaleTimeString(),
                type: 'info',
                message: `File removed: ${data.data.filePath}`
              });
              break;
              
            case 'file-processed':
              this.logs.unshift({
                id: Date.now(),
                time: new Date().toLocaleTimeString(),
                type: 'success',
                message: `File processed: ${data.data.filePath} (Quality: ${(data.data.qualityScore * 100).toFixed(1)}%)`
              });
              this.filesProcessed++;
              this.filesInQueue--;
              // Update estimated value (simplified calculation)
              const valueIncrease = Math.round(data.data.qualityScore * 100);
              this.estimatedValue = (parseInt(this.estimatedValue.replace(/,/g, '')) + valueIncrease).toLocaleString();
              break;
            
            case 'file-result':
              // Secondary event with detailed payload
              this.logs.unshift({
                id: Date.now(),
                time: new Date().toLocaleTimeString(),
                type: 'info',
                message: `Result saved: ${data.data.filePath}`
              });
              break;
              
            case 'processing-error':
              this.logs.unshift({
                id: Date.now(),
                time: new Date().toLocaleTimeString(),
                type: 'error',
                message: `Processing error: ${data.data.filePath} - ${data.data.error}`
              });
              this.showToast(`Error: ${data.data.error}`);
              break;

            case 'bootstrap-info':
              this.logs.unshift({
                id: Date.now(),
                time: new Date().toLocaleTimeString(),
                type: 'info',
                message: `Bootstrap: current ${data.data.currentVersion} latest ${data.data.latestVersion}`
              });
              break;

            case 'update-available':
              this.logs.unshift({
                id: Date.now(),
                time: new Date().toLocaleTimeString(),
                type: 'warning',
                message: `Update available ${data.data.latestVersion}. Download: ${data.data.downloadUrl}`
              });
              this.updateInfo = data.data;
              break;
            case 'updater-update-available':
              this.logs.unshift({
                id: Date.now(), time: new Date().toLocaleTimeString(), type: 'warning',
                message: `Updater: update available ${data.data && data.data.version ? data.data.version : ''}`
              });
              break;
            case 'updater-update-downloaded':
              this.logs.unshift({
                id: Date.now(), time: new Date().toLocaleTimeString(), type: 'success',
                message: `Updater: update downloaded`
              });
              this.showToast('Update downloaded. Ready to install.');
              this.updateReady = true;
              break;
            case 'updater-error':
              this.logs.unshift({
                id: Date.now(), time: new Date().toLocaleTimeString(), type: 'error',
                message: `Updater error: ${data.data && data.data.message ? data.data.message : ''}`
              });
              break;

            case 'model-download-started':
              this.logs.unshift({
                id: Date.now(),
                time: new Date().toLocaleTimeString(),
                type: 'info',
                message: `Model download started: ${data.data.type}`
              });
              this.modelProgress[data.data.type] = { percent: 0 };
              break;

            case 'model-download-progress':
              this.logs.unshift({
                id: Date.now(),
                time: new Date().toLocaleTimeString(),
                type: 'info',
                message: `Model ${data.data.type} ${data.data.percent || 0}%`
              });
              this.modelProgress[data.data.type] = { percent: data.data.percent || 0 };
              break;

            case 'model-download-completed':
              this.logs.unshift({
                id: Date.now(),
                time: new Date().toLocaleTimeString(),
                type: 'success',
                message: `Model downloaded: ${data.data.type}`
              });
              this.modelProgress[data.data.type] = { percent: 100 };
              this.modelStatus[data.data.type] = { present: true };
              break;

            case 'model-download-error':
              this.logs.unshift({
                id: Date.now(),
                time: new Date().toLocaleTimeString(),
                type: 'error',
                message: `Model download failed: ${data.data.type} - ${data.data.error}`
              });
              break;
              
            case 'folder-watching':
              this.logs.unshift({
                id: Date.now(),
                time: new Date().toLocaleTimeString(),
                type: 'info',
                message: `Folder watching ${data.data.status}: ${data.data.folderPath}`
              });
              break;
              
            case 'watcher-error':
              this.logs.unshift({
                id: Date.now(),
                time: new Date().toLocaleTimeString(),
                type: 'error',
                message: `Watcher error for ${data.data.folderPath}: ${data.data.error}`
              });
              break;
              
            default:
              console.log('Unknown real-time update event:', data.eventType);
          }
          
          // Keep only the last 100 logs to prevent memory issues
          if (this.logs.length > 100) {
            this.logs = this.logs.slice(0, 100);
          }
        } catch (error) {
          console.error('Error handling real-time update:', error);
        }
      }
    },
    components: {
      'file-explorer': FileExplorer
    }
  };
  
  const app = createApp(App);
  app.mount('#app');
});
