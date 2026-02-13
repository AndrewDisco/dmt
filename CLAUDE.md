# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

IPTO-DMT (Data Management Tool) is an Electron.js desktop application that processes local files using locally running LLMs and VLMs to generate quality scores and metadata. All processing happens locally - files never leave the user's machine.

**Tech Stack**: Electron.js, Vue.js 3, TailwindCSS, SQLite, node-llama-cpp

## Development Commands

```bash
# Development
npm run dev              # Start with database recreation
npm start                # Start production mode

# Building
npm run build            # Build for current platform
npm run build:win        # Windows (x64, ia32, arm64)
npm run build:mac        # macOS (x64, arm64)
npm run build:linux      # Linux (x64, arm64, armv7l)

# Environment-specific builds
npm run config:dev && npm run build     # Development (https://localhost:8000)
npm run config:staging && npm run build # Staging API
npm run config:prod && npm run build    # Production API

# CSS
npm run build:css        # Build TailwindCSS
npm run dev:css          # Watch mode for CSS
```

## Architecture

### Directory Structure

```
src/
├── main/                    # Electron main process
│   ├── main.js              # Entry point, IPC handlers
│   ├── MainOrchestrator.js  # Central coordination
│   └── modules/
│       ├── config/          # AppConfig singleton
│       ├── database/        # DatabaseManager (SQLite)
│       ├── llm/             # LLM processing
│       ├── vlm/             # VLM processing
│       ├── models/          # ModelManager
│       ├── network/         # BootstrapService, DownloadManager
│       ├── queue/           # ProcessingQueue
│       ├── worker/          # BackgroundWorker
│       └── system/          # SystemTrayManager
├── renderer/                # Vue.js frontend
│   ├── renderer.js          # Main Vue app
│   └── styles.css           # TailwindCSS source
└── preload/                 # Secure IPC bridge
```

### Key Patterns

- **MainOrchestrator**: Central hub coordinating file watching, processing queues, and event emission
- **AppConfig Singleton**: Access via `getAppConfig()` - handles build-time and runtime configuration
- **IPC Communication**: All main-renderer communication through preload scripts
- **Background Processing**: Files processed during system idle time via BackgroundWorker

### Database Tables

- `files` - File metadata and processing status
- `processing_queue` - Background processing queue
- `manifests` - Generated file manifests with SHA-3 hashes
- `users` - Remote authentication (optional)
- `models` - AI model management

## Build System

### Environment Configuration

Three build environments with auto-detection from git tags:

| Tag Pattern | Environment | API URL |
|-------------|-------------|---------|
| `v1.0.0` | production | https://api.ipto.ai |
| `v1.0.0-staging.1` | staging | https://dev-api.ipto.ai |
| `v1.0.0-dev.1` | development | https://localhost:8000 |

Build metadata (type, ID, timestamp) is generated at build time and accessible via `appConfig.getBuildInfo()`.

### Model Files

Models are **excluded from builds** and downloaded at runtime:
- Stored in Git LFS for development (`git lfs pull`)
- Downloaded via BootstrapService on first run
- Located in `models/llm/` and `models/vlm/`

### CI/CD Workflows

**Release** (`.github/workflows/release.yml`):
- Triggered by published GitHub releases or manual dispatch
- Auto-detects environment from tag pattern
- Builds all platforms: Windows (.exe), macOS (.dmg), Linux (.deb, .rpm, .AppImage)
- Excludes model files, generates checksums

**CI** (`.github/workflows/ci.yml`):
- Runs on push/PR to main/develop
- Validates configuration, builds CSS, tests pack builds
- Verifies model files excluded from output

## Development Guidelines

### Adding Features

1. **File Processing**: Coordinate through MainOrchestrator, respect idle detection
2. **Database**: Use DatabaseManager, handle cleanup, use transactions for multi-table ops
3. **AI Models**: Use processors in `llm/` or `vlm/`, handle initialization failures gracefully
4. **IPC**: Add handlers in main.js, expose via preload scripts, handle errors/timeouts
5. **UI**: Vue components in renderer/, use Tailwind classes, handle real-time updates

### Security Considerations

- Files never leave local machine (privacy-first)
- Content Security Policy in renderer
- Validate all IPC inputs
- Sandboxed renderer processes

<<<<<<< HEAD
See `docs/building.md` for detailed build instructions and platform-specific requirements.
=======
### Testing

Build verification via CI:
- Configuration system validation
- Pack builds on all platforms
- Model file exclusion verification

## Configuration Reference

### AppConfig Methods

```javascript
const appConfig = getAppConfig();

appConfig.getApiBaseUrl();     // API URL for current environment
appConfig.getBuildType();      // 'development' | 'staging' | 'production'
appConfig.getBuildId();        // e.g., '20240115120000-abc1234'
appConfig.getBuildInfo();      // { type, id, timestamp }
appConfig.isFeatureEnabled('telemetry');
```

### Files

- `build-config.{env}.json` - Environment-specific build settings
- `config.json` - Runtime user configuration
- `electron-builder.json` - Build and packaging settings

## Documentation

- [docs/setup.md](./docs/setup.md) - Development setup guide
- [docs/configuration.md](./docs/configuration.md) - Configuration system details
- [docs/architecture.md](./docs/architecture.md) - System architecture overview
- [docs/reference/](./docs/reference/) - Internal technical specifications
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
