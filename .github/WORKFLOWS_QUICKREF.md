# GitHub Actions Workflows Quick Reference

## Available Workflows

### 1. CI (Automatic)
**File:** `.github/workflows/ci.yml`
**Trigger:** Push/PR to main or develop
**Environment:** Development
**Purpose:** Validate code changes

```bash
# Runs automatically - no manual action needed
```

### 2. Release (Automatic/Manual)
**File:** `.github/workflows/release.yml`
**Trigger:** Published release OR manual
**Environment:** Production (or selectable)
**Purpose:** Create production installers

```bash
# Automatic: Create and publish a release
gh release create v1.0.0 --title "Release v1.0.0"

# Manual: Specify version and environment
gh workflow run release.yml \
  -f version=v1.0.0 \
  -f environment=production
```

### 3. Build Environment (Manual)
**File:** `.github/workflows/build-env.yml`
**Trigger:** Manual only
**Environment:** Selectable (dev/staging/prod)
**Purpose:** On-demand builds for testing

```bash
# Build staging on Linux
gh workflow run build-env.yml \
  -f environment=staging \
  -f platforms=linux

# Build development on all platforms
gh workflow run build-env.yml \
  -f environment=development \
  -f platforms=all
```

## Common Commands

### List Workflows
```bash
gh workflow list
```

### View Workflow Runs
```bash
gh run list
gh run view <run-id>
gh run view <run-id> --log
```

### Download Artifacts
```bash
gh run download <run-id>
```

### Trigger Workflows
```bash
# Release workflow
gh workflow run release.yml -f version=v1.0.0 -f environment=production

# Build environment workflow
gh workflow run build-env.yml -f environment=staging -f platforms=linux
```

## Environment Configurations

| Environment | API URL | Telemetry | Stripe IDs | Use Case |
|-------------|---------|-----------|------------|----------|
| production | https://api.ipto.ai | Enabled | Production | Public releases |
| staging | https://staging-api.ipto.ai | Enabled | Test | Pre-release testing |
| development | http://localhost:8000 | Disabled | Test | Local development |

## Build Outputs

### Release Workflow
- Uploads to GitHub Release
- All platforms and architectures
- Includes checksums and build info
- Retention: 90 days

### Build Environment Workflow
- Artifacts available in Actions tab
- Selected platforms only
- Includes build summary
- Retention: 14 days

## Quick Examples

**Test a feature in staging:**
```bash
gh workflow run build-env.yml -f environment=staging -f platforms=linux
```

**Create production release:**
```bash
gh release create v1.0.0 --title "Release v1.0.0" --notes "Release notes"
```

**Build for specific platform:**
```bash
gh workflow run build-env.yml -f environment=development -f platforms=win
```

**Check build status:**
```bash
gh run list --workflow=release.yml
```

**Download build artifacts:**
```bash
gh run download <run-id>
```

## Platform Options

For build-env.yml `platforms` input:
- `linux` - Linux only
- `win` - Windows only
- `mac` - macOS only
- `all` - All platforms
- `linux,win` - Multiple platforms

## Troubleshooting

**Build fails?**
```bash
# View logs
gh run view <run-id> --log

# Check configuration
cat build-config.json
```

**Wrong configuration?**
```bash
# Verify which config was used
gh run view <run-id> --log | grep "Building for environment"
```

**Need to rebuild?**
```bash
# Re-run failed workflow
gh run rerun <run-id>

# Or trigger new build
gh workflow run build-env.yml -f environment=staging -f platforms=linux
```

## More Information

See [CI_CD.md](../docs/CI_CD.md) for comprehensive documentation.
