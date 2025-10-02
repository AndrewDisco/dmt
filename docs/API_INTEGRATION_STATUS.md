# API Integration Status

## ✅ Completed (Phase 1-3)

### Core Infrastructure
- ✅ **ApiClient.js** - HTTP client with interceptors, token refresh, offline queue
- ✅ **TokenManager.js** - AES-256-GCM encrypted token storage
- ✅ **OfflineQueue.js** - Persistent disk-based request queue

### Services
- ✅ **AuthService.js** - Magic link authentication, JWT management
- ✅ **StatsService.js** - Anonymous telemetry (always enabled)
- ✅ **BillingService.js** - Stripe subscription management

### Enhanced Modules
- ✅ **BootstrapService.js** - Real API calls for updates/models

## 🚧 Remaining Work (Phase 4-7)

### Phase 4: License Cloud Sync
**File**: `src/main/modules/licensing/IPTOLicensingSystem.js`

Add these methods to the existing class:

```javascript
// Add to IPTOLicensingSystem class

async registerLicenseGlobally(license, options = {}) {
  const { getApiClient } = require('../api/ApiClient');
  const { getAuthService } = require('../auth/AuthService');

  try {
    const authService = getAuthService();
    await authService.requireAuth();

    // Check subscription tier for Gold/Platinum
    if (license.licenseTier === 'Gold' || license.licenseTier === 'Platinum') {
      await authService.requireSubscription('pro');
    }

    const apiClient = getApiClient();
    const response = await apiClient.post('/api/v1/licenses/register', {
      license_data: license,
      options
    });

    if (response.success) {
      this.emit('license-registered-globally', {
        licenseId: license.licenseId,
        globalLicenseId: response.global_license_id
      });
    }

    return response;
  } catch (error) {
    console.error('Error registering license globally:', error);
    return { success: false, error: error.message };
  }
}

async syncLicenses() {
  const { getApiClient } = require('../api/ApiClient');
  const { getAuthService } = require('../auth/AuthService');

  try {
    const authService = getAuthService();
    await authService.requireAuth();

    const apiClient = getApiClient();
    const response = await apiClient.get('/api/v1/licenses');

    if (response.success) {
      this.emit('licenses-synced', {
        count: response.licenses.length
      });
      return response;
    }

    return { success: false, error: 'Failed to sync licenses' };
  } catch (error) {
    console.error('Error syncing licenses:', error);
    return { success: false, error: error.message };
  }
}

async verifyLicenseOnline(licenseId, fileHash) {
  const { getApiClient } = require('../api/ApiClient');

  try {
    const apiClient = getApiClient();
    const response = await apiClient.post(`/api/v1/licenses/${licenseId}/verify`, {
      file_hash: fileHash
    });

    return response;
  } catch (error) {
    console.error('Error verifying license online:', error);
    return { success: false, error: error.message };
  }
}
```

### Phase 5: WebRTC STUN/TURN Credentials
**File**: `src/main/modules/webrtc/WebRTCFileTransfer.js`

Replace the rtcConfig in constructor:

```javascript
// In WebRTCFileTransfer constructor, replace rtcConfig with:

constructor() {
  super();
  this.connections = new Map();
  this.fileShares = new Map();
  this.pendingTransfers = new Map();
  this.chunkSize = 64 * 1024;

  // Will be populated from API
  this.rtcConfig = null;
  this.credentialsExpiry = null;
}

// Add new method to fetch credentials
async getICEConfiguration() {
  const { getApiClient } = require('../api/ApiClient');
  const { getAuthService } = require('../auth/AuthService');

  try {
    // Check cache
    if (this.rtcConfig && this.credentialsExpiry && Date.now() < this.credentialsExpiry) {
      return this.rtcConfig;
    }

    const authService = getAuthService();
    const isAuthenticated = await authService.getAuthStatus();

    if (isAuthenticated.isAuthenticated) {
      // Fetch real credentials from API
      const apiClient = getApiClient();
      const response = await apiClient.get('/api/v1/stun-turn/config');

      if (response.success) {
        this.rtcConfig = {
          iceServers: response.ice_servers,
          iceCandidatePoolSize: 10
        };
        this.credentialsExpiry = new Date(response.expires_at).getTime();

        console.log('Fetched STUN/TURN credentials from API');
        return this.rtcConfig;
      }
    }

    // Fallback to public STUN only
    console.log('Using fallback STUN configuration');
    this.rtcConfig = {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' }
      ],
      iceCandidatePoolSize: 10
    };

    return this.rtcConfig;
  } catch (error) {
    console.error('Error fetching ICE configuration:', error);

    // Return public STUN as fallback
    return {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' }
      ],
      iceCandidatePoolSize: 10
    };
  }
}

// Update createPeerConnection to use getICEConfiguration
async createPeerConnection(hash, isInitiator = false) {
  try {
    const rtcConfig = await this.getICEConfiguration();
    const pc = new RTCPeerConnection(rtcConfig);
    // ... rest of existing code
  } catch (error) {
    console.error('Error creating peer connection:', error);
    return { success: false, error: error.message };
  }
}
```

