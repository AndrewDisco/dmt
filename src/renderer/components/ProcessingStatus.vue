<template>
  <div class="processing-status bg-white rounded-lg shadow-md p-6 mt-6">
    <h2 class="text-2xl font-semibold mb-4">Processing Status</h2>
    
    <!-- Processing summary -->
    <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
      <div class="bg-blue-50 p-4 rounded-lg">
        <div class="text-sm text-blue-700 font-medium">Pending</div>
        <div class="text-2xl font-bold">{{ processingStats.pending }}</div>
      </div>
      <div class="bg-yellow-50 p-4 rounded-lg">
        <div class="text-sm text-yellow-700 font-medium">Processing</div>
        <div class="text-2xl font-bold">{{ processingStats.processing }}</div>
      </div>
      <div class="bg-green-50 p-4 rounded-lg">
        <div class="text-sm text-green-700 font-medium">Completed</div>
        <div class="text-2xl font-bold">{{ processingStats.completed }}</div>
      </div>
      <div class="bg-red-50 p-4 rounded-lg">
        <div class="text-sm text-red-700 font-medium">Failed</div>
        <div class="text-2xl font-bold">{{ processingStats.failed }}</div>
      </div>
    </div>
    
    <!-- Processing queue -->
    <div class="border border-gray-300 rounded-lg">
      <div class="p-3 bg-gray-100 border-b border-gray-300 font-medium">
        Processing Queue
      </div>
      <div class="max-h-96 overflow-y-auto">
        <div 
          v-if="processingQueue.length === 0" 
          class="p-4 text-gray-500 text-center"
        >
          No files in processing queue
        </div>
        <div 
          v-for="item in processingQueue" 
          :key="item.id"
          class="flex items-center justify-between p-3 border-b border-gray-100 hover:bg-gray-50"
        >
          <div class="flex items-center">
            <span class="mr-2">
              <span v-if="item.status === 'pending'">🟡</span>
              <span v-else-if="item.status === 'processing'">🔵</span>
              <span v-else-if="item.status === 'completed'">🟢</span>
              <span v-else-if="item.status === 'failed'">🔴</span>
            </span>
            <span class="truncate max-w-xs">{{ getFileName(item.filepath) }}</span>
          </div>
          <div class="flex items-center">
            <span 
              class="text-sm px-2 py-1 rounded mr-2"
              :class="{
                'bg-yellow-100 text-yellow-800': item.status === 'pending',
                'bg-blue-100 text-blue-800': item.status === 'processing',
                'bg-green-100 text-green-800': item.status === 'completed',
                'bg-red-100 text-red-800': item.status === 'failed'
              }"
            >
              {{ item.status }}
            </span>
            <span v-if="item.quality_score" class="text-sm text-gray-600">
              {{ (item.quality_score * 100).toFixed(1) }}%
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'ProcessingStatus',
  data() {
    return {
      processingStats: {
        pending: 0,
        processing: 0,
        completed: 0,
        failed: 0
      },
      processingQueue: []
    }
  },
  async mounted() {
    // Load initial processing status
    await this.updateProcessingStatus();
    
    // Set up periodic updates
    setInterval(this.updateProcessingStatus, 5000);
  },
  methods: {
    async updateProcessingStatus() {
      try {
        const status = await window.electronAPI.getProcessingStatus();
        if (status.success) {
          // Update processing queue
          this.processingQueue = status.pendingFiles || [];
          
          // Calculate stats
          const stats = {
            pending: 0,
            processing: 0,
            completed: 0,
            failed: 0
          };
          
          this.processingQueue.forEach(item => {
            stats[item.status] = (stats[item.status] || 0) + 1;
          });
          
          this.processingStats = stats;
        }
      } catch (error) {
        console.error('Error updating processing status:', error);
      }
    },
    getFileName(filePath) {
      return filePath.split('/').pop();
    }
  }
}
</script>

<style scoped>
/* Custom styling for the processing status component */
</style>