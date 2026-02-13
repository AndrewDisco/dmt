<<<<<<< HEAD
# Configuration System

IPTO-DMT uses a flexible, multi-layered configuration system that allows for environment-specific builds while maintaining offline functionality and graceful fallbacks.

## Configuration Priority

Configuration values are loaded in the following priority order (highest to lowest):

1. **Environment Variables** (highest priority)
2. **Build-time Configuration** (build-config.json)
3. **Runtime User Configuration** (config.json)
4. **Default Values** (lowest priority)

## Quick Start

### For Development

```bash
# Run with development configuration
npm run dev

# Build with development configuration
npm run build:dev
```

### For Production

```bash
# Build with production configuration
npm run build

# Or specific platforms
npm run build:win
npm run build:mac
npm run build:linux
```

### For Staging

```bash
# Build with staging configuration
npm run build:staging
```

## Configuration Files

### 1. Environment Variables (.env)

Copy `.env.example` to `.env` for local development:

```bash
cp .env.example .env
```

Edit `.env` to override any configuration values:

```env
API_BASE_URL=http://localhost:8000
ENABLE_TELEMETRY=false
```

**Note:** Environment variables have the highest priority and will override all other configuration sources.

### 2. Build-time Configuration (build-config.*.json)

Three environment-specific configuration files are provided:

- **build-config.production.json** - Production builds (default)
- **build-config.staging.json** - Staging builds
- **build-config.development.json** - Development builds

These files contain environment-specific settings like:
- API base URL
- Stripe price IDs
- Feature flags
- Telemetry settings

The appropriate file is automatically copied to `build-config.json` during the build process based on the build script used.

### 3. Runtime User Configuration (config.json)

This file stores user-specific settings and is created/updated at runtime:
- Selected folders
- Processing settings
- Device ID
- Authentication state

## Available Configuration Options

### API Configuration
=======
# Configuration

IPTO-DMT uses a layered configuration system with environment-specific builds.

## Quick Start

```bash
# Development (localhost API)
npm run dev

# Production build (default)
npm run build

# Staging build
npm run build:staging
```

## Build Environments

| Environment | API URL | Tag Pattern |
|-------------|---------|-------------|
| development | `https://localhost:8000` | `v1.0.0-dev.1` |
| staging | `https://dev-api.ipto.ai` | `v1.0.0-staging.1` |
| production | `https://api.ipto.ai` | `v1.0.0` |

## Configuration Priority

Values are loaded in order (highest priority first):

1. **Environment Variables** - Override everything
2. **Build Configuration** - `build-config.json` (generated at build time)
3. **Runtime Configuration** - `config.json` (user settings)
4. **Default Values**

## Configuration Files

| File | Purpose |
|------|---------|
| `build-config.{env}.json` | Environment-specific settings (API URLs, features) |
| `build-config.json` | Generated at build time from environment config |
| `config.json` | Runtime user settings (folders, preferences) |

## Key Configuration Options

### API Settings
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e

```json
{
  "api": {
    "baseUrl": "https://api.ipto.ai",
<<<<<<< HEAD
    "timeout": 30000,
    "retryAttempts": 3,
    "retryDelay": 1000
=======
    "timeout": 30000
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
  }
}
```

<<<<<<< HEAD
| Option | Type | Default | Description |
|--------|------|---------|-------------|
| baseUrl | string | https://api.ipto.ai | API server URL |
| timeout | number | 30000 | Request timeout in milliseconds |
| retryAttempts | number | 3 | Number of retry attempts |
| retryDelay | number | 1000 | Delay between retries (ms) |

### Application Configuration

```json
{
  "app": {
    "name": "IPTO.AI",
    "environment": "production",
    "logLevel": "info"
  }
}
```

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| name | string | IPTO.AI | Application name |
| environment | string | production | Environment (development/staging/production) |
| logLevel | string | info | Log level (debug/info/warn/error) |

=======
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
### Feature Flags

```json
{
  "features": {
    "telemetry": true,
    "autoUpdate": true,
<<<<<<< HEAD
    "webrtcSharing": true,
    "cloudSync": true,
=======
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
    "offlineMode": true
  }
}
```

<<<<<<< HEAD
| Flag | Type | Default | Description |
|------|------|---------|-------------|
| telemetry | boolean | true | Enable anonymous telemetry |
| autoUpdate | boolean | true | Enable automatic updates |
| webrtcSharing | boolean | true | Enable P2P file sharing |
| cloudSync | boolean | true | Enable cloud license sync |
| offlineMode | boolean | true | Enable offline queue |

### Stripe Configuration

```json
{
  "stripe": {
    "priceProMonthly": "price_xxx",
    "priceProYearly": "price_xxx",
    "priceEnterpriseMonthly": "price_xxx",
    "priceEnterpriseYearly": "price_xxx"
  }
}
```

