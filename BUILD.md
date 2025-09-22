# Build Guide for IPTO.AI Data Management Tool

This document provides comprehensive instructions for building the IPTO.AI Data Management Tool across all major desktop platforms.

## Prerequisites

### System Requirements
- **Node.js** 18.x or later
- **npm** 8.x or later
- **Git** for cloning the repository

### Platform-specific Requirements

#### Windows
- **Windows 10** or later
- **Visual Studio Build Tools** or **Visual Studio Community** (for native dependencies)
- **NSIS** 3.x (optional, for custom installer features)

#### macOS
- **macOS 10.15** (Catalina) or later
- **Xcode Command Line Tools**
- **Apple Developer Account** (for code signing and notarization)

#### Linux
- **Ubuntu 18.04** / **Debian 10** or equivalent
- **Build essentials**: `sudo apt-get install build-essential libnss3-dev libatk-bridge2.0-dev libgtk-3-dev`
- **Snapcraft** (for Snap packages): `sudo snap install snapcraft --classic`

## Quick Start

1. **Clone and setup**:
   ```bash
   git clone <repository-url>
   cd ipto-dmt
   npm install
   ```

2. **Build for current platform**:
   ```bash
   npm run build
   ```

3. **Build for all platforms**:
   ```bash
   npm run build:all
   ```

## Build Commands

### Basic Build Commands

| Command | Description |
|---------|-------------|
| `npm run build` | Build for current platform (all architectures) |
| `npm run build:all` | Build for all platforms |
| `npm run dist` | Alias for `build:all` |

### Platform-specific Builds

| Command | Platform | Architectures |
|---------|----------|---------------|
| `npm run build:win` | Windows | x64, ia32, arm64 |
| `npm run build:mac` | macOS | x64, arm64, universal |
| `npm run build:linux` | Linux | x64, arm64, armv7l |

### Architecture-specific Builds

| Command | Description |
|---------|-------------|
| `npm run build:win-x64` | Windows 64-bit |
| `npm run build:win-x32` | Windows 32-bit |
| `npm run build:win-arm64` | Windows ARM64 |
| `npm run build:mac-x64` | macOS Intel |
| `npm run build:mac-arm64` | macOS Apple Silicon |
| `npm run build:linux-x64` | Linux 64-bit |
| `npm run build:linux-arm64` | Linux ARM64 |
| `npm run build:linux-armv7l` | Linux ARMv7 |

### Development Builds

| Command | Description |
|---------|-------------|
| `npm run pack` | Build unpacked app (faster, for testing) |
| `npm run pack:win` | Build unpacked Windows app |
| `npm run pack:mac` | Build unpacked macOS app |
| `npm run pack:linux` | Build unpacked Linux app |

### Utility Commands

| Command | Description |
|---------|-------------|
| `npm run build:clean` | Clean dist folder and rebuild |
| `npm run build:debug` | Build with debug output |
| `npm run build:quick` | Fast build (unpacked only) |
| `npm run build-script` | Run custom build script |

## Advanced Build Script

Use the custom build script for more control:

```bash
# Show help
node scripts/build.js --help

# Build specific platform and architecture
node scripts/build.js --platform win --arch x64

# Build specific target format
node scripts/build.js --platform linux --target AppImage

# Build for macOS with specific target
node scripts/build.js --platform mac --target dmg
```

### Available Targets

#### Windows
- **nsis**: Windows installer (.exe)
- **portable**: Portable executable (.exe)
- **zip**: Compressed archive (.zip)

#### macOS
- **dmg**: Disk image (.dmg)
- **pkg**: Package installer (.pkg)
- **zip**: Compressed archive (.zip)

#### Linux
- **AppImage**: Portable application (.AppImage)
- **snap**: Snap package (.snap)
- **deb**: Debian package (.deb)
- **rpm**: Red Hat package (.rpm)
- **tar.gz**: Compressed archive (.tar.gz)

## Output Files

Build artifacts are saved to the `dist/` directory with the following naming convention:

```
IPTO.AI Data Management Tool-{version}-{platform}-{architecture}.{extension}
```

### Examples:
- `IPTO.AI Data Management Tool-1.0.0-win-x64.exe`
- `IPTO.AI Data Management Tool-1.0.0-mac-universal.dmg`
- `IPTO.AI Data Management Tool-1.0.0-linux-x64.AppImage`

## Build Assets

### Icons
Place platform-specific icons in the `build/` directory:
- `icon.png` - General purpose icon (512x512 recommended)
- `icon.ico` - Windows icon
- `icon.icns` - macOS icon
- `icon-{size}.png` - Various sizes for Linux

### Platform-specific Assets
- `build/background.png` - macOS DMG background
- `build/installer.nsh` - Windows NSIS installer customizations
- `build/entitlements.mac.plist` - macOS entitlements

## Code Signing and Notarization

### Windows Code Signing
Set environment variables:
```bash
export CSC_LINK=/path/to/certificate.p12
export CSC_KEY_PASSWORD=certificate_password
```

### macOS Code Signing and Notarization
Set environment variables:
```bash
export CSC_LINK=/path/to/certificate.p12
export CSC_KEY_PASSWORD=certificate_password
export APPLE_ID=your@apple.id
export APPLE_ID_PASSWORD=app_specific_password
export APPLE_TEAM_ID=team_id
```

## CI/CD Integration

The project includes GitHub Actions workflow (`.github/workflows/build.yml`) that:
- Builds for all platforms and architectures
- Runs on push to main/develop branches
- Creates releases on version tags
- Uploads build artifacts

### Triggering Builds
- **Push to main/develop**: Builds all platforms
- **Create tag `v*`**: Builds and creates GitHub release
- **Manual trigger**: Use "Run workflow" in GitHub Actions

## Troubleshooting

### Common Issues

#### 1. Native Dependencies Compilation
```bash
# Clear npm cache and node_modules
npm cache clean --force
rm -rf node_modules package-lock.json
npm install

# Rebuild native dependencies
npm run rebuild
```

#### 2. Out of Memory During Build
```bash
# Increase Node.js memory limit
export NODE_OPTIONS="--max_old_space_size=4096"
npm run build
```

#### 3. Code Signing Issues (macOS)
```bash
# Check certificate
security find-identity -v -p codesigning

# Clean keychain
security delete-identity -c "Developer ID Application: ..."
```

#### 4. Windows Build on Linux/macOS
```bash
# Install wine for Windows builds on Unix systems
# Ubuntu/Debian:
sudo apt install wine

# macOS:
brew install wine
```

### Debug Mode

Enable debug output:
```bash
DEBUG=electron-builder npm run build
```

### Build Logs
Detailed build logs are saved to:
- `~/.cache/electron-builder/logs/` (Linux/macOS)
- `%LOCALAPPDATA%\\electron-builder\\logs\\` (Windows)

## Performance Optimization

### Faster Builds
1. Use `npm run pack` for development testing
2. Build specific architectures instead of all
3. Use local caching with `--cache` flag
4. Exclude unnecessary files in `electron-builder.json`

### Smaller Bundle Size
1. Use `"compression": "maximum"` in config
2. Enable ASAR packaging
3. Exclude development dependencies
4. Optimize assets (compress images, minimize CSS/JS)

## Support

For build issues:
1. Check this guide first
2. Review [electron-builder documentation](https://www.electron.build/)
3. Check project issues on GitHub
4. Join community discussions

---

**Note**: This build system supports cross-compilation, but some features (like code signing) require the target platform. For production releases, consider using CI/CD runners for each platform.