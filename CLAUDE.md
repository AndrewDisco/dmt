# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

IPTO-DMT (Data Management Tool) is an Electron.js desktop application that processes local files using locally running LLMs (Large Language Models) and VLMs (Vision Language Models) to generate quality scores and metadata. The application is built with Vue.js frontend and uses local AI processing with background processing capabilities.

## Development Commands

### Running the Application
- `npm run dev` - Start development mode with database recreation and environment variables
- `npm start` - Start production mode

### Building
- `npm run build` - Build for current platform
- `npm run build:all` - Build for all platforms (Windows, macOS, Linux)
- `npm run build:win` - Windows-specific build
- `npm run build:mac` - macOS-specific build
- `npm run build:linux` - Linux-specific build
- `npm run build:clean` - Clean dist folder and rebuild
- `npm run build:debug` - Build with debug output enabled

### CSS and Styling
- `npm run build:css` - Build Tailwind CSS styles
- `npm run dev:css` - Watch mode for CSS development

### Testing
- Run individual component tests from the `tests/` directory:
  - `node tests/unit/test-enhanced-llm-processor.js`
  - `node tests/unit/test-enhanced-scoring-module.js`
  - `node tests/unit/test-ipto-licensing-system.js`
  - `node tests/unit/test-enhanced-vlm-processor.js`
- Integration tests: `node tests/examples/integration-examples.js`

### Model Management
- Models are automatically downloaded on first run via bootstrap service
- Local model storage in `models/` directory (llm/ and vlm/ subdirectories)

## Architecture Overview

### Core Components Structure
The application follows a modular orchestrator pattern with these key components:

#### Main Orchestrator (`src/main/MainOrchestrator.js`)
Central coordination hub that manages:
- File watching and processing queues
- Background worker coordination
- Event emission and system metrics
- Database operations and file metadata management
- LLM/VLM processor integration

#### Modular System (`src/main/modules/`)
- **Database**: `modules/database/DatabaseManager.js` - SQLite operations
- **File Processing**: `modules/queue/ProcessingQueue.js`, `modules/worker/BackgroundWorker.js`
- **AI Processing**: `modules/llm/LLMProcessor.js`, `modules/vlm/VLMProcessor.js`
- **File Operations**: `modules/filewatch/FileWatcher.js`, `modules/parsing/FileParser.js`
- **System Integration**: `modules/system/SystemTrayManager.js`
- **Network Features**: `modules/webrtc/WebRTCFileTransfer.js`, `modules/network/BootstrapService.js`
- **Model Management**: `modules/models/ModelManager.js`

#### Electron Process Structure
- **Main Process**: `src/main/main.js` - IPC handlers, window management, system integration
- **Renderer Process**: `src/renderer/` - Vue.js frontend application
- **Preload Scripts**: `src/preload/` - Secure IPC bridge

### Database Schema
SQLite database with tables for:
- `files` - File metadata and processing status
- `processing_queue` - Background processing queue
- `manifests` - Generated file manifests with SHA-3 hashes
- `users` - Remote authentication (optional)
- `models` - AI model management

### Processing Pipeline
1. Folder selection triggers file watching
2. Files queued for processing in database
3. Background worker processes files during idle time
4. AI models (LLM/VLM) analyze content
5. Quality scores and metadata generated
6. Results stored with SHA-3 hashes

## Key Technologies

### Core Stack
- **Electron.js** - Desktop application framework
- **Vue.js 3** - Frontend framework
- **TailwindCSS** - Utility-first CSS framework
- **SQLite3** - Local database
- **node-llama-cpp** - Local LLM integration

### AI Integration
- Local LLM processing using node-llama-cpp
- VLM (Vision Language Model) for image analysis
- Background processing with idle detection
- Modular model management system

### System Features
- Cross-platform system tray integration
- File watching with chokidar
- WebRTC P2P file transfer
- Auto-updater integration
- Content Security Policy enforcement

## Development Guidelines

### File Processing
When working with file processing features:
- Always use the MainOrchestrator for coordination
- File processing should respect idle detection settings
- All file operations should update database records
- Processing status should emit real-time updates

