# CI/CD Workflows

This document describes the GitHub Actions workflows for IPTO-DMT, including how they integrate with the configuration system.

## Overview

IPTO-DMT uses three main CI/CD workflows:

1. **CI Workflow** - Runs on every push/PR to validate code
2. **Release Workflow** - Creates production releases with installers
3. **Build Environment Workflow** - Manual builds for specific environments

All workflows support the multi-environment configuration system (development, staging, production).

## Workflows

### 1. CI Workflow (ci.yml)

**Trigger:** Push or PR to `main` or `develop` branches

**Purpose:** Validate code changes and ensure builds work

**What it does:**
- Runs unit tests
- Verifies configuration system
- Tests pack builds on all platforms (Linux, Windows, macOS)
- Uses **development** configuration by default

**Usage:**
Automatically runs on every push/PR. No manual intervention needed.

```yaml
# Automatically triggered on push/PR
```

### 2. Release Workflow (release.yml)

**Trigger:**
- Published GitHub release (automatic)
- Manual workflow dispatch

**Purpose:** Create production-ready installers for all platforms

**What it does:**
- Builds for all platforms and architectures:
  - **Windows:** x64, ia32, arm64 (.exe, .zip)
  - **macOS:** x64, arm64 (.dmg, .zip, code-signed)
  - **Linux:** x64, arm64, armv7l (.deb, .rpm, .AppImage, .tar.gz)
- Generates checksums (SHA-256)
- Creates build metadata file
- Uploads artifacts to GitHub Release

**Configuration:**
- Uses **production** configuration by default
- Can select environment when manually triggered
- Supports code signing for macOS (requires secrets)

**Usage:**

**Option A: Create a Release (Automatic)**
```bash
# Create and publish a GitHub release
gh release create v1.0.0 --title "Release v1.0.0" --notes "Release notes here"
```

The workflow will automatically:
1. Build for all platforms
2. Upload installers to the release

**Option B: Manual Trigger**
```bash
# Using GitHub CLI
gh workflow run release.yml -f version=v1.0.0 -f environment=production

# Or via GitHub UI
# Go to Actions → Release → Run workflow
# Enter version: v1.0.0
# Select environment: production
```

**Environment Options:**
- `production` - https://api.ipto.ai (real Stripe IDs)
- `staging` - https://staging-api.ipto.ai (test Stripe IDs)
- `development` - http://localhost:8000 (test mode)

### 3. Build Environment Workflow (build-env.yml)

**Trigger:** Manual workflow dispatch only

**Purpose:** Build for specific environment and platforms on-demand

**What it does:**
- Builds for selected platforms only
- Uses specified environment configuration
- Generates build summary with checksums
- Uploads artifacts (retained for 14 days)

**Usage:**

```bash
# Build for staging on Linux only
gh workflow run build-env.yml \
  -f environment=staging \
  -f platforms=linux

# Build for development on all platforms
gh workflow run build-env.yml \
  -f environment=development \
  -f platforms=all

# Build for production on Windows and macOS
gh workflow run build-env.yml \
  -f environment=production \
  -f platforms=win,mac
```

**Via GitHub UI:**
1. Go to Actions → Build for Environment
2. Click "Run workflow"
3. Select environment (development/staging/production)
4. Enter platforms (linux, win, mac, or all)
5. Click "Run workflow"

**Platform Options:**
- `linux` - Linux only
- `win` - Windows only
- `mac` - macOS only
- `all` - All platforms
- `linux,win` - Linux and Windows
- `linux,mac` - Linux and macOS
- `win,mac` - Windows and macOS

## Configuration Integration

All workflows use the new configuration system:

### How It Works

1. **Prepare Configuration Step:**
   ```bash
   node scripts/prepare-build-config.js $BUILD_ENV
   ```
   This copies the appropriate `build-config.$BUILD_ENV.json` to `build-config.json`

2. **Build Step:**
   ```bash
   npx electron-builder --platform --arch
   ```
   electron-builder reads the configuration during build

3. **AppConfig Loading:**
   The application loads `build-config.json` at runtime and merges with other config sources

### Configuration Files Used

