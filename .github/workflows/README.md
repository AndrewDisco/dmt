# GitHub Workflows

This directory contains the CI/CD workflows for IPTO-DMT with support for multi-environment builds.

## Workflows Overview

### 🚀 Release Workflow (`release.yml`)

**Purpose**: Creates production releases with installers for all platforms

**Triggers**:
- Published GitHub releases (recommended)
- Manual workflow dispatch with version and environment inputs

**Environment Support**:
- Production (default) - `https://api.ipto.ai`
- Staging - `https://staging-api.ipto.ai`
- Development - `http://localhost:8000`

**Platforms & Formats**:

| Platform | Architectures | Formats |
|----------|---------------|---------|
| Windows | x64, ia32, arm64 | `.exe` (NSIS installer), `.zip` |
| macOS | x64, arm64 | `.dmg`, `.zip` |
| Linux | x64, arm64, armv7l | `.deb`, `.rpm`, `.AppImage`, `.tar.gz` |

**Features**:
- ✅ Cross-platform matrix builds
- ✅ Code signing for macOS (when configured)
- ✅ Automatic checksums generation
- ✅ Release asset upload
- ✅ Artifact organization

### 🧪 CI Workflow (`ci.yml`)

**Purpose**: Continuous integration testing and validation

**Triggers**:
- Push to `main` or `develop` branches
- Pull requests to `main` or `develop`

**Jobs**:
- **Test**: Runs all component tests, verifies configuration system
- **Build Test**: Validates build process on Linux, Windows, macOS

**Environment**: Uses development configuration by default

### 🔧 Build Environment Workflow (`build-env.yml`)

**Purpose**: On-demand builds for specific environments and platforms

**Triggers**:
- Manual workflow dispatch only

**Features**:
- ✅ Choose environment (production, staging, development)
- ✅ Choose platforms (linux, win, mac, or all)
- ✅ Build summary with checksums
- ✅ 14-day artifact retention

**Use Cases**:
- Testing staging builds before production release
- Building development versions for QA
- Creating platform-specific builds quickly

## Configuration System

All workflows support multi-environment builds through the configuration system:

| Environment | API URL | Telemetry | Stripe IDs | Use Case |
|-------------|---------|-----------|------------|----------|
| production | https://api.ipto.ai | Enabled | Production | Public releases |
| staging | https://staging-api.ipto.ai | Enabled | Test | Pre-release testing |
| development | http://localhost:8000 | Disabled | Test | Local development |

Configuration is prepared before building:
```bash
node scripts/prepare-build-config.js <environment>
```

This copies the appropriate `build-config.<environment>.json` to `build-config.json`.

See [../../docs/CONFIGURATION.md](../../docs/CONFIGURATION.md) for details.

## Usage

### Creating a Release

#### Method 1: GitHub Release (Recommended)
1. Go to GitHub → Releases → "Create a new release"
2. Create a new tag (e.g., `v1.0.0`)
3. Add release title and description
4. Publish the release
5. Workflow automatically triggers and builds all platforms

#### Method 2: Manual Trigger
1. Go to Actions → Release → "Run workflow"
2. Enter version (e.g., `v1.0.0`)
3. Select environment (production/staging/development)
4. Click "Run workflow"
5. Workflow creates the release and builds all platforms

#### Method 3: Command Line
```bash
# Production release (default)
gh release create v1.0.0 --title "Release v1.0.0" --notes "Release notes"

# Staging release
gh workflow run release.yml -f version=v1.0.0-staging.1 -f environment=staging

# Development release
gh workflow run release.yml -f version=v1.0.0-dev -f environment=development
```

### Building for Specific Environments

Use the Build Environment workflow for on-demand builds:

#### Build Staging on Linux
```bash
gh workflow run build-env.yml -f environment=staging -f platforms=linux
```

#### Build Development on All Platforms
```bash
gh workflow run build-env.yml -f environment=development -f platforms=all
```

#### Build Production on Windows Only
```bash
gh workflow run build-env.yml -f environment=production -f platforms=win
```

#### Via GitHub UI
1. Go to Actions → Build for Environment → "Run workflow"
2. Select environment (development/staging/production)
3. Enter platforms (linux, win, mac, or all)
4. Click "Run workflow"
5. Download artifacts from Actions tab

