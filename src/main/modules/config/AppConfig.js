// Application Configuration Manager
// Loads configuration from multiple sources with priority order:
// 1. Environment variables (highest priority)
// 2. Build-time configuration file
// 3. Runtime user configuration (config.json)
// 4. Default values (lowest priority)

const path = require('path');
const fs = require('fs');

const API_MODE_URLS = {
  production: 'https://api.ipto.ai',
  staging: 'https://dev-api.ipto.ai',
  local: 'https://localhost:8000'
};

class AppConfig {
  constructor() {
    this.defaults = this.getDefaults();
    this.buildConfig = this.loadBuildConfig();
    this.config = this.mergeConfigs();
  }

  // Default configuration values (lowest priority)
  getDefaults() {
    return {
      // API Configuration
      api: {
        baseUrl: 'https://api.ipto.ai',
        timeout: 30000,
        retryAttempts: 3,
        retryDelay: 1000
      },

      // Application Configuration
      app: {
        name: 'IPTO.AI',
        environment: 'production',
        logLevel: 'info'
      },

      // Feature Flags
      features: {
        telemetry: true,
        autoUpdate: true,
        webrtcSharing: true,
        cloudSync: true,
        offlineMode: true
      },

      // Stripe Configuration
      stripe: {
        priceProMonthly: 'price_pro_monthly',
        priceProYearly: 'price_pro_yearly',
        priceEnterpriseMonthly: 'price_enterprise_monthly',
        priceEnterpriseYearly: 'price_enterprise_yearly'
      },

      // Model Configuration
      models: {
        defaultLlm: 'LFM2-350M-UD-Q2_K_XL.gguf',
        defaultVlm: 'LFM2-VL-450M.Q2_K.gguf'
      },

      // Processing Configuration
      processing: {
        maxConcurrent: 2,
        respectIdle: true,
        chunkSize: 65536,
        defaultPaused: false
      },

      // Offline Configuration
      offline: {
        queueMaxSize: 100,
        queueMaxAgeDays: 7,
        enabled: true
      },

      // Security Configuration
      security: {
        tokenEncryptionEnabled: true,
        filePermissionsStrict: true
      },

      // Deep Link Configuration
      deepLink: {
        protocol: 'ipto'
      },

      // Development Configuration
      development: {
        autoOpenDevTools: false,
        skipModelDownload: false
      },

      // Build Metadata (populated at build time)
      build: {
        type: 'development',
        id: null,
        timestamp: null
      }
    };
  }

  // Load build-time configuration from build-config.json
  loadBuildConfig() {
    try {
      const buildConfigPath = path.join(__dirname, '../../../../build-config.json');
      if (fs.existsSync(buildConfigPath)) {
        const buildConfigContent = fs.readFileSync(buildConfigPath, 'utf8');
        console.log('Loaded build-time configuration');
        return JSON.parse(buildConfigContent);
      }
    } catch (error) {
      console.warn('Failed to load build-config.json:', error.message);
    }
    return {};
  }

  // Merge configurations in priority order
  mergeConfigs() {
    const config = JSON.parse(JSON.stringify(this.defaults));

    // Apply build-time configuration
    this.deepMerge(config, this.buildConfig);

    // Apply runtime user configuration
    this.applyRuntimeConfig(config);

    // Apply environment variables (highest priority)
    this.applyEnvironmentVariables(config);

    return config;
  }

