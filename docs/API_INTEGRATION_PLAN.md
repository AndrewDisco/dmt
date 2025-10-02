# API Integration Plan - IPTO-DMT Desktop App

## Overview

This document outlines the integration of the IPTO-DMT API backend into the Electron desktop application. It details **what API calls** should be made from **which modules**, **when**, and **how** to handle responses and errors.

## Integration Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                    Electron Desktop App                              │
├─────────────────────────────────────────────────────────────────────┤
│                                                                       │
│  ┌────────────────────────────────────────────────────────────┐    │
│  │              New Module: ApiClient.js                       │    │
│  │  - Centralized HTTP client                                 │    │
│  │  - Token management (JWT)                                  │    │
│  │  - Request/response interceptors                           │    │
│  │  - Offline queue                                           │    │
│  └────────────────────────────────────────────────────────────┘    │
│                              │                                      │
│         ┌────────────────────┼────────────────────┐                │
│         │                    │                    │                │
│  ┌──────▼──────┐      ┌─────▼──────┐      ┌─────▼──────┐         │
│  │   Auth      │      │  License   │      │  Bootstrap │         │
│  │  Service    │      │  Service   │      │   Service  │         │
│  │  (New)      │      │ (Enhanced) │      │ (Enhanced) │         │
│  └─────────────┘      └────────────┘      └────────────┘         │
│                                                                      │
│  Existing Modules:                                                  │
│  - MainOrchestrator.js (Enhanced)                                  │
│  - BootstrapService.js (Enhanced)                                  │
│  - IPTOLicensingSystem.js (Enhanced)                               │
│  - WebRTCFileTransfer.js (Enhanced)                                │
│  - config.js (Enhanced)                                            │
│                                                                      │
└──────────────────────────────────────────────────────────────────────┘
                               │
                               │ HTTPS/REST
                               ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    IPTO-DMT API Backend                              │
│  - Authentication (Magic Link)                                       │
│  - License Registry                                                  │
│  - Billing/Subscriptions                                            │
│  - Update Service                                                    │
│  - STUN/TURN Credentials                                            │
│  - Anonymous Stats                                                   │
└─────────────────────────────────────────────────────────────────────┘
```

## API Integration Points

### 1. **Authentication Module** (NEW)

**Location**: `src/main/modules/auth/AuthService.js` (NEW FILE)

**Responsibilities**:
- Handle magic link authentication flow
- Manage JWT tokens (access + refresh)
- Token refresh on expiry
- Logout

**API Calls**:

#### 1.1 Request Magic Link
```javascript
// When: User clicks "Sign In" button
// Where: AuthService.requestMagicLink()

POST /api/v1/auth/request-magic-link
Body: {
  "email": "user@example.com",
  "device_info": {
    "platform": "darwin",
    "app_version": "1.0.0",
    "device_id": "uuid"
  }
}

Response: {
  "success": true,
  "message": "Magic link sent to user@example.com",
  "expires_in": 900
}
```

**Trigger**:
- User enters email in settings/login dialog
- IPC Handler: `ipcMain.handle('auth:request-magic-link', ...)`

**UI Flow**:
- Show "Check your email" message
- Open default email client (optional)

---

#### 1.2 Verify Magic Link
```javascript
// When: User clicks magic link in email (opens app with deep link)
// Where: AuthService.verifyMagicLink()

POST /api/v1/auth/verify-magic-link
Body: {
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "device_info": {
    "device_id": "uuid",
    "platform": "darwin",
    "app_version": "1.0.0"
  }
}

Response: {
  "success": true,
  "access_token": "eyJhbGciOiJIUzI1NiIs...",
  "refresh_token": "eyJhbGciOiJIUzI1NiIs...",
  "token_type": "bearer",
  "expires_in": 3600,
  "user": {
    "id": "user-uuid",
    "email": "user@example.com",
    "subscription_tier": "pro"
  }
}
```

**Trigger**:
- Deep link: `ipto://auth/verify?token=...`
- Protocol handler in main.js

