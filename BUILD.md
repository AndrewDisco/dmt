# Build Guide

Instructions for building IPTO-DMT across all platforms.

## Prerequisites

### All Platforms
- **Node.js** 18.x or later
- **npm** 8.x or later
- **Python** 3.8+ (for native module compilation)
- **Git** with Git LFS enabled

### Platform-specific

**Windows**
- Windows 10 or later
- Visual Studio Build Tools (for native dependencies)

**macOS**
- macOS 10.15 (Catalina) or later
- Xcode Command Line Tools: `xcode-select --install`
- Apple Developer Account (for code signing)

**Linux**
- Ubuntu 18.04 / Debian 10 or equivalent
- Build dependencies: `sudo apt-get install build-essential libnss3-dev libatk-bridge2.0-dev libgtk-3-dev libgbm1 libxkbcommon0`

## Quick Start

```bash
# Clone and setup
git clone https://github.com/ipto-ai/ipto-dmt.git
cd ipto-dmt
git lfs pull    # Download model files for development
npm install

# Build for current platform
npm run build
```

## Build Commands

### Development vs Production

```bash
# Development (https://localhost:8000)
npm run build:dev

# Staging (dev-api.ipto.ai)
npm run build:staging

# Production (api.ipto.ai) - default
npm run build
```

### Platform-specific

| Command | Platform | Architectures |
|---------|----------|---------------|
| `npm run build:win` | Windows | x64, ia32, arm64 |
| `npm run build:mac` | macOS | x64, arm64 |
| `npm run build:linux` | Linux | x64, arm64, armv7l |
| `npm run build:all` | All | All architectures |

### Single Architecture

```bash
# Windows
npm run build:win-x64
npm run build:win-x32
npm run build:win-arm64

# macOS
npm run build:mac-x64
npm run build:mac-arm64

# Linux
npm run build:linux-x64
npm run build:linux-arm64
npm run build:linux-armv7l
```

### Development Builds (Unpacked)

For faster iteration during development:

```bash
npm run pack           # Current platform
npm run pack:win       # Windows
npm run pack:mac       # macOS
npm run pack:linux     # Linux
```

## Output Formats

| Platform | Formats |
|----------|---------|
| Windows | `.exe` (NSIS installer), `.zip` |
| macOS | `.dmg`, `.zip` |
| Linux | `.AppImage`, `.deb`, `.rpm`, `.tar.gz` |

Build artifacts are saved to `dist/` with naming: `IPTO-DMT-{version}-{platform}-{arch}.{ext}`

## Model Files

Model files (`.gguf`) are **excluded from production builds** to keep the installer small (~50MB vs ~60MB+).

- For development: `git lfs pull` downloads models locally
- In production: App downloads models on first run via BootstrapService

## Code Signing

### macOS

```bash
export CSC_LINK=/path/to/certificate.p12
export CSC_KEY_PASSWORD=certificate_password
export APPLE_ID=your@apple.id
export APPLE_ID_PASSWORD=app_specific_password
export APPLE_TEAM_ID=team_id
```

### Windows

```bash
export CSC_LINK=/path/to/certificate.p12
export CSC_KEY_PASSWORD=certificate_password
```

## CI/CD

GitHub Actions workflows handle automated builds:

**Release** (`.github/workflows/release.yml`):
- Triggered by published releases or manual dispatch
- Auto-detects environment from tag:
  - `v1.0.0` → production
  - `v1.0.0-staging.1` → staging
  - `v1.0.0-dev.1` → development
- Builds all platforms and architectures
- Uploads to GitHub releases

**CI** (`.github/workflows/ci.yml`):
- Runs on push/PR to main/develop
- Tests pack builds on all platforms

### Creating a Release

```bash
# Production release
git tag v1.0.0
git push origin v1.0.0
# Then create GitHub release from tag

# Staging release
git tag v1.0.0-staging.1
git push origin v1.0.0-staging.1
```

## Troubleshooting

### Native Dependencies

```bash
npm cache clean --force
rm -rf node_modules package-lock.json
npm install
```

### Out of Memory

```bash
export NODE_OPTIONS="--max_old_space_size=4096"
npm run build
```

### Debug Mode

```bash
DEBUG=electron-builder npm run build
# Or
npm run build:debug
```

## Configuration Files

| File | Purpose |
|------|---------|
| `electron-builder.json` | Build targets and packaging |
| `build-config.*.json` | Environment-specific settings |
| `scripts/build.js` | Custom build script |
| `scripts/prepare-build-config.js` | Generates build metadata |
