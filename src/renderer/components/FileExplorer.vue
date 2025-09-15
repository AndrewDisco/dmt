<template>
  <div class="file-explorer">
    <div class="explorer-header">
      <h2 class="text-xl font-semibold mb-3">File Explorer</h2>
      <button 
        @click="selectFolder"
        class="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded transition duration-200 mb-4"
      >
        Select Folder
      </button>
    </div>
    
    <div class="explorer-content">
      <div v-if="folders.length > 0" class="folder-tree">
        <div 
          v-for="folder in folders" 
          :key="folder"
          class="folder-item mb-2"
        >
          <div class="folder-header flex items-center justify-between p-2 bg-gray-100 rounded">
            <div class="folder-info flex items-center">
              <span class="mr-2">📁</span>
              <span class="font-medium truncate max-w-xs">{{ getFolderName(folder) }}</span>
            </div>
            <div class="folder-actions">
              <button 
                @click="toggleFolder(folder)"
                class="text-xs bg-gray-300 hover:bg-gray-400 px-2 py-1 rounded mr-2"
              >
                {{ expandedFolders.includes(folder) ? 'Collapse' : 'Expand' }}
              </button>
              <button 
                @click="removeFolder(folder)"
                class="text-xs bg-red-500 hover:bg-red-600 text-white px-2 py-1 rounded"
              >
                Remove
              </button>
            </div>
          </div>
          
          <div v-if="expandedFolders.includes(folder)" class="folder-contents ml-4 mt-2">
            <div v-if="folderContents[folder] && folderContents[folder].length > 0">
              <div 
                v-for="item in folderContents[folder]" 
                :key="item.path"
                class="file-item flex items-center p-1 hover:bg-gray-50 rounded"
              >
                <span class="mr-2">{{ item.type === 'folder' ? '📁' : '📄' }}</span>
                <span class="text-sm truncate max-w-xs">{{ item.name }}</span>
                <span v-if="item.type === 'file'" class="text-xs text-gray-500 ml-2">
                  {{ formatFileSize(item.size) }}
                </span>
              </div>
            </div>
            <div v-else class="text-gray-500 text-sm p-2">
              No files found
            </div>
          </div>
        </div>
      </div>
      <div v-else class="no-folders text-gray-500">
        <p>No folders selected. Click "Select Folder" to begin.</p>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'FileExplorer',
  data() {
    return {
      folders: [],
      expandedFolders: [],
      folderContents: {}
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
      // In a real implementation, we would remove the folder from config here
      console.log('Remove folder:', folderPath);
      // For now, we'll just show an alert
      alert(`Would remove folder: ${folderPath}`);
    },
    getFolderName(folderPath) {
      return folderPath.split('/').pop();
    },
    async toggleFolder(folderPath) {
      const index = this.expandedFolders.indexOf(folderPath);
      if (index > -1) {
        // Collapse folder
        this.expandedFolders.splice(index, 1);
      } else {
        // Expand folder
        this.expandedFolders.push(folderPath);
        // Load folder contents
        await this.loadFolderContents(folderPath);
      }
    },
    async loadFolderContents(folderPath) {
      try {
        // In a real implementation, we would call an IPC method to get folder contents
        // For now, we'll simulate with mock data
        this.folderContents[folderPath] = [
          { name: 'document1.txt', type: 'file', size: 1024 },
          { name: 'document2.pdf', type: 'file', size: 2048000 },
          { name: 'subfolder', type: 'folder' },
          { name: 'image.jpg', type: 'file', size: 5120000 }
        ];
      } catch (error) {
        console.error('Error loading folder contents:', error);
        this.folderContents[folderPath] = [];
      }
    },
    formatFileSize(bytes) {
      if (bytes === 0) return '0 Bytes';
      const k = 1024;
      const sizes = ['Bytes', 'KB', 'MB', 'GB'];
      const i = Math.floor(Math.log(bytes) / Math.log(k));
      return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }
  }
}
</script>

<style scoped>
.folder-tree {
  max-height: 600px;
  overflow-y: auto;
}

.folder-item {
  border: 1px solid #e5e7eb;
  border-radius: 0.5rem;
}

.folder-header {
  border-bottom: 1px solid #e5e7eb;
}

.file-item {
  border-bottom: 1px solid #f3f4f6;
}

.file-item:last-child {
  border-bottom: none;
}
</style>