**Storage**:
- Store tokens in keychain/credential store (electron-store + keytar)
- Store user info in config.json

---

#### 1.3 Refresh Token
```javascript
// When: Access token expires (automatic)
// Where: ApiClient interceptor

POST /api/v1/auth/refresh
Body: {
  "refresh_token": "eyJhbGciOiJIUzI1NiIs..."
}

Response: {
  "success": true,
  "access_token": "eyJhbGciOiJIUzI1NiIs...",
  "token_type": "bearer",
  "expires_in": 3600
}
```

**Trigger**:
- Automatic when API returns 401
- Interceptor in ApiClient.js

---

#### 1.4 Logout
```javascript
// When: User clicks "Sign Out"
// Where: AuthService.logout()

POST /api/v1/auth/logout
Headers: {
  "Authorization": "Bearer <access_token>"
}

Response: {
  "success": true,
  "message": "Logged out successfully"
}
```

**Trigger**:
- User action in settings
- IPC Handler: `ipcMain.handle('auth:logout', ...)`

**Cleanup**:
- Clear tokens from keychain
- Clear user from config.json
- Stop license sync

---

### 2. **Bootstrap Service** (ENHANCED)

**Location**: `src/main/modules/network/BootstrapService.js` (EXISTING - TO ENHANCE)

**Current**: Has dummy `fetchBootstrapInfo()` function
**Change**: Replace with real API calls

**API Calls**:

#### 2.1 Check for Updates
```javascript
// When: App starts, or periodic check (every 24 hours)
// Where: BootstrapService.checkForUpdates()

GET /api/v1/updates/check?
  current_version=1.0.0&
  platform=darwin&
  arch=x64

Response: {
  "success": true,
  "update_available": true,
  "latest_version": "1.1.0",
  "current_version": "1.0.0",
  "download_url": "https://releases.ipto.ai/dmt/v1.1.0/IPTO-DMT-1.1.0-mac.dmg",
  "release_notes": "...",
  "models": {
    "llm": "https://models.ipto.ai/llm/LFM2-350M-UD-Q2_K_XL.gguf",
    "vlm": "https://models.ipto.ai/vlm/LFM2-VL-450M.Q2_K.gguf"
  },
  "model_checksums": {
    "llm": "sha256:abc123...",
    "vlm": "sha256:def456..."
  }
}
```

**Trigger**:
- `app.on('ready')` in main.js
- Periodic timer (24 hours)
- User clicks "Check for Updates" in settings

**Actions**:
- Show update notification if available
- Download models if missing/outdated
- Verify checksums

---

### 3. **License Service** (ENHANCED)

**Location**: `src/main/modules/licensing/IPTOLicensingSystem.js` (EXISTING - TO ENHANCE)

**Current**: Generates licenses locally
**Change**: Add cloud sync capabilities

**API Calls**:

#### 3.1 Register License to Global Registry
```javascript
// When: User generates a license and wants to publish it
// Where: IPTOLicensingSystem.registerLicenseGlobally()

POST /api/v1/licenses/register
Headers: {
  "Authorization": "Bearer <access_token>"
}
Body: {
  "license_data": {
    "license_id": "IPTO-1KXQM7P-A1B2C3D4E5F6G7H8",
    "version": "1.0",
    "license_type": "IPTO-Standard",
    "file_hash": "sha3-256:abc123...",
    "file_name": "research-paper.pdf",
    "file_size": 2048000,
    "content_type": "application/pdf",
    "value_assessment": { ... },
    "quality_metrics": { ... },
    "license_tier": "Gold",
    "license_terms": { ... },
    "pricing_info": { ... },
    "cryptographic_signature": "hex...",
    "signature_algorithm": "RSA-SHA256",
    "public_key_hash": "sha256:...",
    "issued_at": "2024-01-01T00:00:00Z"
  },
  "options": {
    "make_public": true,
    "allow_transfers": true
  }
}

Response: {
  "success": true,
  "global_license_id": "gl_1234567890abcdef",
  "license_id": "IPTO-1KXQM7P-A1B2C3D4E5F6G7H8",
  "status": "registered",
  "registry_url": "https://licenses.ipto.ai/gl_1234567890abcdef",
  "verification_status": "verified"
}
```

