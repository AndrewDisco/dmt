// Billing Service - Subscription and payment management via Stripe
const { EventEmitter } = require('events');
const { getApiClient } = require('../api/ApiClient');
const { getAuthService } = require('../auth/AuthService');
const { shell } = require('electron');

class BillingService extends EventEmitter {
  constructor() {
    super();
    this.apiClient = getApiClient();
    this.authService = getAuthService();
    this.subscriptionCache = null;
    this.cacheExpiry = null;
    this.cacheDuration = 5 * 60 * 1000; // 5 minutes
  }

  // Get current subscription
  async getSubscription(forceRefresh = false) {
    try {
      // Require authentication
      await this.authService.requireAuth();

      // Check cache
      if (!forceRefresh && this.subscriptionCache && this.cacheExpiry && Date.now() < this.cacheExpiry) {
        return {
          success: true,
          subscription: this.subscriptionCache.subscription,
          usage: this.subscriptionCache.usage,
          cached: true
        };
      }

      console.log('Fetching subscription from API');

      const response = await this.apiClient.get('/api/v1/billing/subscription');

      if (response.success) {
        // Update cache
        this.subscriptionCache = response;
        this.cacheExpiry = Date.now() + this.cacheDuration;

        this.emit('subscription-updated', response.subscription);

        return response;
      }

      return {
        success: false,
        error: 'Failed to fetch subscription'
      };
    } catch (error) {
      console.error('Error getting subscription:', error);

      if (error.requiresAuth) {
        return {
          success: false,
          error: 'Please sign in to view your subscription',
          requiresAuth: true
        };
      }

      return {
        success: false,
        error: error.message
      };
    }
  }

  // Create Stripe checkout session and open in browser
  async createCheckout(priceId, successUrl = 'ipto://billing/success', cancelUrl = 'ipto://billing/cancel') {
    try {
      // Require authentication
      await this.authService.requireAuth();

      console.log('Creating Stripe checkout session');

      const response = await this.apiClient.post('/api/v1/billing/checkout', {
        price_id: priceId,
        success_url: successUrl,
        cancel_url: cancelUrl
      });

      if (response.success && response.url) {
        // Open checkout URL in browser
        await shell.openExternal(response.url);

        this.emit('checkout-created', {
          session_id: response.session_id,
          price_id: priceId
        });

        return {
          success: true,
          session_id: response.session_id,
          url: response.url
        };
      }

      return {
        success: false,
        error: 'Failed to create checkout session'
      };
    } catch (error) {
      console.error('Error creating checkout:', error);

      if (error.requiresAuth) {
        return {
          success: false,
          error: 'Please sign in to upgrade your subscription',
          requiresAuth: true
        };
      }

      return {
        success: false,
        error: error.message
      };
    }
  }

  // Open Stripe customer portal in browser
  async openCustomerPortal(returnUrl = 'ipto://settings/billing') {
    try {
      // Require authentication
      await this.authService.requireAuth();

      console.log('Opening Stripe customer portal');

      const response = await this.apiClient.post('/api/v1/billing/portal', {
        return_url: returnUrl
      });

      if (response.success && response.url) {
        // Open portal URL in browser
        await shell.openExternal(response.url);

        this.emit('portal-opened');

        return {
          success: true,
          url: response.url
        };
      }

      return {
        success: false,
        error: 'Failed to open customer portal'
      };
    } catch (error) {
      console.error('Error opening customer portal:', error);

      if (error.requiresAuth) {
        return {
          success: false,
          error: 'Please sign in to manage your subscription',
          requiresAuth: true
        };
      }

      return {
        success: false,
        error: error.message
      };
    }
  }

  // Upgrade to Pro (monthly)
  async upgradeToProMonthly() {
    const { getAppConfig } = require('../config/AppConfig');
    const appConfig = getAppConfig();
    const priceId = appConfig.getStripePriceId('Pro', 'Monthly');
    return await this.createCheckout(priceId);
  }

