# IPTO-DMT Documentation

## Overview

IPTO-DMT (Data Management Tool) is a desktop application that processes local files using AI to generate quality scores and metadata. All processing happens locally on your computer.

## Documentation Index

### Getting Started

| Document | Description |
|----------|-------------|
| [SETUP.md](./SETUP.md) | Development environment setup and installation |
| [CONFIGURATION.md](./CONFIGURATION.md) | Configuration options and build environments |

### Architecture

| Document | Description |
|----------|-------------|
| [System Overview](./architecture/system-overview.md) | High-level architecture and component diagram |

### Reference

| Document | Description |
|----------|-------------|
| [TECHNICAL.md](./TECHNICAL.md) | Technical specifications and implementation details |
| [BUILD.md](../BUILD.md) | Build guide for all platforms |

### Specialized Topics

| Directory | Description |
|-----------|-------------|
| [metrics/](./metrics/) | Quality scoring and value rating methodology |
| [licensing/](./licensing/) | IPTO digital licensing system |

## Quick Links

- **I want to set up development**: [SETUP.md](./SETUP.md)
- **I want to understand the architecture**: [System Overview](./architecture/system-overview.md)
- **I want to configure builds**: [CONFIGURATION.md](./CONFIGURATION.md)
- **I want to build/release the app**: [BUILD.md](../BUILD.md)
- **I want to understand quality metrics**: [metrics/text-quality.md](./metrics/text-quality.md)

## Application Features

### Core Capabilities

1. **File Processing** - Monitors folders and processes files in the background
2. **AI Analysis** - Uses local LLM and VLM models for content analysis
3. **Quality Scoring** - Generates quality metrics for text and images
4. **Metadata Generation** - Creates SHA-3 hashes and detailed file metadata
5. **Background Processing** - Runs during idle time to avoid interrupting work

### Supported Platforms

- Windows (x64, ia32, arm64)
- macOS (x64, arm64)
- Linux (x64, arm64, armv7l)

### Build Outputs

| Platform | Formats |
|----------|---------|
| Windows | `.exe` (installer), `.zip` |
| macOS | `.dmg`, `.zip` |
| Linux | `.AppImage`, `.deb`, `.rpm`, `.tar.gz` |

## Project Structure

```
ipto-dmt/
├── src/
│   ├── main/           # Electron main process
│   │   ├── modules/    # Modular components (api, auth, llm, vlm, etc.)
│   │   └── main.js     # Application entry point
│   ├── renderer/       # Vue.js frontend
│   └── preload/        # Secure IPC bridge
├── models/             # AI model files (Git LFS)
├── build/              # Build resources (icons, installers)
├── docs/               # Documentation
└── scripts/            # Build and utility scripts
```

## Contributing

1. Set up your development environment following [SETUP.md](./SETUP.md)
2. Make your changes
3. Test with `npm run dev`
4. Submit a pull request

All contributions should maintain the privacy-first approach - no file data should ever leave the user's machine.
