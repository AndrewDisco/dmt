// Offline Queue - Persistent queue for API requests when offline
const fs = require('fs');
const path = require('path');
const { app } = require('electron');
const crypto = require('crypto');
const { getAppConfig } = require('../config/AppConfig');

class OfflineQueue {
  constructor() {
    this.queueFilePath = this.getQueueFilePath();

    // Load configuration from AppConfig
    const appConfig = getAppConfig();
    this.maxQueueSize = appConfig.get('offline.queueMaxSize') || 100;
    const maxAgeDays = appConfig.get('offline.queueMaxAgeDays') || 7;
    this.maxAge = maxAgeDays * 24 * 60 * 60 * 1000; // Convert days to milliseconds
  }

  // Get queue file path
  getQueueFilePath() {
    try {
      const userDataPath = app.getPath('userData');
      return path.join(userDataPath, 'data', 'offline-queue.json');
    } catch (error) {
      // Fallback for testing
      const os = require('os');
      const fallbackPath = path.join(os.homedir(), '.ipto-dmt');
      return path.join(fallbackPath, 'data', 'offline-queue.json');
    }
  }

  // Load queue from disk
  async loadQueue() {
    try {
      if (!fs.existsSync(this.queueFilePath)) {
        return [];
      }

      const data = fs.readFileSync(this.queueFilePath, 'utf8');
      const queue = JSON.parse(data);

      // Filter out expired items
      const now = Date.now();
      const validQueue = queue.filter(item => {
        const age = now - item.timestamp;
        return age < this.maxAge;
      });

      // If we filtered items, save the cleaned queue
      if (validQueue.length !== queue.length) {
        await this.saveQueue(validQueue);
      }

      return validQueue;
    } catch (error) {
      console.error('Error loading queue:', error);
      return [];
    }
  }

  // Save queue to disk
  async saveQueue(queue) {
    try {
      // Ensure directory exists
      const dir = path.dirname(this.queueFilePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      // Write queue to file
      fs.writeFileSync(
        this.queueFilePath,
        JSON.stringify(queue, null, 2),
        'utf8'
      );

      return true;
    } catch (error) {
      console.error('Error saving queue:', error);
      return false;
    }
  }

  // Add request to queue
  async enqueue(request) {
    try {
      // Validate request object
      if (!request || typeof request !== 'object') {
        console.error('Invalid request object passed to enqueue');
        return null;
      }

      // Extract URL from various possible locations
      const url = request.url || request.baseURL || 'unknown';
      const method = (request.method || 'GET').toUpperCase();

      const queue = await this.loadQueue();

      // Check queue size limit
      if (queue.length >= this.maxQueueSize) {
        console.warn(`Queue size limit reached (${this.maxQueueSize}). Removing oldest item.`);
        queue.shift(); // Remove oldest
      }

      // Create queue item
      const queueItem = {
        id: crypto.randomUUID(),
        url: url,
        method: method,
        data: request.data,
        headers: this.sanitizeHeaders(request.headers),
        params: request.params,
        timestamp: Date.now(),
        retryCount: 0
      };

      // Add to queue
      queue.push(queueItem);

      // Save to disk
      await this.saveQueue(queue);

      console.log(`Request queued: ${method} ${url}`);
      return queueItem.id;
    } catch (error) {
      console.error('Error enqueueing request:', error);
      return null;
    }
  }

  // Get all queued requests
  async getAll() {
    return await this.loadQueue();
  }

  // Get queue size
  async size() {
    const queue = await this.loadQueue();
    return queue.length;
  }

  // Remove request from queue by ID
  async remove(id) {
    try {
      const queue = await this.loadQueue();
      const filteredQueue = queue.filter(item => item.id !== id);

      if (filteredQueue.length === queue.length) {
        // ID not found
        return false;
      }

      await this.saveQueue(filteredQueue);
      console.log(`Request removed from queue: ${id}`);
      return true;
    } catch (error) {
      console.error('Error removing from queue:', error);
      return false;
    }
  }

  // Increment retry count for a request
  async incrementRetryCount(id) {
    try {
      const queue = await this.loadQueue();
      const item = queue.find(item => item.id === id);

      if (!item) {
        return false;
      }

      item.retryCount++;

      // If retry count exceeds limit, remove from queue
      if (item.retryCount > 3) {
        console.log(`Request ${id} exceeded retry limit, removing from queue`);
        return await this.remove(id);
      }

      await this.saveQueue(queue);
      return true;
    } catch (error) {
      console.error('Error incrementing retry count:', error);
      return false;
    }
  }

  // Clear entire queue
  async clear() {
    try {
      await this.saveQueue([]);
      console.log('Queue cleared');
      return true;
    } catch (error) {
      console.error('Error clearing queue:', error);
      return false;
    }
  }

  // Get queue statistics
  async getStats() {
    try {
      const queue = await this.loadQueue();

      if (queue.length === 0) {
        return {
          size: 0,
          oldestTimestamp: null,
          newestTimestamp: null,
          byMethod: {}
        };
      }

      const timestamps = queue.map(item => item.timestamp);
      const methods = queue.reduce((acc, item) => {
        acc[item.method] = (acc[item.method] || 0) + 1;
        return acc;
      }, {});

      return {
        size: queue.length,
        oldestTimestamp: Math.min(...timestamps),
        newestTimestamp: Math.max(...timestamps),
        byMethod: methods
      };
    } catch (error) {
      console.error('Error getting queue stats:', error);
      return null;
    }
  }

  // Sanitize headers (remove sensitive data)
  sanitizeHeaders(headers) {
    if (!headers) {
      return {};
    }

    const sanitized = { ...headers };

    // Remove authorization header (will be re-added when request is retried)
    delete sanitized.Authorization;
    delete sanitized.authorization;

    return sanitized;
  }

  // Check if request should be queued (based on method and endpoint)
  shouldQueue(request) {
    // Don't queue GET requests (they can be retried easily)
    if (request.method.toUpperCase() === 'GET') {
      return false;
    }

    // Don't queue authentication requests (they're time-sensitive)
    if (request.url && request.url.includes('/auth/')) {
      return false;
    }

    // Don't queue stats (not critical)
    if (request.url && request.url.includes('/stats/')) {
      return false;
    }

    // Queue everything else (POST, PUT, PATCH, DELETE)
    return true;
  }
}

module.exports = OfflineQueue;
