# IPTO-DMT (Data Management Tool)

A privacy-first Electron.js desktop application that processes local files using locally running LLMs and VLMs to generate quality scores, metadata, and digital licenses.

## Features

- **Local AI Processing**: All file analysis happens locally using LLMs (node-llama-cpp) and VLMs
- **File Quality Scoring**: Advanced text quality metrics including readability, coherence, and perplexity
- **Value Rating System**: Multi-dimensional file value assessment (content, rarity, commercial, educational, technical)
- **IPTO Digital Licensing**: Automated license generation with cryptographic signatures
- **Background Processing**: Idle-aware processing that runs when your system is not in use
- **P2P File Transfer**: WebRTC-based secure file sharing
- **Cross-Platform**: Windows, macOS, and Linux support with system tray integration

## Quick Start

### Prerequisites

- **Node.js** 18.x or later
- **npm** 8.x or later
- **Python** 3.8+ (required for node-llama-cpp compilation)
- **Build tools**: gcc, g++, make (Linux/macOS) or Visual Studio Build Tools (Windows)

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd ipto-dmt

# Install dependencies
npm install

# Build CSS
npm run build:css

# Run in development mode
npm run dev
```

### Building

```bash
# Build for current platform
npm run build

# Build for specific platforms
npm run build:win     # Windows (x64, ia32, arm64)
npm run build:mac     # macOS (x64, arm64, universal)
npm run build:linux   # Linux (x64, arm64, armv7l)

# Build all platforms
npm run build:all
```

## Project Structure

```
ipto-dmt/
├── src/
│   ├── main/                    # Electron main process
│   │   ├── main.js              # Application entry point
│   │   ├── MainOrchestrator.js  # Central coordination hub
│   │   ├── ipc/                 # IPC handlers (modular)
│   │   │   ├── folderHandlers.js
│   │   │   ├── processingHandlers.js
│   │   │   ├── authHandlers.js
│   │   │   ├── licenseHandlers.js
│   │   │   ├── billingHandlers.js
│   │   │   ├── webrtcHandlers.js
│   │   │   └── systemHandlers.js
│   │   └── modules/             # Feature modules
│   │       ├── database/        # SQLite with repositories
│   │       ├── llm/             # LLM processing
│   │       ├── vlm/             # Vision model processing
│   │       ├── scoring/         # Quality metrics
│   │       ├── licensing/       # IPTO licensing
│   │       └── ...
│   ├── renderer/                # Vue.js frontend
│   │   ├── components/          # Vue components
│   │   ├── renderer.js          # Main Vue app
│   │   └── styles/              # Tailwind CSS
│   └── preload/                 # Secure IPC bridge
├── tests/
│   ├── unit/                    # Unit tests (Jest)
│   └── integration/             # Integration tests
├── models/                      # AI model storage
│   ├── llm/                     # LLM models (GGUF)
│   └── vlm/                     # Vision models
├── docs/                        # Documentation
└── .github/workflows/           # CI/CD pipelines
```

## Testing

```bash
# Run all tests
npm test

# Run tests with coverage
npm run test:coverage

# Run tests in watch mode
npm run test:watch
```

**Test Coverage**: 87 tests across unit and integration suites covering:
- Database repositories (FileRepository, QueueRepository)
- Schema creation and migrations
- IPC handler registration
- File processing pipeline
- Vue component definitions

## Architecture

The application uses an event-driven modular architecture:

```
┌─────────────────────────────────────────────────────────┐
│                     Vue.js UI                           │
└─────────────────────┬───────────────────────────────────┘
                      │ IPC
┌─────────────────────▼───────────────────────────────────┐
│                 Main Orchestrator                        │
├─────────────┬─────────────┬─────────────┬───────────────┤
│ File Watcher│ Background  │ Database    │ System Tray   │
│             │ Worker      │ Manager     │ Manager       │
├─────────────┼─────────────┼─────────────┼───────────────┤
│ LLM         │ VLM         │ Scoring     │ IPTO          │
│ Processor   │ Processor   │ Module      │ Licensing     │
└─────────────┴─────────────┴─────────────┴───────────────┘
                      │
              ┌───────▼───────┐
              │ SQLite DB     │
              └───────────────┘
```

## Documentation

| Document | Description |
|----------|-------------|
| [docs/](docs/) | Full documentation index |
| [docs/building.md](docs/building.md) | Build instructions for all platforms |
| [docs/configuration.md](docs/configuration.md) | Configuration system reference |
| [docs/ci-cd.md](docs/ci-cd.md) | CI/CD workflow documentation |
| [docs/architecture.md](docs/architecture.md) | System architecture details |
| [docs/text-quality-metrics.md](docs/text-quality-metrics.md) | Quality metrics documentation |
| [docs/value-rating.md](docs/value-rating.md) | File value assessment system |
| [docs/licensing.md](docs/licensing.md) | IPTO licensing system docs |
| [CLAUDE.md](CLAUDE.md) | AI assistant development guide |

## Configuration

The application uses a multi-layered configuration system:

1. **Environment Variables** (highest priority)
2. **Build-time Configuration** (`build-config.json`)
3. **Runtime User Configuration** (`config.json`)
4. **Default Values** (lowest priority)

See [docs/configuration.md](docs/configuration.md) for detailed configuration options.

## Development

### Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development mode |
| `npm run build` | Build for current platform |
| `npm run build:css` | Build Tailwind CSS |
| `npm run dev:css` | Watch CSS changes |
| `npm test` | Run test suite |
| `npm run build:clean` | Clean and rebuild |

### Adding New IPC Handlers

1. Create handler file in `src/main/ipc/`
2. Register in `src/main/ipc/index.js`
3. Add corresponding API in `src/preload/preload.js`
4. Write tests in `tests/integration/`

### Database Migrations

Database schema is defined in `src/main/modules/database/schema/tables.js`. Migrations are applied automatically on startup.

## Security

- **Local Processing**: All AI processing happens locally - files never leave your machine
- **Electron Hardening**: nodeIntegration disabled, contextIsolation enabled, sandbox enabled
- **Content Security Policy**: Strict CSP enforced via headers
- **Secure IPC**: All main-renderer communication through secure preload bridge

## Contributing

1. Read [CLAUDE.md](CLAUDE.md) for development guidelines
2. Create feature branch from `main`
3. Write tests for new functionality
4. Ensure all tests pass (`npm test`)
5. Submit pull request

## License

MIT License

## Support

- [GitHub Issues](https://github.com/anthropics/ipto-dmt/issues)
- [Documentation](docs/)
