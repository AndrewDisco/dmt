# GitHub Workflows

This directory contains the CI/CD workflows for IPTO-DMT.

## Workflows Overview

### Release Workflow (`release.yml`)

**Purpose**: Creates releases with installers for all platforms

**Triggers**:
- Published GitHub releases
- Manual workflow dispatch with version input

**Environment Auto-Detection**:
The environment is automatically detected from the tag pattern:
- `v1.0.0` (no suffix) → **production** (`https://api.ipto.ai`)
- `v1.0.0-staging.1` → **staging** (`https://staging-api.ipto.ai`)
- `v1.0.0-dev.1` → **development** (`http://localhost:8000`)

**Platforms & Formats**:

| Platform | Architectures | Formats |
|----------|---------------|---------|
| Windows | x64, ia32, arm64 | `.exe` (NSIS installer), `.zip` |
| macOS | x64, arm64, universal | `.dmg`, `.zip` |
| Linux | x64, arm64, armv7l | `.deb`, `.rpm`, `.AppImage`, `.tar.gz` |

**Features**:
- Cross-platform matrix builds
- Automatic environment detection from tag
- Code signing for macOS (when configured)
- Automatic checksums generation
- Model files excluded from builds (downloaded at runtime)
- Build verification to ensure no models in output

### CI Workflow (`ci.yml`)

**Purpose**: Continuous integration testing and validation

**Triggers**:
- Push to `main` or `develop` branches
- Pull requests to `main` or `develop`

**Jobs**:
- **Test**: Verifies configuration system, builds CSS
- **Build Test**: Validates build process on Linux, Windows, macOS
- **Model Verification**: Ensures model files are excluded from builds

## Usage

### Creating a Release

#### Production Release
```bash
git tag v1.0.0
git push origin v1.0.0
# Then create a GitHub release from the tag
```

#### Staging Release
```bash
git tag v1.0.0-staging.1
git push origin v1.0.0-staging.1
```

#### Development Release
```bash
git tag v1.0.0-dev.1
git push origin v1.0.0-dev.1
```

#### Manual Trigger
```bash
gh workflow run release.yml -f version=v1.0.0
```

### Generated Assets

After a successful release build:

```
Windows:
├── IPTO-DMT-{version}-win-x64.exe
├── IPTO-DMT-{version}-win-ia32.exe
├── IPTO-DMT-{version}-win-arm64.exe
└── IPTO-DMT-{version}-win-{arch}.zip

macOS:
├── IPTO-DMT-{version}-mac-x64.dmg
├── IPTO-DMT-{version}-mac-arm64.dmg
├── IPTO-DMT-{version}-mac-universal.dmg
└── IPTO-DMT-{version}-mac-{arch}.zip

Linux:
├── IPTO-DMT-{version}-linux-{arch}.AppImage
├── IPTO-DMT-{version}-linux-{arch}.deb
├── IPTO-DMT-{version}-linux-{arch}.rpm
└── IPTO-DMT-{version}-linux-{arch}.tar.gz

Metadata:
├── CHECKSUMS.txt (SHA256 hashes)
└── BUILD_INFO.txt (environment, date, commit)
```

## Configuration

### Required Secrets (for macOS code signing)

| Secret | Description |
|--------|-------------|
| `CSC_LINK` | Base64-encoded P12 certificate |
| `CSC_KEY_PASSWORD` | Certificate password |
| `APPLE_ID` | Apple Developer account email |
| `APPLE_ID_PASSWORD` | App-specific password |
| `APPLE_TEAM_ID` | Apple Developer Team ID |

### Environment Variables

- `FORCE_COLOR=1` - Enable colored output
- `ELECTRON_CACHE=~/.cache/electron` - Electron binary cache
- `ELECTRON_BUILDER_CACHE=~/.cache/electron-builder` - Builder cache

## Model Files

Model files (`.gguf`) are **excluded from all builds**. They are:
- Stored in Git LFS for development
- Downloaded at runtime via BootstrapService
- Verified with SHA256 checksums

This keeps build sizes small (~50MB instead of ~60MB+).

## Quick Reference

```bash
# List workflows
gh workflow list

# Trigger release
gh workflow run release.yml -f version=v1.0.0

# View recent runs
gh run list

# Download artifacts
gh run download <run-id>
```
