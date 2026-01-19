// Authentication Service - Magic link authentication with JWT and polling-based verification
const { EventEmitter } = require('events');
const { getApiClient } = require('../api/ApiClient');
const { getDeviceIdentifier } = require('../device/DeviceIdentifier');
const { loadConfig, saveConfig } = require('../../config');
const os = require('os');

class AuthService extends EventEmitter {
  constructor() {
    super();
    this.apiClient = getApiClient();
    this.deviceIdentifier = getDeviceIdentifier();

    // Polling state
    this.pollTimer = null;
    this.pollStartTime = null;
    this.POLL_INTERVAL = 3000;      // 3 seconds
    this.POLL_TIMEOUT = 15 * 60000; // 15 minutes

    // Listen for auth failures from ApiClient
    this.apiClient.on('authentication-failed', () => {
      this.handleAuthenticationFailed();
    });
  }

  /**
   * Get device information for API requests
   * Includes hardware_id and installation_id as required by the API
   */
  async getDeviceInfo() {
    try {
      const devicePayload = await this.deviceIdentifier.getDevicePayload();
      const pkg = require('../../../../package.json');

      return {
        ...devicePayload,
        arch: process.arch,
        hostname: os.hostname(),
        full_name: null // Will be set by caller if provided
      };
    } catch (error) {
      console.error('Error getting device info:', error);
      // Fallback with basic info
      return {
        hardware_id: await this.deviceIdentifier.getHardwareId(),
        installation_id: this.deviceIdentifier.getInstallationId(),
        platform: this.deviceIdentifier.getPlatform(),
        app_version: this.deviceIdentifier.getAppVersion()
      };
    }
  }

  /**
   * Request magic link (send email)
   * Returns session_token for polling
   */
  async requestMagicLink(email, fullName = null) {
    try {
      console.log(`Requesting magic link for: ${email}`);

      const deviceInfo = await this.getDeviceInfo();

      const requestBody = {
        email,
        hardware_id: deviceInfo.hardware_id,
        installation_id: deviceInfo.installation_id,
        device_name: deviceInfo.device_name,
        platform: deviceInfo.platform,
        platform_version: deviceInfo.platform_version,
        app_version: deviceInfo.app_version
      };

      // Include full_name if provided (for new registrations)
      if (fullName) {
        requestBody.full_name = fullName;
      }

      const response = await this.apiClient.post('/api/v1/auth/device/magic-link', requestBody);

      if (response.session_token) {
        this.emit('magic-link-sent', {
          email,
          session_token: response.session_token,
          expires_at: response.expires_at
        });

        return {
          success: true,
          session_token: response.session_token,
          message: response.message || `Magic link sent to ${email}`,
          expires_at: response.expires_at
        };
      }

      return {
        success: false,
        error: response.message || 'Failed to send magic link'
      };
    } catch (error) {
      console.error('Error requesting magic link:', error);

      return {
        success: false,
        error: error.message || 'Failed to send magic link. Please try again.'
      };
    }
  }

  /**
   * Start polling for authentication status
   * Polls every 3 seconds for up to 15 minutes
   */
  startAuthPolling(sessionToken) {
    if (this.pollTimer) {
      this.stopAuthPolling();
    }

    console.log('Starting auth polling');
    this.pollStartTime = Date.now();

    // Start polling interval
    this.pollTimer = setInterval(async () => {
      await this._pollAuthStatus(sessionToken);
    }, this.POLL_INTERVAL);

    // Initial poll immediately
    this._pollAuthStatus(sessionToken);

    return { success: true, message: 'Polling started' };
  }

  /**
   * Stop authentication polling
   */
  stopAuthPolling() {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
    this.pollStartTime = null;
    console.log('Auth polling stopped');
  }

