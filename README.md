# IPTO.AI Data Management Tool

**Organize, analyze, and understand your files using local AI - all without sending your data to the cloud.**

IPTO-DMT is a desktop application that helps you manage your files by automatically analyzing them with AI running entirely on your computer. Your files never leave your machine.

## What It Does

- **Automatically analyzes your files** - Add folders and let the app process your documents, images, and files in the background
- **Generates quality scores** - Understand the value and quality of your content with AI-powered analysis
- **Works offline** - All AI processing happens locally using efficient language models
- **Runs in the background** - Processing happens when your computer is idle, so it never interrupts your work
- **Cross-platform** - Available for Windows, macOS, and Linux

## Quick Start

### Download

Download the latest release for your platform from the [Releases](https://github.com/ipto-ai/ipto-dmt/releases) page:

- **Windows**: `.exe` installer or portable version
- **macOS**: `.dmg` installer
- **Linux**: `.AppImage`, `.deb`, or `.rpm`

### First Run

1. Launch the application
2. The app will download the required AI models (~10MB) on first run
3. Add folders you want to analyze
4. The app processes files in the background when your computer is idle

## Features

### Privacy First
All file processing happens locally on your computer. Your files are never uploaded anywhere.

### Smart Background Processing
The app detects when your computer is idle and processes files during those times, ensuring it never impacts your work.

### File Analysis
- **Documents**: Analyzes text content for quality, readability, and value
- **Images**: Uses vision AI to understand and categorize images
- **Metadata**: Generates SHA-3 hashes and detailed file metadata

### System Tray
Runs quietly in your system tray with easy access to controls and status.

## For Developers

### Prerequisites

- Node.js 18+
- npm or yarn
- Python 3.8+ (for native modules)

### Development Setup

```bash
# Clone the repository
git clone https://github.com/ipto-ai/ipto-dmt.git
cd ipto-dmt

# Install dependencies
npm install

# Run in development mode
npm run dev
```

### Building

```bash
# Build for your current platform
npm run build

# Build for specific platforms
npm run build:win     # Windows (x64, ia32, arm64)
npm run build:mac     # macOS (x64, arm64)
npm run build:linux   # Linux (x64, arm64, armv7l)

# Environment-specific builds
npm run build:dev       # Development (localhost API)
npm run build:staging   # Staging API
npm run build            # Production API (default)
```

See [docs/setup.md](./docs/setup.md) for detailed development setup instructions.

## Documentation

- [Setup Guide](./docs/setup.md) - Development environment setup
- [Configuration](./docs/configuration.md) - Configuration options and environments
- [Architecture](./docs/architecture.md) - Technical architecture overview
- [Reference Docs](./docs/reference/) - Internal technical specifications

## License

MIT License - see [LICENSE](./LICENSE) for details.
