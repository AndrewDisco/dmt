# Development Setup Guide

This guide covers setting up a development environment for IPTO-DMT.

## Prerequisites

- **Node.js** 18.x or higher
- **npm** 8.x or higher
- **Python** 3.8+ (required for native module compilation)
- **Git** with Git LFS enabled
- **Build tools**:
  - macOS: Xcode Command Line Tools (`xcode-select --install`)
  - Linux: `build-essential` package
  - Windows: Visual Studio Build Tools

## Quick Start

```bash
# Clone the repository
git clone https://github.com/ipto-ai/ipto-dmt.git
cd ipto-dmt

# Pull Git LFS files (model files)
git lfs pull

# Install dependencies
npm install

# Run in development mode
npm run dev
```

## Project Structure

```
ipto-dmt/
├── src/
│   ├── main/              # Electron main process
│   │   ├── main.js        # Entry point
│   │   ├── modules/       # Modular components
│   │   │   ├── api/       # API client
│   │   │   ├── auth/      # Authentication
│   │   │   ├── config/    # Configuration manager
│   │   │   ├── database/  # SQLite operations
│   │   │   ├── llm/       # LLM processing
│   │   │   ├── vlm/       # VLM processing
│   │   │   ├── models/    # Model management
│   │   │   └── network/   # Network services
│   │   └── *.js           # Core utilities
│   ├── renderer/          # Vue.js frontend
│   │   ├── renderer.js    # Main Vue app
│   │   ├── index.html     # Entry HTML
│   │   └── styles.css     # TailwindCSS source
│   └── preload/           # Secure IPC bridge
├── models/                # AI model files (Git LFS)
│   ├── llm/               # Language models
│   └── vlm/               # Vision models
├── build/                 # Build resources
├── scripts/               # Build scripts
└── docs/                  # Documentation
```

## Development Commands

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development mode (recreates database) |
| `npm start` | Start production mode |
| `npm run build:css` | Build TailwindCSS |
| `npm run dev:css` | Watch mode for CSS |

## Building

### For Your Platform

```bash
npm run build
```

### For Specific Platforms

```bash
npm run build:win     # Windows
npm run build:mac     # macOS
npm run build:linux   # Linux
```

### Environment-Specific Builds

```bash
npm run config:dev && npm run build    # Development
npm run config:staging && npm run build # Staging
npm run config:prod && npm run build    # Production (default)
```

## Configuration

### Build Environments

The app supports three build environments:

| Environment | API URL | Use Case |
|-------------|---------|----------|
| development | `http://localhost:8000` | Local development |
| staging | `https://staging-api.ipto.ai` | Pre-production testing |
| production | `https://api.ipto.ai` | Public releases |

Configuration is managed by `scripts/prepare-build-config.js` which sets the appropriate API URLs and feature flags.

### Runtime Config

User settings are stored in `config.json` in the app's user data directory.

## Model Files

AI models are stored in Git LFS to keep the repository size manageable:

- **LLM**: `models/llm/LFM2-350M-UD-Q2_K_XL.gguf` (~5MB)
- **VLM**: `models/vlm/LFM2-VL-450M.Q2_K.gguf` (~5MB)

Models are excluded from production builds and downloaded at runtime instead.

To manually download models:
```bash
git lfs pull
```

## Troubleshooting

### Python Not Found

Native modules require Python for compilation:
```bash
# macOS/Linux
python3 --version

# Windows - ensure Python is in PATH
python --version
```

### Build Tools Missing

```bash
# macOS
xcode-select --install

# Ubuntu/Debian
sudo apt-get install build-essential

# Windows
# Install Visual Studio Build Tools
```

### Native Module Compilation Fails

```bash
# Clear cache and reinstall
rm -rf node_modules
npm cache clean --force
npm install
```

### Database Issues

Reset the database by running in development mode:
```bash
RECREATE_DB=1 npm run dev
```

## IDE Setup

### VS Code

Recommended extensions:
- ESLint
- Prettier
- Tailwind CSS IntelliSense
- Vue Language Features (Volar)

### Settings

```json
{
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "esbenp.prettier-vscode"
}
```

## Next Steps

- Read the [Configuration Guide](./CONFIGURATION.md) for environment setup
- Review the [Architecture Overview](./architecture/system-overview.md) to understand the codebase
- Check `.github/workflows/README.md` for CI/CD documentation
