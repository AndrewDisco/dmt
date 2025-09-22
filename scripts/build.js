#!/usr/bin/env node

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

// Build configuration
const PLATFORMS = {
  win: ['x64', 'ia32', 'arm64'],
  mac: ['x64', 'arm64', 'universal'],
  linux: ['x64', 'arm64', 'armv7l']
};

const TARGETS = {
  win: ['nsis', 'portable', 'zip'],
  mac: ['dmg', 'zip', 'pkg'],
  linux: ['AppImage', 'snap', 'deb', 'rpm', 'tar.gz']
};

function log(message, level = 'info') {
  const timestamp = new Date().toISOString();
  const prefix = {
    info: '📘',
    success: '✅',
    warning: '⚠️',
    error: '❌'
  }[level];
  console.log(`${prefix} [${timestamp}] ${message}`);
}

function checkDependencies() {
  log('Checking build dependencies...');

  try {
    execSync('npm list electron-builder', { stdio: 'ignore' });
    log('electron-builder found', 'success');
  } catch (error) {
    log('electron-builder not found. Installing...', 'warning');
    execSync('npm install --save-dev electron-builder', { stdio: 'inherit' });
  }

  // Check platform-specific dependencies
  const platform = os.platform();
  if (platform === 'darwin') {
    log('macOS detected - DMG and PKG builds available', 'info');
  } else if (platform === 'win32') {
    log('Windows detected - NSIS and portable builds available', 'info');
  } else if (platform === 'linux') {
    log('Linux detected - AppImage, Snap, DEB, RPM builds available', 'info');
  }
}

function createBuildAssets() {
  log('Creating build assets...');

  const buildDir = path.join(__dirname, '../build');
  if (!fs.existsSync(buildDir)) {
    fs.mkdirSync(buildDir, { recursive: true });
  }

  // Create placeholder icons if they don't exist
  const iconFiles = [
    'icon.png',
    'icon.ico',
    'icon.icns',
    'icon-16x16.png',
    'icon-32x32.png',
    'icon-48x48.png',
    'icon-64x64.png',
    'icon-128x128.png',
    'icon-256x256.png',
    'icon-512x512.png'
  ];

  iconFiles.forEach(iconFile => {
    const iconPath = path.join(buildDir, iconFile);
    if (!fs.existsSync(iconPath)) {
      log(`Creating placeholder ${iconFile}`, 'warning');
      // Create a simple text file as placeholder
      fs.writeFileSync(iconPath, `Placeholder for ${iconFile} - Replace with actual icon`);
    }
  });

  // Create background image placeholder for DMG
  const backgroundPath = path.join(buildDir, 'background.png');
  if (!fs.existsSync(backgroundPath)) {
    log('Creating placeholder background.png for DMG', 'warning');
    fs.writeFileSync(backgroundPath, 'Placeholder for DMG background - Replace with actual image');
  }
}

function runPreBuild() {
  log('Running pre-build tasks...');

  try {
    log('Building CSS...');
    execSync('npm run build:css', { stdio: 'inherit' });
    log('CSS build completed', 'success');
  } catch (error) {
    log('CSS build failed', 'error');
    throw error;
  }
}

function buildPlatform(platform, arch = null, target = null) {
  log(`Building for ${platform}${arch ? ` (${arch})` : ''}${target ? ` as ${target}` : ''}...`);

  let command = 'npx electron-builder';

  if (platform) {
    command += ` --${platform}`;
  }

  if (arch) {
    command += ` --${arch}`;
  }

  if (target) {
    // For specific targets, we need to modify the config temporarily
    // or use environment variables to override targets
    process.env.ELECTRON_BUILDER_TARGET = target;
  }

  try {
    execSync(command, { stdio: 'inherit', env: { ...process.env } });
    log(`Build completed for ${platform}${arch ? ` (${arch})` : ''}`, 'success');
  } catch (error) {
    log(`Build failed for ${platform}${arch ? ` (${arch})` : ''}`, 'error');
    throw error;
  } finally {
    delete process.env.ELECTRON_BUILDER_TARGET;
  }
}

function showUsage() {
  console.log(`
IPTO.AI Data Management Tool - Build Script

Usage: node scripts/build.js [options]

Options:
  --platform <win|mac|linux|all>   Target platform(s) to build
  --arch <x64|ia32|arm64|armv7l>    Target architecture
  --target <target>                 Specific build target
  --help                           Show this help message

Platform-specific targets:
  Windows: nsis, portable, zip
  macOS:   dmg, zip, pkg
  Linux:   AppImage, snap, deb, rpm, tar.gz

Examples:
  node scripts/build.js --platform win --arch x64
  node scripts/build.js --platform mac --target dmg
  node scripts/build.js --platform linux --arch arm64 --target AppImage
  node scripts/build.js --platform all

Available npm scripts:
  npm run build:win        # Build for Windows (all architectures)
  npm run build:mac        # Build for macOS (all architectures)
  npm run build:linux      # Build for Linux (all architectures)
  npm run build:all        # Build for all platforms
  npm run build:win-x64    # Build for Windows x64 only
  npm run build:mac-arm64  # Build for macOS ARM64 only
  npm run dist             # Same as build:all
  npm run pack             # Build unpacked directories only
`);
}

function parseArgs() {
  const args = process.argv.slice(2);
  const options = {};

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];

    if (arg === '--help' || arg === '-h') {
      showUsage();
      process.exit(0);
    } else if (arg === '--platform' || arg === '-p') {
      options.platform = args[++i];
    } else if (arg === '--arch' || arg === '-a') {
      options.arch = args[++i];
    } else if (arg === '--target' || arg === '-t') {
      options.target = args[++i];
    }
  }

  return options;
}

function validateOptions(options) {
  if (options.platform && !['win', 'mac', 'linux', 'all'].includes(options.platform)) {
    log(`Invalid platform: ${options.platform}`, 'error');
    return false;
  }

  if (options.arch && !['x64', 'ia32', 'arm64', 'armv7l', 'universal'].includes(options.arch)) {
    log(`Invalid architecture: ${options.arch}`, 'error');
    return false;
  }

  return true;
}

async function main() {
  try {
    const options = parseArgs();

    if (!validateOptions(options)) {
      showUsage();
      process.exit(1);
    }

    log('Starting build process...', 'info');

    checkDependencies();
    createBuildAssets();
    runPreBuild();

    if (!options.platform || options.platform === 'all') {
      log('Building for all platforms...', 'info');
      buildPlatform('win');
      buildPlatform('mac');
      buildPlatform('linux');
    } else {
      buildPlatform(options.platform, options.arch, options.target);
    }

    log('Build process completed successfully!', 'success');
    log('Build outputs can be found in the dist/ directory', 'info');

  } catch (error) {
    log(`Build process failed: ${error.message}`, 'error');
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = {
  buildPlatform,
  checkDependencies,
  createBuildAssets,
  runPreBuild
};