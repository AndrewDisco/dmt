# IPTO Desktop Client - Backend API Requirements

This document specifies all API endpoints required by the IPTO desktop client (ipto-dmt).

**Base URLs:**
- Production: `https://api.ipto.ai`
- Staging: `https://dev-api.ipto.ai`
- Development: `https://localhost:8000`

---

## Table of Contents

1. [Common Headers](#common-headers)
2. [Authentication APIs](#1-authentication-apis)
3. [Updates & Model Version API](#2-updates--model-version-api)
4. [Telemetry APIs](#3-telemetry-apis)
5. [Wallet APIs](#4-wallet-apis)
6. [Marketplace APIs](#5-marketplace-apis)
7. [Billing APIs](#6-billing-apis)
8. [License APIs](#7-license-apis)
9. [Data Models](#data-models)
10. [Error Handling](#error-handling)

---

## Common Headers

All authenticated requests include:

```
Authorization: Bearer {access_token}
X-Hardware-ID: {hardware_id}          # SHA256 hash of CPU+disk+MAC
X-Installation-ID: {installation_id}  # UUID generated on first install
Content-Type: application/json
```

**Device Identification:**
- `hardware_id`: SHA256 hash of `{cpu_id}|{disk_serial}|{mac_address}` - stable across reinstalls
- `installation_id`: UUID stored in app config - unique per installation

---

## 1. Authentication APIs

### 1.1 Request Magic Link

**`POST /auth/device/magic-link`**

Request a magic link email for passwordless authentication.

**Request Body:**
```json
{
  "email": "user@example.com",
  "full_name": "John Doe",           // optional
  "hardware_id": "sha256hash...",
  "installation_id": "uuid..."
}
```

**Response (200):**
```json
{
  "success": true,
  "session_token": "temp_session_abc123",
  "message": "Magic link sent to your email",
  "expires_in": 900                  // 15 minutes in seconds
}
```

**Response (429 - Rate Limited):**
```json
{
  "success": false,
  "error": "Too many requests. Please wait before trying again.",
  "retry_after": 60
}
```

---

### 1.2 Check Auth Status (Polling)

**`GET /auth/device/status/{session_token}`**

Poll to check if user clicked the magic link. Client polls every 3 seconds for up to 15 minutes.

**Response (200 - Pending):**
```json
{
  "success": true,
  "status": "pending",
  "message": "Waiting for email verification"
}
```

**Response (200 - Verified):**
```json
{
  "success": true,
  "status": "verified",
  "access_token": "eyJhbG...",
  "refresh_token": "eyJhbG...",
  "expires_in": 3600,
  "user": {
    "id": "user_123",
    "email": "user@example.com",
    "full_name": "John Doe",
    "created_at": "2024-01-15T10:30:00Z"
  },
  "subscription": {
    "tier": "pro",
    "status": "active",
    "current_period_end": "2025-02-15T00:00:00Z"
  }
}
```

**Response (200 - Expired):**
```json
{
  "success": false,
  "status": "expired",
  "error": "Session expired. Please request a new magic link."
}
```

---

### 1.3 Refresh Token

**`POST /auth/device/refresh`**

Refresh an expired access token.

**Request Body:**
```json
{
  "refresh_token": "eyJhbG...",
  "hardware_id": "sha256hash...",
  "installation_id": "uuid..."
}
```

**Response (200):**
```json
{
  "success": true,
  "access_token": "eyJhbG...",
  "refresh_token": "eyJhbG...",      // optional, if rotated
  "expires_in": 3600
}
```

---

### 1.4 Get Auth Status

**`GET /auth/device/me`**

Get current authenticated user info. Requires `Authorization` header.

**Response (200):**
```json
{
  "success": true,
  "isAuthenticated": true,
  "user": {
    "id": "user_123",
    "email": "user@example.com",
    "full_name": "John Doe",
    "created_at": "2024-01-15T10:30:00Z"
  },
  "subscription": {
    "tier": "pro",
    "status": "active",
    "current_period_end": "2025-02-15T00:00:00Z",
    "cancel_at_period_end": false
  }
}
```

---

### 1.5 Logout

**`POST /auth/device/logout`**

Invalidate tokens and end session.

**Request Body:**
```json
{
  "hardware_id": "sha256hash...",
  "installation_id": "uuid..."
}
```

**Response (200):**
```json
{
  "success": true,
  "message": "Logged out successfully"
}
```

---

## 2. Updates & Model Version API

### 2.1 Check for Updates

**`GET /api/v1/updates/check`**

Check for app updates and get AI model download URLs. **No authentication required.**

**Query Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| current_version | string | Yes | Current app version (e.g., "1.0.0") |
| platform | string | Yes | `darwin`, `win32`, or `linux` |
| arch | string | Yes | `x64`, `arm64`, or `ia32` |

**Response (200):**
```json
{
  "success": true,
  "current_version": "1.0.0",
  "latest_version": "1.0.1",
  "update_available": true,
  "download_url": "https://cdn.ipto.ai/releases/v1.0.1/ipto-dmt-darwin-x64.dmg",
  "release_notes": "Bug fixes and performance improvements",
  "models": {
    "llm": "https://cdn.ipto.ai/models/llm/LFM2-350M-UD-Q2_K_XL.gguf",
    "vlm": "https://cdn.ipto.ai/models/vlm/moondream2.gguf"
  },
  "model_checksums": {
    "llm": "sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    "vlm": "sha256:d7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb762d02d0bf37c9e592"
  }
}
```

**Notes:**
- Client downloads models on first run or when checksums change
- Client verifies SHA256 checksums before loading models
- `download_url` format varies by platform (`.dmg`, `.exe`, `.AppImage`)

---

## 3. Telemetry APIs

### 3.1 Get Device Summary (Anonymous)

**`GET /telemetry/device/summary`**

Get aggregated stats for this device. Uses device headers for identification, no auth required.

**Headers:**
```
X-Hardware-ID: {hardware_id}
X-Installation-ID: {installation_id}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "total_files": 1250,
    "total_size": 52428800000,       // bytes
    "estimated_value": 485.50,
    "quality_breakdown": {
      "platinum": 12,
      "gold": 145,
      "silver": 523,
      "bronze": 570
    },
    "media_breakdown": {
      "image": 800,
      "video": 250,
      "audio": 150,
      "document": 50
    },
    "last_scan_at": "2024-01-15T14:30:00Z"
  }
}
```

---

### 3.2 Get Top Files (Anonymous)

**`GET /telemetry/device/top-files`**

Get top valuable files for this device.

**Headers:**
```
X-Hardware-ID: {hardware_id}
X-Installation-ID: {installation_id}
```

**Query Parameters:**
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| limit | integer | 20 | Max files to return (1-100) |
| quality_tier | string | - | Filter by tier: platinum, gold, silver, bronze |

**Response (200):**
```json
{
  "success": true,
  "data": {
    "files": [
      {
        "file_hash": "sha256:abc123...",
        "file_name": "sunset_beach.jpg",
        "file_size": 4500000,
        "media_type": "image",
        "quality_tier": "platinum",
        "quality_score": 0.95,
        "estimated_value": 12.50,
        "scanned_at": "2024-01-15T10:00:00Z"
      }
    ],
    "total": 1250
  }
}
```

---

### 3.3 Get Claim Status (Anonymous)

**`GET /telemetry/device/claim-status`**

Check if this device is claimed by a user account.

**Headers:**
```
X-Hardware-ID: {hardware_id}
X-Installation-ID: {installation_id}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "is_claimed": false,
    "claimed_by": null,
    "claimed_at": null
  }
}
```

---

### 3.4 Submit File Scan Batch (Anonymous)

**`POST /telemetry/device/scan`**

Submit batch of scanned file metadata. Client batches up to 1000 files and auto-flushes every 60 seconds.

**Headers:**
```
X-Hardware-ID: {hardware_id}
X-Installation-ID: {installation_id}
```

**Request Body:**
```json
{
  "files": [
    {
      "file_hash": "sha256:abc123...",
      "file_name": "photo.jpg",
      "file_size": 4500000,
      "media_type": "image",
      "file_extension": ".jpg",
      "mime_type": "image/jpeg",
      "width": 4000,
      "height": 3000,
      "duration": null,
      "quality_score": 0.85,
      "quality_tier": "gold",
      "estimated_value": 5.25,
      "content_category": "photography"
    }
  ],
  "batch_id": "batch_uuid_123",
  "scanned_at": "2024-01-15T10:00:00Z"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "files_received": 150,
    "files_new": 120,
    "files_updated": 30,
    "batch_id": "batch_uuid_123"
  }
}
```

---

### 3.5 Get User Insights (Authenticated)

**`GET /telemetry/insights`**

Get aggregated insights across all user's claimed devices.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "total_value": 1250.75,
    "total_files": 5400,
    "total_size": 156000000000,
    "device_count": 3,
    "top_categories": [
      { "category": "photography", "count": 2500, "value": 650.00 },
      { "category": "video", "count": 800, "value": 400.00 }
    ],
    "quality_distribution": {
      "platinum": 45,
      "gold": 520,
      "silver": 2100,
      "bronze": 2735
    }
  }
}
```

---

### 3.6 Claim Device (Authenticated)

**`POST /telemetry/device/claim`**

Claim this device to link its telemetry to user account.

**Request Body:**
```json
{
  "hardware_id": "sha256hash...",
  "installation_id": "uuid...",
  "device_name": "My MacBook Pro"     // optional
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "device_id": "device_123",
    "claimed_at": "2024-01-15T10:00:00Z"
  }
}
```

---

### 3.7 Get Claimed Devices (Authenticated)

**`GET /telemetry/devices`**

List all devices claimed by the authenticated user.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "devices": [
      {
        "device_id": "device_123",
        "hardware_id": "sha256hash...",
        "device_name": "My MacBook Pro",
        "file_count": 2500,
        "total_value": 450.25,
        "last_seen_at": "2024-01-15T14:30:00Z",
        "claimed_at": "2024-01-01T10:00:00Z"
      }
    ]
  }
}
```

---

### 3.8 Get User Files (Authenticated)

**`GET /telemetry/files`**

Get paginated list of files across all claimed devices.

**Query Parameters:**
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| page | integer | 1 | Page number |
| page_size | integer | 50 | Items per page (1-100) |
| device_id | string | - | Filter by specific device |
| quality_tier | string | - | Filter by tier |
| media_type | string | - | Filter by type |

**Response (200):**
```json
{
  "success": true,
  "data": {
    "files": [...],
    "total": 5400,
    "page": 1,
    "page_size": 50
  }
}
```

---

## 4. Wallet APIs

All wallet endpoints require authentication.

### 4.1 Get Wallet Balance

**`GET /wallet/balance`**

**Query Parameters:**
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| force_refresh | boolean | false | Bypass cache (5 min default) |

**Response (200):**
```json
{
  "success": true,
  "data": {
    "available": 125.50,
    "pending": 25.00,
    "currency": "USD",
    "last_updated": "2024-01-15T14:30:00Z"
  }
}
```

---

### 4.2 Get Transaction History

**`GET /wallet/transactions`**

**Query Parameters:**
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| page | integer | 1 | Page number |
| page_size | integer | 20 | Items per page (1-100) |
| type | string | - | Filter: credit, debit, reward, refund |
| start_date | string | - | ISO date filter |
| end_date | string | - | ISO date filter |

**Response (200):**
```json
{
  "success": true,
  "data": {
    "transactions": [
      {
        "id": "txn_123",
        "type": "credit",
        "amount": 15.00,
        "currency": "USD",
        "description": "File sale: sunset_beach.jpg",
        "reference_id": "sale_456",
        "status": "completed",
        "created_at": "2024-01-15T10:00:00Z"
      },
      {
        "id": "txn_124",
        "type": "debit",
        "amount": 5.00,
        "currency": "USD",
        "description": "Marketplace purchase: mountain_photo.jpg",
        "reference_id": "purchase_789",
        "status": "completed",
        "created_at": "2024-01-14T15:30:00Z"
      }
    ],
    "total": 45,
    "page": 1,
    "page_size": 20
  }
}
```

---

### 4.3 Get Wallet Summary

**`GET /wallet/summary`**

**Response (200):**
```json
{
  "success": true,
  "data": {
    "total_earned": 450.75,
    "total_spent": 85.25,
    "total_transactions": 67,
    "total_credits": 52,
    "total_debits": 15,
    "this_month": {
      "earned": 125.50,
      "spent": 20.00
    }
  }
}
```

---

## 5. Marketplace APIs

### 5.1 Browse Listings (Public)

**`GET /marketplace`**

Browse marketplace listings. **No authentication required for browsing.**

**Query Parameters:**
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| page | integer | 1 | Page number |
| page_size | integer | 20 | Items per page (1-50) |
| category | string | - | Filter: image, video, audio, document, 3d |
| media_type | string | - | Filter by media type |
| quality_tier | string | - | Filter: platinum, gold, silver, bronze |
| min_price | number | - | Minimum price filter |
| max_price | number | - | Maximum price filter |
| search | string | - | Search query |
| sort_by | string | created_at | Sort field: created_at, price, quality_score, downloads |
| sort_order | string | desc | Sort order: asc, desc |

**Response (200):**
```json
{
  "success": true,
  "data": {
    "listings": [
      {
        "id": "listing_123",
        "title": "Beautiful Sunset Beach Photo",
        "description": "High-resolution photograph of sunset at Malibu beach",
        "file_hash": "sha256:abc123...",
        "thumbnail_url": "https://cdn.ipto.ai/thumbnails/abc123.jpg",
        "preview_url": "https://cdn.ipto.ai/previews/abc123.jpg",
        "media_type": "image",
        "file_size": "4.5 MB",
        "dimensions": "4000x3000",
        "quality_tier": "platinum",
        "quality_score": 0.95,
        "price": 12.50,
        "currency": "USD",
        "downloads": 45,
        "seller": {
          "id": "user_456",
          "name": "John D.",
          "rating": 4.8
        },
        "license_type": "standard",
        "created_at": "2024-01-10T10:00:00Z"
      }
    ],
    "total": 1250,
    "page": 1,
    "page_size": 20
  }
}
```

---

### 5.2 Get Listing Details

**`GET /marketplace/{listing_id}`**

**Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "listing_123",
    "title": "Beautiful Sunset Beach Photo",
    "description": "High-resolution photograph of sunset at Malibu beach...",
    "file_hash": "sha256:abc123...",
    "thumbnail_url": "https://cdn.ipto.ai/thumbnails/abc123.jpg",
    "preview_url": "https://cdn.ipto.ai/previews/abc123.jpg",
    "media_type": "image",
    "mime_type": "image/jpeg",
    "file_size": 4500000,
    "file_size_formatted": "4.5 MB",
    "dimensions": {
      "width": 4000,
      "height": 3000
    },
    "quality_tier": "platinum",
    "quality_score": 0.95,
    "price": 12.50,
    "currency": "USD",
    "downloads": 45,
    "seller": {
      "id": "user_456",
      "name": "John Doe",
      "rating": 4.8,
      "total_sales": 234
    },
    "license_type": "standard",
    "license_terms": "Commercial use allowed. Attribution required.",
    "tags": ["sunset", "beach", "nature", "landscape"],
    "created_at": "2024-01-10T10:00:00Z",
    "updated_at": "2024-01-12T15:30:00Z"
  }
}
```

---

### 5.3 Purchase Listing (Authenticated)

**`POST /marketplace/{listing_id}/purchase`**

**Response (200):**
```json
{
  "success": true,
  "data": {
    "purchase_id": "purchase_789",
    "listing_id": "listing_123",
    "amount": 12.50,
    "currency": "USD",
    "download_url": "https://cdn.ipto.ai/downloads/purchase_789/file.jpg",
    "download_expires_at": "2024-01-16T10:00:00Z",
    "license": {
      "id": "license_abc",
      "type": "standard",
      "issued_at": "2024-01-15T10:00:00Z"
    },
    "transaction_id": "txn_456"
  }
}
```

**Response (402 - Insufficient Balance):**
```json
{
  "success": false,
  "error": "Insufficient wallet balance",
  "required": 12.50,
  "available": 5.00
}
```

---

### 5.4 Get My Purchases (Authenticated)

**`GET /marketplace/purchases`**

**Query Parameters:**
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| page | integer | 1 | Page number |
| page_size | integer | 20 | Items per page |

**Response (200):**
```json
{
  "success": true,
  "data": {
    "purchases": [
      {
        "id": "purchase_789",
        "listing_id": "listing_123",
        "title": "Beautiful Sunset Beach Photo",
        "thumbnail_url": "https://cdn.ipto.ai/thumbnails/abc123.jpg",
        "price": 12.50,
        "purchased_at": "2024-01-15T10:00:00Z",
        "download_url": "https://cdn.ipto.ai/downloads/purchase_789/file.jpg",
        "download_count": 2,
        "license_id": "license_abc"
      }
    ],
    "total": 15,
    "page": 1,
    "page_size": 20
  }
}
```

---

### 5.5 Get Featured Listings

**`GET /marketplace/featured`**

**Query Parameters:**
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| limit | integer | 10 | Max listings (1-20) |

**Response (200):**
```json
{
  "success": true,
  "data": {
    "listings": [...]
  }
}
```

---

### 5.6 Get Categories

**`GET /marketplace/categories`**

**Response (200):**
```json
{
  "success": true,
  "data": {
    "categories": [
      { "id": "image", "name": "Images", "count": 5400 },
      { "id": "video", "name": "Videos", "count": 1200 },
      { "id": "audio", "name": "Audio", "count": 800 },
      { "id": "document", "name": "Documents", "count": 350 },
      { "id": "3d", "name": "3D Models", "count": 150 }
    ]
  }
}
```

---

## 6. Billing APIs

All billing endpoints require authentication.

### 6.1 Get Subscription

**`POST /api/v1/billing/subscription`**

Get current subscription status and usage.

**Response (200):**
```json
{
  "success": true,
  "subscription": {
    "tier": "pro",
    "status": "active",
    "current_period_start": "2024-01-15T00:00:00Z",
    "current_period_end": "2025-02-15T00:00:00Z",
    "cancel_at_period_end": false
  },
  "usage": {
    "files_processed": 450,
    "files_limit": null,
    "storage_used_gb": 12.5,
    "storage_limit_gb": 50,
    "turn_sessions_used": 25,
    "turn_sessions_limit": 100
  },
  "features": {
    "gold_licenses": true,
    "platinum_licenses": false,
    "cloud_sync": true,
    "priority_processing": true,
    "api_access": false
  }
}
```

---

### 6.2 Create Checkout Session

**`POST /api/v1/billing/checkout`**

Create a Stripe checkout session for subscription upgrade.

**Request Body:**
```json
{
  "price_id": "price_pro_monthly",
  "success_url": "ipto://billing/success?session_id={CHECKOUT_SESSION_ID}",
  "cancel_url": "ipto://billing/cancel"
}
```

**Response (200):**
```json
{
  "success": true,
  "session_id": "cs_live_abc123...",
  "url": "https://checkout.stripe.com/c/pay/cs_live_abc123..."
}
```

**Notes:**
- Client opens `url` in system browser
- Stripe redirects to custom `ipto://` protocol URL
- App handles deep link to complete flow

---

### 6.3 Open Customer Portal

**`POST /api/v1/billing/portal`**

Open Stripe customer portal for subscription management.

**Request Body:**
```json
{
  "return_url": "ipto://billing/portal-return"
}
```

**Response (200):**
```json
{
  "success": true,
  "url": "https://billing.stripe.com/p/session/..."
}
```

---

## 7. License APIs

### 7.1 Register License Globally (Authenticated)

**`POST /api/v1/licenses/register`**

Register a license for a file to enable marketplace listing.

**Request Body:**
```json
{
  "file_hash": "sha256:abc123...",
  "license_type": "standard",
  "price": 12.50,
  "terms": "Commercial use allowed",
  "metadata": {
    "title": "Sunset Beach Photo",
    "description": "High-res photo...",
    "tags": ["sunset", "beach"]
  }
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "license_id": "license_abc",
    "listing_id": "listing_123",
    "created_at": "2024-01-15T10:00:00Z"
  }
}
```

---

### 7.2 Sync Licenses (Authenticated)

**`GET /api/v1/licenses`**

Sync licenses from cloud to local storage.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "licenses": [
      {
        "id": "license_abc",
        "file_hash": "sha256:abc123...",
        "license_type": "standard",
        "status": "active",
        "created_at": "2024-01-15T10:00:00Z"
      }
    ],
    "total": 25
  }
}
```

---

### 7.3 Verify License Online (Public)

**`POST /api/v1/licenses/{license_id}/verify`**

Verify a license is valid. **No authentication required.**

**Request Body:**
```json
{
  "file_hash": "sha256:abc123..."
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "valid": true,
    "license_id": "license_abc",
    "license_type": "standard",
    "owner": {
      "id": "user_456",
      "name": "John D."
    },
    "issued_at": "2024-01-15T10:00:00Z",
    "expires_at": null
  }
}
```

---

## Data Models

### Subscription Tiers

| Tier | Price | Features |
|------|-------|----------|
| **Free** | $0 | 100 files/month, 1GB storage, community support |
| **Pro** | $29/mo or $290/yr | Unlimited files, Gold licenses, cloud sync, 50GB storage, priority processing, 100 TURN sessions/month |
| **Enterprise** | $99/mo or $990/yr | Everything in Pro + Platinum licenses, 70% revenue share, unlimited storage, unlimited TURN, SLA, API access |

### Quality Tiers

| Tier | Score Range | Value Multiplier |
|------|-------------|------------------|
| Platinum | 0.90 - 1.00 | 3.0x |
| Gold | 0.75 - 0.89 | 2.0x |
| Silver | 0.50 - 0.74 | 1.0x |
| Bronze | 0.00 - 0.49 | 0.5x |

### Transaction Types

| Type | Direction | Description |
|------|-----------|-------------|
| credit | + | Money received (sale, reward) |
| debit | - | Money spent (purchase) |
| reward | + | System reward (referral, bonus) |
| refund | + | Refund received |

---

## Error Handling

### Standard Error Response

```json
{
  "success": false,
  "error": "Human-readable error message",
  "code": "ERROR_CODE",
  "details": {}
}
```

### HTTP Status Codes

| Code | Meaning |
|------|---------|
| 200 | Success |
| 400 | Bad Request - Invalid parameters |
| 401 | Unauthorized - Missing/invalid token |
| 402 | Payment Required - Insufficient balance |
| 403 | Forbidden - Insufficient permissions |
| 404 | Not Found |
| 409 | Conflict - Resource already exists |
| 429 | Too Many Requests - Rate limited |
| 500 | Internal Server Error |

### Error Codes

| Code | Description |
|------|-------------|
| `AUTH_EXPIRED` | Access token expired |
| `AUTH_INVALID` | Invalid credentials |
| `DEVICE_MISMATCH` | Hardware/installation ID mismatch |
| `INSUFFICIENT_BALANCE` | Wallet balance too low |
| `ALREADY_PURCHASED` | User already owns this item |
| `LISTING_UNAVAILABLE` | Listing no longer available |
| `RATE_LIMITED` | Too many requests |

---

## Environment Variables

```bash
# Stripe Configuration
STRIPE_SECRET_KEY=sk_live_xxx
STRIPE_WEBHOOK_SECRET=whsec_xxx
STRIPE_PRICE_PRO_MONTHLY=price_xxx
STRIPE_PRICE_PRO_YEARLY=price_yyy
STRIPE_PRICE_ENTERPRISE_MONTHLY=price_zzz
STRIPE_PRICE_ENTERPRISE_YEARLY=price_www

# JWT Configuration
JWT_SECRET=your-secret-key
JWT_EXPIRES_IN=3600
REFRESH_TOKEN_EXPIRES_IN=2592000

# Email (Magic Link)
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_USER=apikey
SMTP_PASS=SG.xxx
MAGIC_LINK_BASE_URL=https://api.ipto.ai/auth/verify

# CDN
CDN_BASE_URL=https://cdn.ipto.ai
MODEL_STORAGE_URL=https://cdn.ipto.ai/models
```

---

## Deep Link Protocol

The desktop app registers `ipto://` as a custom protocol handler:

| URL | Trigger |
|-----|---------|
| `ipto://billing/success?session_id={id}` | Checkout completed |
| `ipto://billing/cancel` | Checkout cancelled |
| `ipto://billing/portal-return` | Portal session ended |
| `ipto://auth/verify?token={token}` | Magic link clicked (alternative to polling) |

---

## Rate Limits

| Endpoint Category | Limit |
|-------------------|-------|
| Authentication | 5 requests/minute |
| Telemetry scan batch | 10 requests/minute |
| Marketplace browse | 60 requests/minute |
| Wallet/Billing | 30 requests/minute |
| File downloads | 100 requests/hour |