Configure Stripe price IDs for each subscription tier and billing cycle.

### Processing Configuration
=======
### Processing Settings
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e

```json
{
  "processing": {
    "maxConcurrent": 2,
<<<<<<< HEAD
    "respectIdle": true,
    "chunkSize": 65536,
    "defaultPaused": false
=======
    "respectIdle": true
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
  }
}
```

<<<<<<< HEAD
| Option | Type | Default | Description |
|--------|------|---------|-------------|
| maxConcurrent | number | 2 | Max concurrent file processing |
| respectIdle | boolean | true | Only process when system is idle |
| chunkSize | number | 65536 | File transfer chunk size (bytes) |
| defaultPaused | boolean | false | Start with processing paused |

### Offline Configuration

```json
{
  "offline": {
    "queueMaxSize": 100,
    "queueMaxAgeDays": 7,
    "enabled": true
  }
}
```

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| queueMaxSize | number | 100 | Max queued offline requests |
| queueMaxAgeDays | number | 7 | Max age of queued requests (days) |
| enabled | boolean | true | Enable offline queue |

## Build Scripts

### Configuration Scripts

```bash
# Prepare configuration for specific environment
npm run config:dev        # Development
npm run config:staging    # Staging
npm run config:prod       # Production
```

### Build Scripts with Configuration

```bash
# Production builds (uses build-config.production.json)
npm run build             # All platforms
npm run build:win         # Windows
npm run build:mac         # macOS
npm run build:linux       # Linux

# Development builds (uses build-config.development.json)
npm run build:dev         # All platforms
npm run build:dev:win     # Windows only
npm run build:dev:mac     # macOS only
npm run build:dev:linux   # Linux only

# Staging builds (uses build-config.staging.json)
npm run build:staging
npm run build:staging:win
npm run build:staging:mac
npm run build:staging:linux
```

## Offline & Unauthenticated Support

The application is designed to work fully offline and without authentication:

### Offline Functionality

- **Local Processing**: All file processing happens locally using local AI models
- **Offline Queue**: API requests are queued when offline and processed when connection is restored
- **Graceful Degradation**: Features requiring authentication/network gracefully degrade to local-only mode

### Without Authentication

The following features work without authentication:
- ✅ Local file processing
- ✅ File watching and monitoring
- ✅ Quality scoring and metadata generation
- ✅ License generation (local only)
- ✅ P2P file sharing (with fallback to public STUN servers)
- ✅ System tray integration
- ✅ Background processing

Features requiring authentication:
- ❌ Cloud license sync
- ❌ Stripe billing/subscriptions
- ❌ TURN relay servers (P2P still works with STUN)
- ❌ Telemetry submission (queued for later)

## Using Configuration in Code

### Access Configuration

=======
## Common Environment Variables

| Variable | Description |
|----------|-------------|
| `API_BASE_URL` | Override API server URL |
| `ENABLE_TELEMETRY` | Enable/disable telemetry (`true`/`false`) |
| `APP_LOG_LEVEL` | Log level (`debug`, `info`, `warn`, `error`) |

## Using Configuration in Code

>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
```javascript
const { getAppConfig } = require('./modules/config/AppConfig');

const appConfig = getAppConfig();

<<<<<<< HEAD
// Get specific value
const apiUrl = appConfig.get('api.baseUrl');

// Get nested object
const apiConfig = appConfig.get('api');

// Check feature flag
if (appConfig.isFeatureEnabled('telemetry')) {
  // Track telemetry
}

// Convenience methods
const baseUrl = appConfig.getApiBaseUrl();
const timeout = appConfig.getApiTimeout();
const isDev = appConfig.isDevelopment();
```

### Print Configuration Summary

```javascript
const { getAppConfig } = require('./modules/config/AppConfig');
getAppConfig().printSummary();
```

Output:
```
=== Application Configuration Summary ===
Environment: production
API Base URL: https://api.ipto.ai
Telemetry: Enabled
Auto Update: Enabled
Cloud Sync: Enabled
Offline Mode: Enabled
=========================================
```

## Environment Variables Reference

### API Configuration
- `API_BASE_URL` - API server URL
- `API_TIMEOUT` - Request timeout in milliseconds

### Application Configuration
- `APP_NAME` - Application name
- `APP_ENVIRONMENT` - Environment (development/staging/production)
- `APP_LOG_LEVEL` - Log level (debug/info/warn/error)

### Feature Flags
- `ENABLE_TELEMETRY` - Enable anonymous telemetry (true/false)
- `ENABLE_AUTO_UPDATE` - Enable automatic updates (true/false)
- `ENABLE_WEBRTC_SHARING` - Enable P2P file sharing (true/false)
- `ENABLE_CLOUD_SYNC` - Enable cloud license sync (true/false)