  // Apply environment variables to configuration
  applyEnvironmentVariables(config) {
    // API Configuration
    if (process.env.API_BASE_URL) {
      config.api.baseUrl = process.env.API_BASE_URL;
    }
    if (process.env.API_TIMEOUT) {
      config.api.timeout = parseInt(process.env.API_TIMEOUT, 10);
    }

    // Application Configuration
    if (process.env.APP_NAME) {
      config.app.name = process.env.APP_NAME;
    }
    if (process.env.APP_ENVIRONMENT) {
      config.app.environment = process.env.APP_ENVIRONMENT;
    }
    if (process.env.APP_LOG_LEVEL) {
      config.app.logLevel = process.env.APP_LOG_LEVEL;
    }

    // Feature Flags
    if (process.env.ENABLE_TELEMETRY !== undefined) {
      config.features.telemetry = process.env.ENABLE_TELEMETRY === 'true';
    }
    if (process.env.ENABLE_AUTO_UPDATE !== undefined) {
      config.features.autoUpdate = process.env.ENABLE_AUTO_UPDATE === 'true';
    }
    if (process.env.ENABLE_WEBRTC_SHARING !== undefined) {
      config.features.webrtcSharing = process.env.ENABLE_WEBRTC_SHARING === 'true';
    }
    if (process.env.ENABLE_CLOUD_SYNC !== undefined) {
      config.features.cloudSync = process.env.ENABLE_CLOUD_SYNC === 'true';
    }

    // Stripe Configuration
    if (process.env.STRIPE_PRICE_PRO_MONTHLY) {
      config.stripe.priceProMonthly = process.env.STRIPE_PRICE_PRO_MONTHLY;
    }
    if (process.env.STRIPE_PRICE_PRO_YEARLY) {
      config.stripe.priceProYearly = process.env.STRIPE_PRICE_PRO_YEARLY;
    }
    if (process.env.STRIPE_PRICE_ENTERPRISE_MONTHLY) {
      config.stripe.priceEnterpriseMonthly = process.env.STRIPE_PRICE_ENTERPRISE_MONTHLY;
    }
    if (process.env.STRIPE_PRICE_ENTERPRISE_YEARLY) {
      config.stripe.priceEnterpriseYearly = process.env.STRIPE_PRICE_ENTERPRISE_YEARLY;
    }

    // Model Configuration
    if (process.env.DEFAULT_LLM_MODEL) {
      config.models.defaultLlm = process.env.DEFAULT_LLM_MODEL;
    }
    if (process.env.DEFAULT_VLM_MODEL) {
      config.models.defaultVlm = process.env.DEFAULT_VLM_MODEL;
    }

    // Processing Configuration
    if (process.env.DEFAULT_MAX_CONCURRENT) {
      config.processing.maxConcurrent = parseInt(process.env.DEFAULT_MAX_CONCURRENT, 10);
    }
    if (process.env.DEFAULT_RESPECT_IDLE !== undefined) {
      config.processing.respectIdle = process.env.DEFAULT_RESPECT_IDLE === 'true';
    }
    if (process.env.DEFAULT_CHUNK_SIZE) {
      config.processing.chunkSize = parseInt(process.env.DEFAULT_CHUNK_SIZE, 10);
    }

    // Offline Configuration
    if (process.env.OFFLINE_QUEUE_MAX_SIZE) {
      config.offline.queueMaxSize = parseInt(process.env.OFFLINE_QUEUE_MAX_SIZE, 10);
    }
    if (process.env.OFFLINE_QUEUE_MAX_AGE_DAYS) {
      config.offline.queueMaxAgeDays = parseInt(process.env.OFFLINE_QUEUE_MAX_AGE_DAYS, 10);
    }
    if (process.env.OFFLINE_MODE_ENABLED !== undefined) {
      config.offline.enabled = process.env.OFFLINE_MODE_ENABLED === 'true';
    }

    // Security Configuration
    if (process.env.TOKEN_ENCRYPTION_ENABLED !== undefined) {
      config.security.tokenEncryptionEnabled = process.env.TOKEN_ENCRYPTION_ENABLED === 'true';
    }
    if (process.env.FILE_PERMISSIONS_STRICT !== undefined) {
      config.security.filePermissionsStrict = process.env.FILE_PERMISSIONS_STRICT === 'true';
    }

    // Deep Link Configuration
    if (process.env.DEEP_LINK_PROTOCOL) {
      config.deepLink.protocol = process.env.DEEP_LINK_PROTOCOL;
    }

    // Development Configuration
    if (process.env.DEV_AUTO_OPEN_DEVTOOLS !== undefined) {
      config.development.autoOpenDevTools = process.env.DEV_AUTO_OPEN_DEVTOOLS === 'true';
    }
    if (process.env.DEV_SKIP_MODEL_DOWNLOAD !== undefined) {
      config.development.skipModelDownload = process.env.DEV_SKIP_MODEL_DOWNLOAD === 'true';
    }
  }

  loadRuntimeConfig() {
    try {
      const { loadConfig } = require('../../config');
      return loadConfig();
    } catch (error) {
      console.warn('Failed to load runtime config:', error.message);
      return {};
    }
  }

  applyRuntimeConfig(config) {
    const runtimeConfig = this.loadRuntimeConfig();
    if (runtimeConfig.api && typeof runtimeConfig.api === 'object') {
      if (typeof runtimeConfig.api.mode === 'string') {
        config.api.mode = runtimeConfig.api.mode;
      }
    }
  }

  normalizeApiMode(mode) {
    if (!mode || typeof mode !== 'string') return null;
    return mode.trim().toLowerCase();
  }

  resolveApiBaseUrlForMode(mode) {
    const normalized = this.normalizeApiMode(mode);
    return normalized && API_MODE_URLS[normalized] ? API_MODE_URLS[normalized] : null;
  }