| Environment | Config File | API URL | Telemetry | Stripe IDs |
|-------------|-------------|---------|-----------|------------|
| production | build-config.production.json | https://api.ipto.ai | Enabled | Production |
| staging | build-config.staging.json | https://staging-api.ipto.ai | Enabled | Test |
| development | build-config.development.json | http://localhost:8000 | Disabled | Test |

## Secrets Configuration

### Required Secrets

| Secret | Purpose | Required For |
|--------|---------|--------------|
| `GITHUB_TOKEN` | Upload releases, download artifacts | All workflows |

### Optional Secrets (macOS Code Signing)

| Secret | Purpose | Required For |
|--------|---------|--------------|
| `CSC_LINK` | macOS code signing certificate (base64) | macOS builds |
| `CSC_KEY_PASSWORD` | Certificate password | macOS builds |
| `APPLE_ID` | Apple ID for notarization | macOS builds |
| `APPLE_ID_PASSWORD` | App-specific password | macOS builds |
| `APPLE_TEAM_ID` | Apple Developer Team ID | macOS builds |

**To configure secrets:**
1. Go to repository Settings → Secrets and variables → Actions
2. Click "New repository secret"
3. Add each secret with the appropriate value

**Note:** Without code signing secrets, macOS builds will still work but won't be signed/notarized.

## Build Outputs

### Release Workflow Outputs

```
release-assets/
├── dmt-1.0.0.exe              # Windows installer (x64)
├── dmt-1.0.0-ia32.exe         # Windows installer (32-bit)
├── dmt-1.0.0-arm64.exe        # Windows installer (ARM64)
├── dmt-1.0.0.dmg              # macOS installer (x64)
├── dmt-1.0.0-arm64.dmg        # macOS installer (ARM64)
├── dmt-1.0.0.deb              # Debian package (x64)
├── dmt-1.0.0-arm64.deb        # Debian package (ARM64)
├── dmt-1.0.0-armv7l.deb       # Debian package (ARMv7)
├── dmt-1.0.0.rpm              # RPM package (x64)
├── dmt-1.0.0.AppImage         # Linux AppImage (x64)
├── dmt-1.0.0.tar.gz           # Linux tarball (x64)
├── CHECKSUMS.txt              # SHA-256 checksums
└── BUILD_INFO.txt             # Build metadata
```

### Build Environment Workflow Outputs

```
artifacts/
├── development-linux-x64/
│   ├── dmt-1.0.0.deb
│   ├── dmt-1.0.0.rpm
│   ├── dmt-1.0.0.AppImage
│   └── dmt-1.0.0.tar.gz
├── development-windows-x64/
│   ├── dmt-1.0.0.exe
│   └── dmt-1.0.0.zip
├── development-macos-x64/
│   ├── dmt-1.0.0.dmg
│   └── dmt-1.0.0.zip
└── development-build-summary/
    ├── SUMMARY.md
    └── CHECKSUMS.txt
```

## Common Use Cases

### 1. Create a Production Release

```bash
# Tag the release
git tag v1.0.0
git push origin v1.0.0

# Create GitHub release
gh release create v1.0.0 \
  --title "Release v1.0.0" \
  --notes "Release notes here"

# Workflow automatically builds and uploads installers
```

### 2. Build Staging Version for Testing

```bash
# Run build-env workflow for staging
gh workflow run build-env.yml \
  -f environment=staging \
  -f platforms=linux

# Download artifacts from Actions tab
```

### 3. Test Development Build on Windows

```bash
# Run build-env workflow for development
gh workflow run build-env.yml \
  -f environment=development \
  -f platforms=win

# Download .exe from Actions artifacts
```

### 4. Create Staging Release

```bash
# Create release with staging configuration
gh workflow run release.yml \
  -f version=v1.0.0-staging.1 \
  -f environment=staging
```

### 5. Build All Platforms for Production

```bash
# Use release workflow with manual trigger
gh workflow run release.yml \
  -f version=v1.0.0 \
  -f environment=production

# Or use build-env workflow
gh workflow run build-env.yml \
  -f environment=production \
  -f platforms=all
```

## Troubleshooting

### Build Fails: "Configuration not found"

**Problem:** `build-config.$ENVIRONMENT.json` doesn't exist

**Solution:**
```bash
# Ensure configuration files exist
ls build-config.*.json

# Should see:
# build-config.production.json
# build-config.staging.json
# build-config.development.json
```