### Database Operations
- Use DatabaseManager for all SQLite operations
- Maintain referential integrity between tables
- Always handle database connection cleanup
- Use transactions for multi-table operations

### AI Model Integration
- LLM/VLM instances are managed through processors
- Models are loaded lazily and cached
- Always handle model initialization failures gracefully
- Respect system resources during processing

### IPC Communication
- All main-renderer communication goes through secure IPC
- Use preload scripts for API exposure
- Handle IPC errors and timeouts appropriately
- Emit real-time updates for UI synchronization

### System Integration
- System tray is cross-platform with fallbacks
- Handle different OS behaviors (especially Linux)
- Provide keyboard shortcuts and notifications
- Maintain background processing capabilities

### Security Considerations
- Files never leave the local machine (privacy-first)
- Use Content Security Policy in renderer
- Sandbox renderer processes
- Validate all IPC inputs
- Secure storage of sensitive data

## Configuration Management

### Application Config (`config.json`)
- Selected folders for processing
- Processing settings (idle detection, concurrency)
- User preferences and authentication

### Build Configuration
- `electron-builder.json` - Build and packaging settings
- `tailwind.config.js` - CSS framework configuration
- `postcss.config.js` - CSS processing pipeline

### Development Environment
- Set `NODE_ENV=development` for debug features
- Use `RECREATE_DB=1` to reset database during development
- DevTools available in development mode

## Testing Strategy

The project uses a comprehensive testing framework with independent component tests:
- Unit tests in `tests/unit/` for isolated component testing
- Example tests in `tests/examples/` for usage demonstrations
- Integration tests for end-to-end workflows
- All tests use mock implementations for external dependencies

## Common Tasks

### Adding New File Processors
1. Create processor in `src/main/modules/processing/`
2. Register with MainOrchestrator
3. Add database schema updates if needed
4. Create corresponding tests

### Extending AI Capabilities
1. Add new processor to appropriate module (`llm/` or `vlm/`)
2. Update model management in ModelManager
3. Integrate with BackgroundWorker
4. Add configuration options

### UI Development
1. Vue components in `src/renderer/`
2. Use Tailwind classes for styling
3. Communicate with main process via IPC
4. Handle real-time updates from main process

### System Integration Features
1. Add handlers to SystemTrayManager
2. Update main process IPC handlers
3. Consider cross-platform compatibility
4. Test on all supported platforms

## Build and Deployment

### Local Development Builds
The application supports comprehensive cross-platform building:
- Multi-architecture support (x64, arm64, ia32)
- Platform-specific installers and packages
- Code signing and notarization support

### CI/CD Workflows

#### Release Workflow (`.github/workflows/release.yml`)
**Triggered by**:
- Published GitHub releases
- Manual workflow dispatch with version input

**Generates installers for**:
- **Windows**: `.exe` installers and `.zip` archives (x64, ia32, arm64)
- **macOS**: `.dmg` installers and `.zip` archives (x64, arm64) with code signing support
- **Linux**: `.deb`, `.rpm`, `.AppImage`, and `.tar.gz` packages (x64, arm64, armv7l)
- **Generic**: `.zip` and `.tgz` archives for other platforms

**Features**:
- Automatic artifact organization and checksums
- Code signing for macOS (when certificates configured)
- Release asset upload to GitHub releases
- Cross-platform matrix builds

#### CI Workflow (`.github/workflows/ci.yml`)
**Triggered by**: Push to main/develop branches, pull requests

**Purpose**:
- Run tests across all components
- Validate build processes without creating installers
- Test pack builds for development verification

### Creating a Release
1. **Tag-based Release**: Create and publish a GitHub release with a version tag (e.g., `v1.0.0`)
2. **Manual Release**: Use "Run workflow" in GitHub Actions with version input
3. Workflow automatically builds all platform variants and uploads to the release

### Secrets Configuration
For full functionality, configure these repository secrets:
- **macOS Code Signing**: `CSC_LINK`, `CSC_KEY_PASSWORD`, `APPLE_ID`, `APPLE_ID_PASSWORD`, `APPLE_TEAM_ID`
- **GitHub Token**: `GITHUB_TOKEN` (automatically provided)

See `docs/building.md` for detailed build instructions and platform-specific requirements.