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

```json
{
  "api": {
    "baseUrl": "https://api.ipto.ai",
    "timeout": 30000
  }
}
```

### Feature Flags

```json
{
  "features": {
    "telemetry": true,
    "autoUpdate": true,
    "offlineMode": true
  }
}
```

### Processing Settings

```json
{
  "processing": {
    "maxConcurrent": 2,
    "respectIdle": true
  }
}
```

## Common Environment Variables

| Variable | Description |
|----------|-------------|
| `API_BASE_URL` | Override API server URL |
| `ENABLE_TELEMETRY` | Enable/disable telemetry (`true`/`false`) |
| `APP_LOG_LEVEL` | Log level (`debug`, `info`, `warn`, `error`) |

## Using Configuration in Code

```javascript
const { getAppConfig } = require('./modules/config/AppConfig');

const appConfig = getAppConfig();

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