**Trigger**:
- User clicks "Publish to Global Registry" on a license
- IPC Handler: `ipcMain.handle('license:register-globally', ...)`
- Requires authentication (Pro/Enterprise tier)

**Conditions**:
- User must be authenticated
- User must have Pro or Enterprise subscription (for Gold/Platinum)
- License must have valid signature

---

#### 3.2 Sync Licenses
```javascript
// When: Periodic sync (every hour) or on demand
// Where: LicenseService.syncLicenses()

GET /api/v1/licenses?
  tier=gold&
  status=active&
  limit=50&
  offset=0
Headers: {
  "Authorization": "Bearer <access_token>"
}

Response: {
  "success": true,
  "licenses": [
    {
      "global_license_id": "gl_1234567890abcdef",
      "license_id": "IPTO-1KXQM7P-A1B2C3D4E5F6G7H8",
      "file_name": "research-paper.pdf",
      "tier": "Gold",
      "value_score": 0.87,
      "status": "active",
      "views": 123,
      "purchases": 5,
      "revenue_earned": 875.00
    }
  ],
  "pagination": { ... }
}
```

**Trigger**:
- App start (after auth)
- Hourly background sync
- User clicks "Sync Licenses"

**Actions**:
- Update local database with cloud stats
- Show revenue earned
- Update license status

---

#### 3.3 Verify License
```javascript
// When: User wants to verify a license (received from someone)
// Where: LicenseService.verifyLicense()

POST /api/v1/licenses/{license_id}/verify
Body: {
  "file_hash": "sha3-256:abc123...",
  "signature": "hex...",
  "public_key": "pem..."
}

Response: {
  "success": true,
  "license_id": "IPTO-1KXQM7P-A1B2C3D4E5F6G7H8",
  "is_valid": true,
  "verification": {
    "signature_valid": true,
    "file_integrity_valid": true,
    "license_expired": false,
    "license_revoked": false
  },
  "license_details": { ... }
}
```

**Trigger**:
- User right-clicks license → "Verify Online"
- Import license from file

---

### 4. **STUN/TURN Service** (ENHANCED)

**Location**: `src/main/modules/webrtc/WebRTCFileTransfer.js` (EXISTING - TO ENHANCE)

**Current**: Uses dummy STUN/TURN config
**Change**: Fetch real credentials from API

**API Calls**:

#### 4.1 Get STUN/TURN Credentials
```javascript
// When: Initiating WebRTC file transfer
// Where: WebRTCFileTransfer.getICEConfiguration()

GET /api/v1/stun-turn/config
Headers: {
  "Authorization": "Bearer <access_token>"
}

Response: {
  "success": true,
  "ice_servers": [
    {
      "urls": ["stun:stun.ipto.ai:3478"]
    },
    {
      "urls": [
        "turn:turn.ipto.ai:3478?transport=udp",
        "turns:turn.ipto.ai:5349?transport=tcp"
      ],
      "username": "1704067200:user-uuid",
      "credential": "generated-hmac-sha1-credential"
    }
  ],
  "expires_at": "2024-01-01T12:00:00Z"
}
```

**Trigger**:
- User initiates file sharing via WebRTC
- Before creating RTCPeerConnection

**Caching**:
- Cache credentials for 24 hours (expires_at)
- Refresh when expired

---

### 5. **Billing/Subscription Service** (NEW)

**Location**: `src/main/modules/billing/BillingService.js` (NEW FILE)

**API Calls**:

#### 5.1 Get Subscription Status
```javascript
// When: App starts (after auth), or user opens billing settings
// Where: BillingService.getSubscription()

GET /api/v1/billing/subscription
Headers: {
  "Authorization": "Bearer <access_token>"
}

Response: {
  "success": true,
  "subscription": {
    "id": "sub_1234567890",
    "tier": "pro",
    "status": "active",
    "current_period_start": "2024-01-01T00:00:00Z",
    "current_period_end": "2024-02-01T00:00:00Z",
    "cancel_at_period_end": false
  },
  "usage": {
    "files_processed_this_month": 45,
    "limit": null,
    "storage_used_gb": 12.5,
    "storage_limit_gb": 50
  }
}
```

**Trigger**:
- App start
- User opens "Subscription" in settings

**UI Updates**:
- Show tier badge in UI
- Display usage stats
- Show upgrade button if free tier

---

#### 5.2 Create Checkout Session
```javascript
// When: User clicks "Upgrade to Pro"
// Where: BillingService.createCheckout()

POST /api/v1/billing/checkout
Headers: {
  "Authorization": "Bearer <access_token>"
}
Body: {
  "price_id": "price_1234567890",
  "success_url": "ipto://billing/success",
  "cancel_url": "ipto://billing/cancel"
}

Response: {
  "success": true,
  "session_id": "cs_test_1234567890",
  "url": "https://checkout.stripe.com/c/pay/cs_test_1234567890"
}
```

**Trigger**:
- User clicks upgrade button

**Actions**:
- Open URL in default browser
- Use deep link to handle callback

---

#### 5.3 Get Customer Portal URL
```javascript
// When: User wants to manage subscription
// Where: BillingService.getPortalUrl()

POST /api/v1/billing/portal
Headers: {
  "Authorization": "Bearer <access_token>"
}
Body: {
  "return_url": "ipto://settings/billing"
}

Response: {
  "success": true,
  "url": "https://billing.stripe.com/p/session/test_1234567890"
}
```

**Trigger**:
- User clicks "Manage Subscription"

**Actions**:
- Open URL in default browser
- Handles cancellation, payment methods, invoices

---

### 6. **Stats Service** (NEW)

**Location**: `src/main/modules/stats/StatsService.js` (NEW FILE)

**API Calls**:

#### 6.1 Submit Anonymous Stats
```javascript
// When: Periodic (daily) or on specific events
// Where: StatsService.submitStats()

POST /api/v1/stats/usage
Body: {
  "app_version": "1.0.0",
  "platform": "darwin",
  "stats": {
    "files_processed": 150,
    "licenses_generated": 12,
    "average_processing_time_ms": 2500,
    "storage_used_gb": 5.2
  },
  "timestamp": "2024-01-01T00:00:00Z"
}

Response: {
  "success": true,
  "message": "Stats recorded"
}
```

**Trigger**:
- Daily at midnight
- App shutdown
- Every 100 files processed

**Privacy**:
- No PII collected
- No file names/content
- Anonymized device ID

---

#### 6.2 Submit Error Report
```javascript
// When: Unhandled error or crash
// Where: StatsService.submitError()

POST /api/v1/stats/error
Body: {
  "app_version": "1.0.0",
  "platform": "darwin",
  "error": {
    "message": "Failed to process file",
    "stack": "...",
    "context": { ... }
  },
  "timestamp": "2024-01-01T00:00:00Z"
}

Response: {
  "success": true
}
```

**Trigger**:
- Uncaught exceptions
- Process crashes
- Critical errors

---

## Configuration Changes

### config.json (Enhanced)

```json
{
  "selectedFolders": ["/home/user/Documents"],
  "settings": {
    "maxConcurrent": 2,
    "respectIdle": true,
    "autoUpdateEnabled": true,
    "processingPaused": false,
    "anonymousStatsEnabled": true,  // NEW
    "autoLicenseSync": true          // NEW
  },
  "auth": {                          // NEW SECTION
    "userId": "user-uuid",
    "email": "user@example.com",
    "subscriptionTier": "pro",
    "lastSync": "2024-01-01T00:00:00Z"
  },
  "api": {                           // NEW SECTION
    "baseUrl": "https://api.ipto.ai",
    "timeout": 30000
  }
}
```

---

## Error Handling Strategy