  inferApiModeFromBaseUrl(baseUrl) {
    if (!baseUrl || typeof baseUrl !== 'string') return null;
    const normalizedBaseUrl = baseUrl.replace(/\/+$/, '');
    for (const [mode, url] of Object.entries(API_MODE_URLS)) {
      if (normalizedBaseUrl === url) {
        return mode;
      }
    }
    return null;
  }

  // Deep merge utility
  deepMerge(target, source) {
    for (const key in source) {
      if (source.hasOwnProperty(key)) {
        if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
          if (!target[key]) {
            target[key] = {};
          }
          this.deepMerge(target[key], source[key]);
        } else {
          target[key] = source[key];
        }
      }
    }
  }

  // Get configuration value
  get(path) {
    const keys = path.split('.');
    let value = this.config;

    for (const key of keys) {
      if (value && typeof value === 'object' && key in value) {
        value = value[key];
      } else {
        return undefined;
      }
    }

    return value;
  }

  // Get all configuration
  getAll() {
    return JSON.parse(JSON.stringify(this.config));
  }

  // Check if feature is enabled
  isFeatureEnabled(featureName) {
    return this.get(`features.${featureName}`) === true;
  }

  // Get API base URL
  getApiBaseUrl() {
    if (process.env.API_BASE_URL) {
      return process.env.API_BASE_URL;
    }
    const modeBaseUrl = this.resolveApiBaseUrlForMode(this.get('api.mode'));
    return modeBaseUrl || this.get('api.baseUrl');
  }

  // Get API mode
  getApiMode() {
    const explicitMode = this.resolveApiBaseUrlForMode(this.get('api.mode'))
      ? this.normalizeApiMode(this.get('api.mode'))
      : null;
    if (explicitMode) return explicitMode;
    const inferredMode = this.inferApiModeFromBaseUrl(this.getApiBaseUrl());
    return inferredMode || 'production';
  }

  // Update API mode at runtime
  setApiMode(mode) {
    const normalized = this.normalizeApiMode(mode);
    const baseUrl = this.resolveApiBaseUrlForMode(normalized);
    if (!baseUrl) {
      return { success: false, error: 'Invalid API mode' };
    }
    if (!this.config.api) this.config.api = {};
    this.config.api.mode = normalized;
    this.config.api.baseUrl = baseUrl;
    return { success: true, apiMode: normalized, apiBaseUrl: baseUrl };
  }

  // Get API timeout
  getApiTimeout() {
    return this.get('api.timeout');
  }

  // Get Stripe price ID
  getStripePriceId(tier, billing) {
    const key = `stripe.price${tier}${billing}`;
    return this.get(key);
  }

  // Get application environment
  getEnvironment() {
    return this.get('app.environment');
  }

  // Check if in development mode
  isDevelopment() {
    return process.env.NODE_ENV === 'development' || this.getEnvironment() === 'development';
  }

  // Check if in production mode
  isProduction() {
    return this.getEnvironment() === 'production';
  }

  // Get build type (development, staging, production)
  getBuildType() {
    return this.get('build.type') || 'development';
  }

  // Get build ID
  getBuildId() {
    return this.get('build.id');
  }

  // Get build timestamp
  getBuildTimestamp() {
    return this.get('build.timestamp');
  }

  // Get full build info object
  getBuildInfo() {
    return {
      type: this.getBuildType(),
      id: this.getBuildId(),
      timestamp: this.getBuildTimestamp()
    };
  }

  // Print configuration summary (for debugging)
  printSummary() {
    console.log('=== Application Configuration Summary ===');
    console.log(`Environment: ${this.getEnvironment()}`);
    console.log(`Build Type: ${this.getBuildType()}`);
    console.log(`Build ID: ${this.getBuildId() || 'not set'}`);
    console.log(`API Mode: ${this.getApiMode()}`);
    console.log(`API Base URL: ${this.getApiBaseUrl()}`);
    console.log(`Telemetry: ${this.isFeatureEnabled('telemetry') ? 'Enabled' : 'Disabled'}`);
    console.log(`Auto Update: ${this.isFeatureEnabled('autoUpdate') ? 'Enabled' : 'Disabled'}`);
    console.log(`Cloud Sync: ${this.isFeatureEnabled('cloudSync') ? 'Enabled' : 'Disabled'}`);
    console.log(`Offline Mode: ${this.isFeatureEnabled('offlineMode') ? 'Enabled' : 'Disabled'}`);
    console.log('=========================================');
  }
}

// Singleton instance
let appConfigInstance = null;

function getAppConfig() {
  if (!appConfigInstance) {
    appConfigInstance = new AppConfig();
  }
  return appConfigInstance;
}

module.exports = {
  AppConfig,
  getAppConfig
};
