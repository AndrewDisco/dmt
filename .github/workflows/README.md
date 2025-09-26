# GitHub Workflows

This directory contains the CI/CD workflows for IPTO-DMT.

## Workflows Overview

### 🚀 Release Workflow (`release.yml`)

**Purpose**: Creates production releases with installers for all platforms

**Triggers**:
- Published GitHub releases (recommended)
- Manual workflow dispatch with version input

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
- **Test**: Runs all component tests
- **Build Test**: Validates build process on Linux, Windows, macOS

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
3. Click "Run workflow"
4. Workflow creates the release and builds all platforms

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
└── Additional .zip/.tgz archives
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