### Phase 6: IPC Handlers
**File**: `src/main/main.js`

Add these IPC handlers after the existing ones:

```javascript
// Authentication IPC Handlers
ipcMain.handle('auth:request-magic-link', async (event, email) => {
  const { getAuthService } = require('./modules/auth/AuthService');
  const authService = getAuthService();
  return await authService.requestMagicLink(email);
});

ipcMain.handle('auth:verify-token', async (event, token) => {
  const { getAuthService } = require('./modules/auth/AuthService');
  const authService = getAuthService();
  return await authService.verifyMagicLink(token);
});

ipcMain.handle('auth:logout', async () => {
  const { getAuthService } = require('./modules/auth/AuthService');
  const authService = getAuthService();
  return await authService.logout();
});

ipcMain.handle('auth:get-status', async () => {
  const { getAuthService } = require('./modules/auth/AuthService');
  const authService = getAuthService();
  return await authService.getAuthStatus();
});

// License IPC Handlers
ipcMain.handle('license:register-globally', async (event, licenseData, options) => {
  const IPTOLicensingSystem = require('./modules/licensing/IPTOLicensingSystem');
  // Assuming you have a global instance
  return await licensingSystem.registerLicenseGlobally(licenseData, options);
});

ipcMain.handle('license:sync', async () => {
  const IPTOLicensingSystem = require('./modules/licensing/IPTOLicensingSystem');
  return await licensingSystem.syncLicenses();
});

ipcMain.handle('license:verify-online', async (event, licenseId, fileHash) => {
  const IPTOLicensingSystem = require('./modules/licensing/IPTOLicensingSystem');
  return await licensingSystem.verifyLicenseOnline(licenseId, fileHash);
});

// Billing IPC Handlers
ipcMain.handle('billing:get-subscription', async () => {
  const { getBillingService } = require('./modules/billing/BillingService');
  const billingService = getBillingService();
  return await billingService.getSubscription();
});

ipcMain.handle('billing:upgrade-pro-monthly', async () => {
  const { getBillingService } = require('./modules/billing/BillingService');
  const billingService = getBillingService();
  return await billingService.upgradeToProMonthly();
});

ipcMain.handle('billing:upgrade-pro-yearly', async () => {
  const { getBillingService } = require('./modules/billing/BillingService');
  const billingService = getBillingService();
  return await billingService.upgradeToProYearly();
});

ipcMain.handle('billing:open-portal', async () => {
  const { getBillingService } = require('./modules/billing/BillingService');
  const billingService = getBillingService();
  return await billingService.openCustomerPortal();
});
```

### Phase 7: Deep Link Protocol Handler
**File**: `src/main/main.js`

Add before `app.whenReady()`:

