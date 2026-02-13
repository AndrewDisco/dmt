// API Client - Centralized HTTP client with interceptors, token management, and offline queue
const axios = require('axios');
const { EventEmitter } = require('events');
const TokenManager = require('./TokenManager');
const OfflineQueue = require('./OfflineQueue');
const { getAppConfig } = require('../config/AppConfig');
const { getDeviceIdentifier } = require('../device/DeviceIdentifier');

class ApiClient extends EventEmitter {
  constructor() {
    super();

    this.tokenManager = new TokenManager();
    this.offlineQueue = new OfflineQueue();
    this.deviceIdentifier = getDeviceIdentifier();
    this.isOnline = true;

    // Load configuration from AppConfig
    const appConfig = getAppConfig();
    this.baseURL = appConfig.getApiBaseUrl();
    this.timeout = appConfig.getApiTimeout();

    // Create axios instance
    this.client = axios.create({
      baseURL: this.baseURL,
      timeout: this.timeout,
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': `IPTO-DMT-Desktop/${this.getAppVersion()}`
      }
    });

    // Setup interceptors
    this.setupRequestInterceptor();
    this.setupResponseInterceptor();

    // Monitor network status
    this.monitorNetworkStatus();

    console.log(`ApiClient initialized with baseURL: ${this.baseURL}`);
  }

  // Request interceptor - add auth token and device headers
  setupRequestInterceptor() {
    this.client.interceptors.request.use(
      async (config) => {
        // Add access token if available
        const accessToken = await this.tokenManager.getAccessToken();
        if (accessToken) {
          config.headers.Authorization = `Bearer ${accessToken}`;
        }

        // Add device headers (hardware_id, installation_id, platform, app_version)
        const deviceHeaders = await this.deviceIdentifier.getDeviceHeaders();
        Object.assign(config.headers, deviceHeaders);

        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );
  }

  // Response interceptor - handle token refresh and errors
  setupResponseInterceptor() {
    this.client.interceptors.response.use(
      (response) => {
        // Successful response
        return response;
      },
      async (error) => {
        const originalRequest = error.config;

        // Handle network errors (offline)
        if (!error.response) {
          const skipOfflineQueue = originalRequest && originalRequest.skipOfflineQueue;
          if (!skipOfflineQueue) {
            console.log('Network error detected, queuing request for later');
            await this.offlineQueue.enqueue(originalRequest);
            this.emit('request-queued', originalRequest);
          } else {
            console.log('Network error detected, dropping request (skipOfflineQueue)');
          }

          // Return a user-friendly error
          const friendlyError = new Error(skipOfflineQueue
            ? 'Unable to connect to IPTO servers. Request dropped while offline.'
            : 'Unable to connect to IPTO servers. Request queued for when connection is restored.');
          friendlyError.isOffline = true;
          return Promise.reject(friendlyError);
        }

        // Handle 401 Unauthorized - try to refresh token
        if (error.response.status === 401 && !originalRequest._retry) {
          originalRequest._retry = true;

          try {
            const refreshToken = await this.tokenManager.getRefreshToken();
            if (!refreshToken) {
              throw new Error('No refresh token available');
            }

            // Get device identifiers for refresh request
            const devicePayload = await this.deviceIdentifier.getDevicePayload();

            // Attempt token refresh with device validation
            const response = await axios.post(
              `${this.baseURL}/api/v1/auth/device/refresh`,
              {
                refresh_token: refreshToken,
                hardware_id: devicePayload.hardware_id,
                installation_id: devicePayload.installation_id
              },
              { timeout: 10000 }
            );

            if (response.data.access_token) {
              // Save new tokens (API may return new refresh token)
              await this.tokenManager.saveTokens(
                response.data.access_token,
                response.data.refresh_token || refreshToken
              );

              // Retry original request with new token
              originalRequest.headers.Authorization = `Bearer ${response.data.access_token}`;
              return this.client.request(originalRequest);
            }
          } catch (refreshError) {
            console.error('Token refresh failed:', refreshError.message);

            // Clear tokens and emit event for logout
            await this.tokenManager.clearTokens();
            this.emit('authentication-failed');

            const friendlyError = new Error('Your session has expired. Please sign in again.');
            friendlyError.requiresAuth = true;
            return Promise.reject(friendlyError);
          }
        }

        // Handle 429 Rate Limit
        if (error.response.status === 429) {
          const retryAfter = error.response.headers['retry-after'] || 60;
          console.log(`Rate limited. Retry after ${retryAfter} seconds`);

          const friendlyError = new Error('Too many requests. Please try again in a moment.');
          friendlyError.retryAfter = retryAfter;
          return Promise.reject(friendlyError);
        }

        // Handle other errors with generic message but log details
        const detailedError = {
          status: error.response?.status,
          statusText: error.response?.statusText,
          data: error.response?.data,
          url: originalRequest.url,
          method: originalRequest.method,
          timestamp: new Date().toISOString()
        };

        console.error('API Error:', JSON.stringify(detailedError, null, 2));

        // Send error to stats service for monitoring
        this.emit('api-error', detailedError);

        // Return generic user-friendly message
        let friendlyMessage = 'An error occurred while connecting to IPTO servers. Please try again.';

        if (error.response.status >= 500) {
          friendlyMessage = 'IPTO servers are temporarily unavailable. Please try again later.';
        } else if (error.response.status === 403) {
          friendlyMessage = 'You do not have permission to perform this action. Please check your subscription.';
        } else if (error.response.status === 404) {
          friendlyMessage = 'The requested resource was not found.';
        }

        const friendlyError = new Error(friendlyMessage);
        friendlyError.originalError = detailedError;
        return Promise.reject(friendlyError);
      }
    );
  }

  // Monitor network status
  monitorNetworkStatus() {
    // Check online status periodically
    setInterval(async () => {
      const wasOnline = this.isOnline;
      this.isOnline = await this.checkConnection();

      if (!wasOnline && this.isOnline) {
        console.log('Connection restored, processing queued requests');
        this.emit('connection-restored');
        await this.processQueuedRequests();
      } else if (wasOnline && !this.isOnline) {
        console.log('Connection lost');
        this.emit('connection-lost');
      }
    }, 30000); // Check every 30 seconds
  }

  // Check if we can connect to API
  async checkConnection() {
    try {
      const response = await axios.get(`${this.baseURL}/health`, {
        timeout: 5000
      });
      return response.status === 200;
    } catch (error) {
      return false;
    }
  }

  // Process queued requests when connection is restored
  async processQueuedRequests() {
    const queue = await this.offlineQueue.getAll();

    if (queue.length === 0) {
      return;
    }

    console.log(`Processing ${queue.length} queued requests`);

    for (const request of queue) {
      try {
        await this.client.request(request);
        await this.offlineQueue.remove(request.id);
        this.emit('queued-request-success', request);
      } catch (error) {
        console.error('Failed to process queued request:', error.message);
        // Keep in queue for next attempt
      }
    }
  }

  // HTTP Methods with error handling

  async get(url, config = {}) {
    try {
      const response = await this.client.get(url, config);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async post(url, data, config = {}) {
    try {
      const response = await this.client.post(url, data, config);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async put(url, data, config = {}) {
    try {
      const response = await this.client.put(url, data, config);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async patch(url, data, config = {}) {
    try {
      const response = await this.client.patch(url, data, config);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async delete(url, config = {}) {
    try {
      const response = await this.client.delete(url, config);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Handle errors consistently
  handleError(error) {
    if (error.isOffline) {
      // Already handled as offline error
      return error;
    }

    if (error.requiresAuth) {
      // Authentication required
      return error;
    }

    // Generic error
    return error;
  }

  // Helper methods

  getAppVersion() {
    try {
      const pkg = require('../../../../package.json');
      return pkg.version || '1.0.0';
    } catch (error) {
      return '1.0.0';
    }
  }

  /**
   * Get device ID (installation_id) - backwards compatible method
   * @deprecated Use deviceIdentifier.getInstallationId() instead
   */
  getDeviceId() {
    return this.deviceIdentifier.getInstallationId();
  }

  /**
   * Get hardware ID for device fingerprinting
   */
  async getHardwareId() {
    return await this.deviceIdentifier.getHardwareId();
  }

  /**
   * Get device identifier instance for direct access
   */
  getDeviceIdentifier() {
    return this.deviceIdentifier;
  }

  // Update base URL (for settings)
  updateBaseURL(newBaseURL) {
    this.baseURL = newBaseURL;
    this.client.defaults.baseURL = newBaseURL;

    // Save to config
    const { loadConfig, saveConfig } = require('../../config');
    const config = loadConfig();
    if (!config.api) {
      config.api = {};
    }
    config.api.baseUrl = newBaseURL;
    saveConfig(config);

    console.log(`API base URL updated to: ${newBaseURL}`);
  }

  // Get authentication status
  async isAuthenticated() {
    const accessToken = await this.tokenManager.getAccessToken();
    return !!accessToken;
  }

  // Get current user
  async getCurrentUser() {
    return await this.tokenManager.getUser();
  }
}

// Singleton instance
let apiClientInstance = null;

function getApiClient() {
  if (!apiClientInstance) {
    apiClientInstance = new ApiClient();
  }
  return apiClientInstance;
}

module.exports = {
  ApiClient,
  getApiClient
};
