// Authentication Service - Magic link authentication with JWT
const { EventEmitter } = require('events');
const { getApiClient } = require('../api/ApiClient');
const { loadConfig, saveConfig } = require('../../config');
const os = require('os');

class AuthService extends EventEmitter {
  constructor() {
    super();
    this.apiClient = getApiClient();

    // Listen for auth failures from ApiClient
    this.apiClient.on('authentication-failed', () => {
      this.handleAuthenticationFailed();
    });
  }

  // Get device information
  getDeviceInfo() {
    try {
      const pkg = require('../../../../package.json');
      return {
        platform: process.platform,
        arch: process.arch,
        app_version: pkg.version || '1.0.0',
        device_id: this.apiClient.getDeviceId(),
        os_version: os.release(),
        hostname: os.hostname()
      };
    } catch (error) {
      console.error('Error getting device info:', error);
      return {
        platform: process.platform,
        app_version: '1.0.0',
        device_id: this.apiClient.getDeviceId()
      };
    }
  }

  // Request magic link (send email)
  async requestMagicLink(email) {
    try {
      console.log(`Requesting magic link for: ${email}`);

      const response = await this.apiClient.post('/api/v1/auth/request-magic-link', {
        email,
        device_info: this.getDeviceInfo()
      });

      if (response.success) {
        this.emit('magic-link-sent', {
          email,
          expires_in: response.expires_in
        });

        return {
          success: true,
          message: response.message || `Magic link sent to ${email}`,
          expires_in: response.expires_in
        };
      }

      return {
        success: false,
        error: 'Failed to send magic link'
      };
    } catch (error) {
      console.error('Error requesting magic link:', error);

      return {
        success: false,
        error: error.message || 'Failed to send magic link. Please try again.'
      };
    }
  }

  // Verify magic link token
  async verifyMagicLink(token) {
    try {
      console.log('Verifying magic link token');

      const response = await this.apiClient.post('/api/v1/auth/verify-magic-link', {
        token,
        device_info: this.getDeviceInfo()
      });

      if (response.success && response.access_token) {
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

        console.log('Authentication successful');

        this.emit('authenticated', response.user);

        return {
          success: true,
          user: response.user
        };
      }

      return {
        success: false,
        error: 'Invalid or expired magic link'
      };
    } catch (error) {
      console.error('Error verifying magic link:', error);

      return {
        success: false,
        error: error.message || 'Failed to verify magic link. The link may have expired.'
      };
    }
  }

  // Get current authentication status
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

  // Get current user
  async getCurrentUser() {
    try {
      return await this.apiClient.getCurrentUser();
    } catch (error) {
      console.error('Error getting current user:', error);
      return null;
    }
  }

  // Refresh user data from API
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
      const response = await this.apiClient.get('/api/v1/profile');

      if (response.success && response.user) {
        // Update stored user data
        await this.apiClient.tokenManager.updateUser(response.user);

        // Update config
        const config = loadConfig();
        config.auth = {
          userId: response.user.id,
          email: response.user.email,
          subscriptionTier: response.user.subscription_tier,
          lastSync: new Date().toISOString()
        };
        saveConfig(config);

        this.emit('user-updated', response.user);

        return {
          success: true,
          user: response.user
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

  // Logout
  async logout() {
    try {
      console.log('Logging out');

      // Call logout endpoint (best effort, don't fail if offline)
      try {
        await this.apiClient.post('/api/v1/auth/logout');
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

  // Handle authentication failure (from token refresh failure)
  async handleAuthenticationFailed() {
    console.log('Authentication failed, clearing session');

    // Clear auth data
    const config = loadConfig();
    delete config.auth;
    saveConfig(config);

    this.emit('session-expired');
  }

  // Check if user has specific subscription tier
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

  // Require authentication (throws error if not authenticated)
  async requireAuth() {
    const isAuthenticated = await this.apiClient.isAuthenticated();
    if (!isAuthenticated) {
      const error = new Error('This feature requires authentication. Please sign in.');
      error.requiresAuth = true;
      throw error;
    }
  }

  // Require specific subscription tier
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