```javascript
// Register deep link protocol (ipto://)
if (process.defaultApp) {
  if (process.argv.length >= 2) {
    app.setAsDefaultProtocolClient('ipto', process.execPath, [path.resolve(process.argv[1])]);
  }
} else {
  app.setAsDefaultProtocolClient('ipto');
}

// Handle deep links (macOS/Linux)
app.on('open-url', (event, url) => {
  event.preventDefault();
  handleDeepLink(url);
});

// Handle deep links (Windows)
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', (event, commandLine, workingDirectory) => {
    // Someone tried to run a second instance, focus our window
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }

    // Handle deep link from command line (Windows)
    const url = commandLine.find((arg) => arg.startsWith('ipto://'));
    if (url) {
      handleDeepLink(url);
    }
  });
}

// Deep link handler
function handleDeepLink(url) {
  console.log('Deep link received:', url);

  try {
    const parsedUrl = new URL(url);
    const path = parsedUrl.pathname;
    const params = Object.fromEntries(parsedUrl.searchParams);

    // Handle auth verification: ipto://auth/verify?token=...
    if (path === '//auth/verify' || path === '/auth/verify') {
      const token = params.token;
      if (token) {
        const { getAuthService } = require('./modules/auth/AuthService');
        const authService = getAuthService();
        authService.verifyMagicLink(token).then((result) => {
          if (mainWindow) {
            mainWindow.webContents.send('auth-verified', result);
          }
        });
      }
    }

    // Handle billing success: ipto://billing/success
    else if (path === '//billing/success' || path === '/billing/success') {
      const { getBillingService } = require('./modules/billing/BillingService');
      const billingService = getBillingService();
      billingService.handleCheckoutSuccess(params.session_id).then((result) => {
        if (mainWindow) {
          mainWindow.webContents.send('checkout-success', result);
        }
      });
    }

    // Handle billing cancel: ipto://billing/cancel
    else if (path === '//billing/cancel' || path === '/billing/cancel') {
      const { getBillingService } = require('./modules/billing/BillingService');
      const billingService = getBillingService();
      billingService.handleCheckoutCancel().then((result) => {
        if (mainWindow) {
          mainWindow.webContents.send('checkout-cancelled', result);
        }
      });
    }
  } catch (error) {
    console.error('Error handling deep link:', error);
  }
}
```

### Phase 8: Update Config Structure
**File**: `config.json`

Add these fields to the existing config:

```json
{
  "selectedFolders": [...],
  "processingQueue": [...],
  "processedFiles": [...],
  "settings": {
    "maxConcurrent": 2,
    "respectIdle": true,
    "autoUpdateEnabled": true,
    "processingPaused": false
  },
  "deviceId": "auto-generated-uuid",
  "api": {
    "baseUrl": "https://api.ipto.ai",
    "timeout": 30000
  },
  "auth": {
    "userId": null,
    "email": null,
    "subscriptionTier": "free",
    "lastSync": null
  }
}
```

## Testing Checklist

### Authentication Flow
- [ ] Request magic link (email sent)
- [ ] Click link → app opens and verifies token
- [ ] Token saved encrypted
- [ ] Token refresh works on expiry
- [ ] Logout clears tokens

### Bootstrap & Updates
- [ ] Check for updates on startup
- [ ] Show update dialog if available
- [ ] Download models with checksum verification

### License Sync
- [ ] Generate license locally (existing)
- [ ] Register license globally (requires auth + Pro)
- [ ] Sync licenses from cloud
- [ ] Verify license online

### Billing
- [ ] View subscription (free tier default)
- [ ] Upgrade to Pro → opens Stripe checkout
- [ ] Complete payment → subscription updates
- [ ] Manage subscription → opens portal

### STUN/TURN
- [ ] Share file → fetches credentials
- [ ] Uses TURN if P2P fails
- [ ] Credentials cached for 24h

### Telemetry
- [ ] Stats collected (file processing, etc.)
- [ ] Stats submitted every 6 hours
- [ ] Errors reported to API

### Offline Mode
- [ ] API calls queued when offline
- [ ] Queue processed when online
- [ ] UI shows offline indicator

## ✅ All Phases Complete!

All API integration phases (1-8) have been implemented and are ready for testing.

## Configuration System

A comprehensive configuration system has been added:

- **AppConfig.js** - Centralized configuration manager
- **Build configurations** - Environment-specific builds (dev/staging/production)
- **Environment variables** - Override any setting via .env file
- **Offline support** - Application works fully offline with graceful degradation
- **Unauthenticated mode** - Core features work without authentication

See [CONFIGURATION.md](./CONFIGURATION.md) for complete documentation.