### Offline Mode
- Queue API calls when offline
- Retry when connection restored
- Show "Offline" indicator in UI
- Critical operations (auth) fail gracefully

### Token Expiry
- Automatic refresh on 401 response
- Redirect to login if refresh fails
- Preserve queue of pending requests

### Rate Limiting
- Respect 429 responses
- Exponential backoff
- Show user-friendly message

### Network Errors
```javascript
if (error.code === 'ECONNREFUSED') {
  // API server down
  showNotification('Cannot connect to IPTO API. Working offline.')
  return { offline: true }
}
```

---

## New IPC Handlers Required

```javascript
// Authentication
ipcMain.handle('auth:request-magic-link', async (event, email) => { ... })
ipcMain.handle('auth:verify-token', async (event, token) => { ... })
ipcMain.handle('auth:logout', async () => { ... })
ipcMain.handle('auth:get-status', async () => { ... })

// Licenses
ipcMain.handle('license:register-globally', async (event, licenseData) => { ... })
ipcMain.handle('license:sync', async () => { ... })
ipcMain.handle('license:verify-online', async (event, licenseId) => { ... })

// Billing
ipcMain.handle('billing:get-subscription', async () => { ... })
ipcMain.handle('billing:create-checkout', async (event, priceId) => { ... })
ipcMain.handle('billing:open-portal', async () => { ... })

// Stats
ipcMain.handle('stats:get-usage', async () => { ... })
```

---

## Deep Link Handlers

Register protocol handler for:
- `ipto://auth/verify?token=...` - Magic link verification
- `ipto://billing/success` - Checkout success
- `ipto://billing/cancel` - Checkout cancelled

---

## Testing Strategy

### Unit Tests
- Mock API responses
- Test offline queue
- Test token refresh

### Integration Tests
- Real API calls (test environment)
- End-to-end auth flow
- License sync flow

---

## Rollout Plan

### Phase 1: Core Infrastructure
1. Create ApiClient.js
2. Add token storage (keytar)
3. Add offline queue

### Phase 2: Authentication
1. Create AuthService.js
2. Add login UI
3. Add deep link handler
4. Test magic link flow

### Phase 3: Bootstrap & Updates
1. Enhance BootstrapService.js
2. Real update checking
3. Model download with checksum

### Phase 4: License Sync
1. Enhance IPTOLicensingSystem.js
2. Add cloud sync
3. Test registration flow

### Phase 5: Billing
1. Create BillingService.js
2. Add subscription UI
3. Test Stripe checkout

### Phase 6: STUN/TURN
1. Enhance WebRTCFileTransfer.js
2. Real credentials
3. Test file sharing

### Phase 7: Stats & Polish
1. Create StatsService.js
2. Anonymous stats
3. Error reporting
4. Final testing

---

## Questions for Review

1. **Authentication Storage**: Should we use keytar (system keychain) or encrypted file for tokens?
2. **Offline Queue**: Should we persist queue to disk or just in-memory?
3. **Update Strategy**: Auto-download updates or prompt user?
4. **License Sync**: Auto-sync on generate or only on user action?
5. **Stats Opt-out**: Should anonymous stats be opt-in or opt-out?
6. **API Base URL**: Hardcode or make configurable for self-hosted?
7. **Rate Limiting**: How to handle when user hits limits?
8. **Deep Links**: Should we register protocol handler during installation?

---

## Summary

This integration adds **cloud capabilities** while maintaining **offline-first** functionality:

✅ **Optional Authentication** - App works without login
✅ **Cloud Sync** - Licenses sync when authenticated
✅ **Offline Queue** - API calls queued when offline
✅ **Graceful Degradation** - Core features work without API
✅ **Privacy First** - Stats are anonymous, opt-out available
✅ **Subscription Aware** - Features gated by subscription tier

**Total New API Calls**: ~15 endpoints
**New Modules**: 3 (AuthService, BillingService, StatsService)
**Enhanced Modules**: 3 (BootstrapService, IPTOLicensingSystem, WebRTCFileTransfer)