  /**
   * Internal: Poll authentication status
   */
  async _pollAuthStatus(sessionToken) {
    // Check timeout
    if (Date.now() - this.pollStartTime > this.POLL_TIMEOUT) {
      this.stopAuthPolling();
      console.log('Auth polling timeout');
      this.emit('auth-polling-timeout');
      return;
    }

    try {
      const response = await this.apiClient.get(`/api/v1/auth/device/status/${sessionToken}`);

      if (response.status === 'pending') {
        this.emit('auth-polling-status', { status: 'pending', message: response.message });
        return;
      }

      if (response.status === 'verified' && response.access_token) {
        // Success! Stop polling and handle the response
        this.stopAuthPolling();
        await this._handlePollSuccess(response);
        return;
      }

      if (response.status === 'expired') {
        this.stopAuthPolling();
        console.log('Auth session expired');
        this.emit('auth-polling-error', {
          error: response.message || 'Session expired. Please request a new magic link.'
        });
        return;
      }

      // Handle "verified" without tokens (tokens already retrieved)
      if (response.status === 'verified' && !response.access_token) {
        this.stopAuthPolling();
        this.emit('auth-polling-error', {
          error: 'Tokens already retrieved. Please request a new magic link.'
        });
        return;
      }

    } catch (error) {
      console.error('Auth polling error:', error);
      // Don't stop polling on network errors - keep trying
      this.emit('auth-polling-status', { status: 'error', message: error.message });
    }
  }

  /**
   * Internal: Handle successful authentication from polling
   */
  async _handlePollSuccess(response) {
    console.log('Authentication successful via polling');

    // Save tokens
    await this.apiClient.tokenManager.saveTokens(
      response.access_token,
      response.refresh_token,
      response.user
    );

    // Save user to config
    const config = loadConfig();
    config.auth = {
      userId: response.user.id,
      email: response.user.email,
      subscriptionTier: response.user.subscription_tier,
      lastSync: new Date().toISOString()
    };
    saveConfig(config);

    // Auto-claim device after successful login
    try {
      await this.claimDevice();
    } catch (err) {
      console.warn('Auto device claim failed (non-critical):', err.message);
    }

    this.emit('authenticated', response.user);
    this.emit('auth-polling-complete', { user: response.user });
  }

  /**
   * Claim device for the authenticated user
   * Called automatically after login
   */
  async claimDevice() {
    try {
      const devicePayload = await this.deviceIdentifier.getDevicePayload();

      const response = await this.apiClient.post('/api/v1/telemetry/claim', {
        hardware_id: devicePayload.hardware_id,
        installation_id: devicePayload.installation_id
      });

      console.log('Device claimed successfully');
      return response;
    } catch (error) {
      // 409 Conflict means device already claimed by this user - that's OK
      if (error.originalError?.status === 409) {
        console.log('Device already claimed by this user');
        return { success: true, message: 'Device already claimed' };
      }
      throw error;
    }
  }

  /**
   * Verify magic link token (legacy method - for backwards compatibility)
   * Now just returns an error directing users to use polling
   * @deprecated Use startAuthPolling instead
   */
  async verifyMagicLink(token) {
    console.warn('verifyMagicLink is deprecated - use startAuthPolling instead');
    return {
      success: false,
      error: 'Direct verification not supported. Use startAuthPolling with the session_token.'
    };
  }

  /**
   * Get current authentication status
   */
  async getAuthStatus() {
    try {
      const isAuthenticated = await this.apiClient.isAuthenticated();
      const user = await this.apiClient.getCurrentUser();

      return {
        isAuthenticated,
        user
      };
    } catch (error) {
      console.error('Error getting auth status:', error);
      return {
        isAuthenticated: false,
        user: null
      };
    }
  }

  /**
   * Get current user
   */
  async getCurrentUser() {
    try {
      return await this.apiClient.getCurrentUser();
    } catch (error) {
      console.error('Error getting current user:', error);
      return null;
    }
  }