### Generated Assets

After a successful release build, you'll get:

```
Windows:
├── IPTO.AI-Data-Management-Tool-1.0.0-win-x64.exe
├── IPTO.AI-Data-Management-Tool-1.0.0-win-ia32.exe
├── IPTO.AI-Data-Management-Tool-1.0.0-win-arm64.exe
└── *.zip archives

macOS:
├── IPTO.AI-Data-Management-Tool-1.0.0-mac-x64.dmg
├── IPTO.AI-Data-Management-Tool-1.0.0-mac-arm64.dmg
└── *.zip archives

Linux:
├── ipto-ai-data-management-tool_1.0.0_amd64.deb
├── ipto-ai-data-management-tool-1.0.0.x86_64.rpm
├── IPTO.AI-Data-Management-Tool-1.0.0-linux-x64.AppImage
├── IPTO.AI-Data-Management-Tool-1.0.0-linux-x64.tar.gz
└── (ARM variants for arm64, armv7l)

Other:
├── CHECKSUMS.txt (SHA256 hashes)
├── BUILD_INFO.txt (Build metadata: environment, date, commit)
└── Additional .zip/.tgz archives
```

**Build Metadata** (`BUILD_INFO.txt`):
```
Build Environment: production
Build Date: 2025-10-01 12:34:56 UTC
Git Commit: abc123def456...
Git Ref: refs/tags/v1.0.0
```

## Configuration

### Required Secrets

For macOS code signing and notarization:

| Secret | Description |
|--------|-------------|
| `CSC_LINK` | Base64-encoded P12 certificate |
| `CSC_KEY_PASSWORD` | Certificate password |
| `APPLE_ID` | Apple Developer account email |
| `APPLE_ID_PASSWORD` | App-specific password |
| `APPLE_TEAM_ID` | Apple Developer Team ID |

### Environment Variables

The workflows use these environment variables:
- `FORCE_COLOR=1` - Enable colored output
- `ELECTRON_CACHE=~/.cache/electron` - Electron binary cache
- `ELECTRON_BUILDER_CACHE=~/.cache/electron-builder` - Builder cache

## Troubleshooting

### Common Issues

1. **Build Failures**
   - Check Node.js version (should be 18)
   - Verify all dependencies are installable
   - Review system dependencies for Linux builds

2. **Code Signing Issues (macOS)**
   - Verify all signing secrets are properly configured
   - Check certificate validity
   - Ensure Apple Developer account is in good standing

3. **Linux Package Issues**
   - Verify system dependencies are installed
   - Check if package formats are supported on the runner
   - Review electron-builder configuration

4. **Release Upload Failures**
   - Check GitHub token permissions
   - Verify release exists (for release trigger)
   - Ensure artifact paths are correct

### Debug Mode

To enable verbose logging, add this to workflow steps:
```yaml
env:
  DEBUG: electron-builder
```

## Development

### Adding New Platforms

1. Add platform to the matrix in `release.yml`
2. Update the artifact organization step
3. Add platform-specific dependencies if needed
4. Update documentation

### Modifying Build Process

1. Update the relevant npm scripts in `package.json`
2. Modify workflow steps as needed
3. Test with CI workflow first
4. Update documentation

## Matrix Strategy

The workflows use GitHub Actions matrix strategy for efficiency:

- **Windows**: Single runner, multiple architectures
- **macOS**: Single runner, multiple architectures (with code signing)
- **Linux**: Single runner, multiple architectures with all package formats

This approach optimizes runner usage while maintaining comprehensive coverage.

## Documentation

For more detailed information:

- **[CI/CD Guide](../../docs/CI_CD.md)** - Comprehensive workflow documentation
- **[Quick Reference](../WORKFLOWS_QUICKREF.md)** - Quick command reference
- **[Configuration Guide](../../docs/CONFIGURATION.md)** - Configuration system details
- **[API Integration Status](../../docs/API_INTEGRATION_STATUS.md)** - Implementation status

## Quick Reference

```bash
# List workflows
gh workflow list

# Trigger release build
gh workflow run release.yml -f version=v1.0.0 -f environment=production

# Trigger environment build
gh workflow run build-env.yml -f environment=staging -f platforms=linux

# View recent runs
gh run list

# Download artifacts
gh run download <run-id>
```