### Stripe Configuration
- `STRIPE_PRICE_PRO_MONTHLY` - Pro monthly price ID
- `STRIPE_PRICE_PRO_YEARLY` - Pro yearly price ID
- `STRIPE_PRICE_ENTERPRISE_MONTHLY` - Enterprise monthly price ID
- `STRIPE_PRICE_ENTERPRISE_YEARLY` - Enterprise yearly price ID

### Model Configuration
- `DEFAULT_LLM_MODEL` - Default LLM model filename
- `DEFAULT_VLM_MODEL` - Default VLM model filename

### Processing Configuration
- `DEFAULT_MAX_CONCURRENT` - Max concurrent processing
- `DEFAULT_RESPECT_IDLE` - Respect idle state (true/false)
- `DEFAULT_CHUNK_SIZE` - File transfer chunk size

### Offline Configuration
- `OFFLINE_QUEUE_MAX_SIZE` - Max queued requests
- `OFFLINE_QUEUE_MAX_AGE_DAYS` - Max age in days
- `OFFLINE_MODE_ENABLED` - Enable offline mode (true/false)

### Security Configuration
- `TOKEN_ENCRYPTION_ENABLED` - Enable token encryption (true/false)
- `FILE_PERMISSIONS_STRICT` - Use strict file permissions (true/false)

### Deep Link Configuration
- `DEEP_LINK_PROTOCOL` - Deep link protocol name (default: ipto)

### Development Configuration
- `DEV_AUTO_OPEN_DEVTOOLS` - Auto-open DevTools in development (true/false)
- `DEV_SKIP_MODEL_DOWNLOAD` - Skip model downloads (true/false)

## Best Practices

### For Developers

1. **Use .env for local development**: Copy `.env.example` to `.env` and customize
2. **Never commit .env**: It's in .gitignore for a reason
3. **Test with different configs**: Test your features with all three build configurations
4. **Use feature flags**: Wrap new features in feature flags for gradual rollout

### For Deployment

1. **Always use build configs**: Use `build-config.*.json` files for different environments
2. **Protect production configs**: Keep production Stripe price IDs secure
3. **Version control configs**: Commit `build-config.*.json` files to version control
4. **Document changes**: Document any new configuration options

### For Users

1. **Don't edit build-config.json**: It will be overwritten during builds
2. **Use config.json for settings**: User preferences are stored in config.json
3. **API URL in config.json**: Users can override API URL in config.json if needed

## Troubleshooting

### Configuration not loading

1. Check configuration priority order
2. Verify build-config.json exists
3. Check environment variables aren't overriding
4. Run with DEBUG logging: `APP_LOG_LEVEL=debug npm start`

### Wrong API URL

1. Check which build configuration was used
2. Verify API_BASE_URL environment variable
3. Check config.json api.baseUrl value
4. Print configuration summary to debug

### Features not working

1. Check feature flags in build configuration
2. Verify environment variables
3. Check if feature requires authentication
4. Verify offline mode is enabled if needed

## Security Considerations

- **Never commit secrets**: Use environment variables for sensitive data
- **Stripe price IDs**: Use test IDs in development/staging
- **API URLs**: Use localhost/staging URLs for non-production builds
- **Token encryption**: Keep enabled in production
- **File permissions**: Use strict mode in production

## Examples

### Example: Custom API URL for Development

Create `.env`:
```env
API_BASE_URL=http://192.168.1.100:8000
ENABLE_TELEMETRY=false
```

### Example: Building for Different Environments

```bash
# Build for staging with staging API
npm run build:staging:linux

# Build for production with production API
npm run build:linux

# Build for development with local API
npm run build:dev:linux
```

### Example: Override Single Setting

```bash
# Run with custom API URL
API_BASE_URL=https://custom-api.example.com npm start
```

### Example: Disable Features

Create `.env`:
```env
ENABLE_TELEMETRY=false
ENABLE_AUTO_UPDATE=false
ENABLE_CLOUD_SYNC=false
```

## Migration Guide

If you're updating from an older version without the configuration system:

1. Copy `.env.example` to `.env` (if you need local overrides)
2. Review `build-config.production.json` and update API URLs
3. Update Stripe price IDs in build configurations
4. Rebuild application with new build scripts
5. Test all features to ensure configuration is correct
=======
// Get values
appConfig.getApiBaseUrl();           // API URL
appConfig.getBuildType();            // 'development' | 'staging' | 'production'
appConfig.isFeatureEnabled('telemetry');  // Check feature flag

// Print summary
appConfig.printSummary();
```

## Local Development

Create a `.env` file (copy from `.env.example`) to override settings locally:

```env
API_BASE_URL=http://localhost:8000
ENABLE_TELEMETRY=false
APP_LOG_LEVEL=debug
```

The `.env` file is gitignored and won't affect builds.
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