  /**
   * Refresh user data from API
   */
  async refreshUserData() {
    try {
      const isAuthenticated = await this.apiClient.isAuthenticated();
      if (!isAuthenticated) {
        return {
          success: false,
          error: 'Not authenticated'
        };
      }

      // Fetch updated user data
      const response = await this.apiClient.get('/api/v1/auth/me');

      if (response && response.id) {
        // Update stored user data
        await this.apiClient.tokenManager.updateUser(response);

        // Update config
        const config = loadConfig();
        config.auth = {
          userId: response.id,
          email: response.email,
          subscriptionTier: response.subscription_tier,
          lastSync: new Date().toISOString()
        };
        saveConfig(config);

        this.emit('user-updated', response);

        return {
          success: true,
          user: response
        };
      }

      return {
        success: false,
        error: 'Failed to refresh user data'
      };
    } catch (error) {
      console.error('Error refreshing user data:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Logout
   */
  async logout() {
    try {
      console.log('Logging out');

      // Stop any active polling
      this.stopAuthPolling();

      // Get device info for logout request
      const devicePayload = await this.deviceIdentifier.getDevicePayload();

      // Call logout endpoint (best effort, don't fail if offline)
      try {
        await this.apiClient.post('/api/v1/auth/device/logout', {
          hardware_id: devicePayload.hardware_id,
          installation_id: devicePayload.installation_id
        });
      } catch (error) {
        console.warn('Logout API call failed (continuing anyway):', error.message);
      }

      // Clear tokens
      await this.apiClient.tokenManager.clearTokens();

      // Clear auth from config
      const config = loadConfig();
      delete config.auth;
      saveConfig(config);

      console.log('Logout successful');

      this.emit('logged-out');

      return {
        success: true
      };
    } catch (error) {
      console.error('Error during logout:', error);

      // Still clear local tokens even if API call failed
      await this.apiClient.tokenManager.clearTokens();
      const config = loadConfig();
      delete config.auth;
      saveConfig(config);

      return {
        success: true // Return success since we cleared locally
      };
    }
  }

  /**
   * Handle authentication failure (from token refresh failure)
   */
  async handleAuthenticationFailed() {
    console.log('Authentication failed, clearing session');

    // Stop any active polling
    this.stopAuthPolling();

    // Clear auth data
    const config = loadConfig();
    delete config.auth;
    saveConfig(config);

    this.emit('session-expired');
  }

  /**
   * Check if user has specific subscription tier
   */
  async hasSubscriptionTier(minTier) {
    try {
      const user = await this.getCurrentUser();
      if (!user || !user.subscription_tier) {
        return false;
      }

      const tiers = ['free', 'pro', 'enterprise'];
      const userTierIndex = tiers.indexOf(user.subscription_tier.toLowerCase());
      const minTierIndex = tiers.indexOf(minTier.toLowerCase());

      return userTierIndex >= minTierIndex;
    } catch (error) {
      console.error('Error checking subscription tier:', error);
      return false;
    }
  }

  /**
   * Require authentication (throws error if not authenticated)
   */
  async requireAuth() {
    const isAuthenticated = await this.apiClient.isAuthenticated();
    if (!isAuthenticated) {
      const error = new Error('This feature requires authentication. Please sign in.');
      error.requiresAuth = true;
      throw error;
    }
  }

  /**
   * Require specific subscription tier
   */
  async requireSubscription(minTier) {
    await this.requireAuth();

    const hasTier = await this.hasSubscriptionTier(minTier);
    if (!hasTier) {
      const user = await this.getCurrentUser();
      const currentTier = user?.subscription_tier || 'free';

      const error = new Error(
        `This feature requires a ${minTier} subscription. You are currently on ${currentTier}.`
      );
      error.requiresUpgrade = true;
      error.currentTier = currentTier;
      error.requiredTier = minTier;
      throw error;
    }
  }

  /**
   * Check if polling is active
   */
  isPolling() {
    return this.pollTimer !== null;
  }

  /**
   * Get polling status
   */
  getPollingStatus() {
    if (!this.pollTimer) {
      return { active: false };
    }

    const elapsed = Date.now() - this.pollStartTime;
    const remaining = Math.max(0, this.POLL_TIMEOUT - elapsed);

    return {
      active: true,
      elapsed,
      remaining,
      timeoutAt: new Date(this.pollStartTime + this.POLL_TIMEOUT).toISOString()
    };
  }
}

// Singleton instance
let authServiceInstance = null;

function getAuthService() {
  if (!authServiceInstance) {
    authServiceInstance = new AuthService();
  }
  return authServiceInstance;
}

module.exports = {
  AuthService,
  getAuthService
};