  // Upgrade to Pro (yearly)
  async upgradeToProYearly() {
    const { getAppConfig } = require('../config/AppConfig');
    const appConfig = getAppConfig();
    const priceId = appConfig.getStripePriceId('Pro', 'Yearly');
    return await this.createCheckout(priceId);
  }

  // Upgrade to Enterprise (monthly)
  async upgradeToEnterpriseMonthly() {
    const { getAppConfig } = require('../config/AppConfig');
    const appConfig = getAppConfig();
    const priceId = appConfig.getStripePriceId('Enterprise', 'Monthly');
    return await this.createCheckout(priceId);
  }

  // Upgrade to Enterprise (yearly)
  async upgradeToEnterpriseYearly() {
    const { getAppConfig } = require('../config/AppConfig');
    const appConfig = getAppConfig();
    const priceId = appConfig.getStripePriceId('Enterprise', 'Yearly');
    return await this.createCheckout(priceId);
  }

  // Handle checkout success (called from deep link)
  async handleCheckoutSuccess(sessionId) {
    try {
      console.log(`Checkout successful: ${sessionId}`);

      // Clear subscription cache
      this.subscriptionCache = null;
      this.cacheExpiry = null;

      // Refresh subscription
      const subscription = await this.getSubscription(true);

      // Refresh user data
      await this.authService.refreshUserData();

      this.emit('checkout-success', subscription);

      return {
        success: true,
        subscription
      };
    } catch (error) {
      console.error('Error handling checkout success:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Handle checkout cancel (called from deep link)
  async handleCheckoutCancel() {
    console.log('Checkout cancelled');

    this.emit('checkout-cancelled');

    return {
      success: true,
      message: 'Checkout cancelled'
    };
  }

  // Get subscription tier info
  getSubscriptionTierInfo(tier) {
    const tiers = {
      free: {
        name: 'Free',
        price: 0,
        features: [
          'Local file processing',
          'Up to 100 files per month',
          'Standard licenses',
          '1GB storage',
          'Community support'
        ]
      },
      pro: {
        name: 'Pro',
        price: 29,
        priceYearly: 290,
        features: [
          'Unlimited file processing',
          'Gold licenses',
          'Cloud license sync',
          '50GB storage',
          'Priority processing',
          'Email support',
          '100 TURN sessions/month'
        ]
      },
      enterprise: {
        name: 'Enterprise',
        price: 99,
        priceYearly: 990,
        features: [
          'Everything in Pro',
          'Platinum licenses',
          'Commercial revenue sharing (70%)',
          'Unlimited storage',
          'Unlimited TURN',
          'Dedicated support',
          'SLA guarantee'
        ]
      }
    };

    return tiers[tier?.toLowerCase()] || tiers.free;
  }

  // Check if feature is available for current subscription
  async isFeatureAvailable(featureName) {
    try {
      const subscription = await this.getSubscription();

      if (!subscription.success) {
        return false;
      }

      const tier = subscription.subscription?.tier || 'free';

      const featureMatrix = {
        'cloud_license_sync': ['pro', 'enterprise'],
        'gold_licenses': ['pro', 'enterprise'],
        'platinum_licenses': ['enterprise'],
        'revenue_sharing': ['enterprise'],
        'unlimited_storage': ['enterprise'],
        'unlimited_turn': ['enterprise'],
        'priority_processing': ['pro', 'enterprise']
      };

      const allowedTiers = featureMatrix[featureName] || [];
      return allowedTiers.includes(tier);
    } catch (error) {
      console.error('Error checking feature availability:', error);
      return false;
    }
  }

  // Clear subscription cache
  clearCache() {
    this.subscriptionCache = null;
    this.cacheExpiry = null;
  }

  // Get usage stats
  async getUsageStats() {
    try {
      const subscription = await this.getSubscription();

      if (!subscription.success) {
        return null;
      }

      return subscription.usage;
    } catch (error) {
      console.error('Error getting usage stats:', error);
      return null;
    }
  }
}

// Singleton instance
let billingServiceInstance = null;

function getBillingService() {
  if (!billingServiceInstance) {
    billingServiceInstance = new BillingService();
  }
  return billingServiceInstance;
}

module.exports = {
  BillingService,
  getBillingService
};