### Build Fails: "Module not found"

**Problem:** Dependencies not installed or corrupted

**Solution:**
```bash
# Clean install dependencies
rm -rf node_modules package-lock.json
npm install
```

### macOS Build Not Signed

**Problem:** Missing code signing secrets

**Solution:**
1. Build will still succeed (unsigned)
2. To sign: Add CSC_LINK, CSC_KEY_PASSWORD, APPLE_ID, APPLE_ID_PASSWORD, APPLE_TEAM_ID secrets
3. See [macOS Code Signing Guide](https://www.electron.build/code-signing)

### Wrong API URL in Build

**Problem:** Built with wrong environment configuration

**Solution:**
```bash
# Verify which config was used
cat build-config.json

# Re-run with correct environment
gh workflow run build-env.yml \
  -f environment=production \
  -f platforms=linux
```

### Release Not Auto-Building

**Problem:** Release workflow not triggered

**Solution:**
```bash
# Ensure release is published (not draft)
gh release view v1.0.0

# If draft, publish it:
gh release edit v1.0.0 --draft=false

# Or use manual trigger:
gh workflow run release.yml -f version=v1.0.0
```

## Workflow Dependencies

### Node.js Version
All workflows use Node.js 18. Update in all workflow files if changing:
```yaml
- uses: actions/setup-node@v4
  with:
    node-version: '18'
```

### System Dependencies (Linux)
Linux builds require these packages:
```bash
libnss3-dev libatk-bridge2.0-dev libgtk-3-dev libgconf-2-4
libdrm2 libxss1 libgtkextra-dev libgconf2-dev libasound2-dev
libxtst6 libxrandr2 libpangocairo-1.0-0 libgtk-3-0
rpm fakeroot dpkg
```

These are automatically installed in Linux workflows.

## Best Practices

### For Production Releases

1. **Always use production configuration** for releases
2. **Test staging build first** before production
3. **Create release notes** describing changes
4. **Verify checksums** after release
5. **Test installers** on target platforms

### For Development

1. **Use CI workflow** for regular testing
2. **Use build-env workflow** for manual testing
3. **Use development configuration** for local testing
4. **Don't commit build-config.json** (it's generated)

### For Staging

1. **Use staging configuration** for pre-release testing
2. **Test all critical paths** before promoting to production
3. **Verify API integration** with staging API
4. **Check Stripe test mode** works correctly

## Monitoring Builds

### Check Workflow Status

```bash
# List recent workflow runs
gh run list

# View specific run
gh run view <run-id>

# View logs
gh run view <run-id> --log

# Download artifacts
gh run download <run-id>
```

### Build Notifications

GitHub Actions sends notifications:
- Email on workflow failure
- GitHub notifications on workflow completion
- Status checks on PRs

Configure in: Settings → Notifications

## Advanced Configuration

### Custom Build Matrix

To build for specific architectures only, modify the matrix in workflow files:

```yaml
strategy:
  matrix:
    arch: [x64]  # Remove arm64, ia32, armv7l if not needed
```

### Skip Platforms

To skip certain platforms, modify the workflow triggers:

```yaml
jobs:
  build-windows:
    if: false  # Skip Windows builds
    runs-on: windows-latest
```

### Change Retention Period

Artifacts are retained for different periods:
- CI: 1 day
- Release: 90 days
- Build-env: 14 days

Modify in workflow files:
```yaml
- uses: actions/upload-artifact@v4
  with:
    retention-days: 30  # Change as needed
```

## Migration from Old Workflows

If migrating from old workflows without configuration system:

1. **Update workflows** - Pull latest changes with new workflows
2. **Verify config files exist** - Ensure build-config.*.json files are present
3. **Update secrets** - No changes needed for secrets
4. **Test CI** - Push to trigger CI workflow and verify it works
5. **Test manual build** - Trigger build-env workflow for one platform
6. **Create test release** - Create a pre-release to test release workflow

## Support

For issues with CI/CD:
1. Check workflow logs in Actions tab
2. Verify configuration files exist
3. Check secrets are configured
4. Review this documentation
5. Open issue at https://github.com/anthropics/ipto-dmt/issues