## Next Steps

### 1. Install Dependencies

```bash
npm install
```

This will install axios and other dependencies.

### 2. Configure Environment (Optional)

For local development with custom API URL:

```bash
cp .env.example .env
# Edit .env to set API_BASE_URL and other options
```

### 3. Run Development Build

```bash
npm run dev
```

The configuration summary will be printed in development mode:
```
=== Application Configuration Summary ===
Environment: development
API Base URL: http://localhost:8000
Telemetry: Disabled
Auto Update: Disabled
Cloud Sync: Enabled
Offline Mode: Enabled
=========================================
```

### 4. Test Offline Mode

- Disconnect network
- Try API operations (they will be queued)
- Reconnect → queued requests process automatically
- Check console logs for offline queue activity

### 5. Test Authentication Flow

- Request magic link via IPC: `auth:request-magic-link`
- Open deep link: `ipto://auth/verify?token=...`
- Verify token is saved encrypted in `data/tokens.enc`
- Check auth status: `auth:get-status`

### 6. Test Billing Flow

- Get subscription: `billing:get-subscription`
- Upgrade to Pro: `billing:upgrade-pro-monthly`
- Opens browser with Stripe checkout
- Return via deep link: `ipto://billing/success`

### 7. Build for Production

```bash
# Build for specific platform
npm run build:linux
npm run build:win
npm run build:mac

# Build for all platforms
npm run build:all
```

Each build will use production configuration (https://api.ipto.ai).

### 8. Build for Staging/Development

```bash
# Staging build (staging-api.ipto.ai)
npm run build:staging:linux

# Development build (localhost:8000)
npm run build:dev:linux
```

### 9. CI/CD Workflows

All GitHub Actions workflows have been updated to support the configuration system:

**CI Workflow** (automatic on push/PR)
- Uses development configuration
- Verifies configuration system works
- Runs tests and pack builds

**Release Workflow** (automatic on release or manual)
- Uses production configuration by default
- Can select environment (production/staging/development)
- Builds for all platforms and architectures
- Uploads to GitHub release

**Build Environment Workflow** (manual only)
- Build for any environment on-demand
- Select specific platforms (linux, win, mac, or all)
- Great for staging/development testing

See [CI_CD.md](./CI_CD.md) for complete workflow documentation.

**Example: Create Staging Build**
```bash
gh workflow run build-env.yml \
  -f environment=staging \
  -f platforms=linux
```

**Example: Production Release**
```bash
# Create and publish release
gh release create v1.0.0 --title "Release v1.0.0"

# Workflow automatically builds all platforms with production config
```

## Files Created

### API Integration
- `src/main/modules/api/ApiClient.js` ✅
- `src/main/modules/api/TokenManager.js` ✅
- `src/main/modules/api/OfflineQueue.js` ✅
- `src/main/modules/auth/AuthService.js` ✅
- `src/main/modules/billing/BillingService.js` ✅
- `src/main/modules/stats/StatsService.js` ✅

### Configuration System
- `src/main/modules/config/AppConfig.js` ✅
- `.env.example` ✅
- `build-config.json` ✅
- `build-config.development.json` ✅
- `build-config.staging.json` ✅
- `scripts/prepare-build-config.js` ✅

### Documentation
- `docs/CONFIGURATION.md` ✅
- `docs/CI_CD.md` ✅

### CI/CD Workflows
- `.github/workflows/release.yml` ✅ (environment selection, config preparation)
- `.github/workflows/ci.yml` ✅ (config verification)
- `.github/workflows/build-env.yml` ✅ (NEW - manual environment builds)

## Files Modified

- `src/main/modules/network/BootstrapService.js` ✅ (real API calls)
- `src/main/modules/licensing/IPTOLicensingSystem.js` ✅ (cloud sync methods)
- `src/main/modules/webrtc/WebRTCFileTransfer.js` ✅ (API credentials)
- `src/main/main.js` ✅ (IPC handlers, deep links, StatsService init)
- `config.json` ✅ (deviceId, api, auth fields)
- `package.json` ✅ (axios dependency, config scripts)
- `.gitignore` ✅ (exclude .env)
