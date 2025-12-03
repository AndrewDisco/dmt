#!/usr/bin/env node

/**
 * Cross-Platform Build Script for IPTO-DMT
 *
 * This script can run on Linux to build for:
 * - Linux (x64, arm64, armv7l)
 * - Windows (x64, ia32, arm64) - via Wine/cross-compilation
 * - macOS (x64, arm64) - unsigned builds only from Linux
 *
 * For signed macOS builds, use a macOS runner.
 */

const { execSync, spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

// Build configuration
const BUILD_CONFIG = {
  linux: {
    architectures: ['x64', 'arm64', 'armv7l'],
    targets: ['AppImage', 'deb', 'rpm', 'tar.gz'],
    canBuildFromLinux: true
  },
  win: {
    architectures: ['x64', 'ia32', 'arm64'],
    targets: ['nsis', 'portable', 'zip'],
    canBuildFromLinux: true,  // Via Wine
    requiresWine: true
  },
  mac: {
    architectures: ['x64', 'arm64'],
    targets: ['dmg', 'zip'],
    canBuildFromLinux: true,  // Unsigned only
    requiresNativeForSigning: true
  }
};

// Colors for terminal output
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m'
};

function log(message, level = 'info') {
  const timestamp = new Date().toISOString().split('T')[1].split('.')[0];
  const levelColors = {
    info: colors.blue,
    success: colors.green,
    warning: colors.yellow,
    error: colors.red,
    step: colors.cyan
  };
  const prefix = {
    info: 'INFO',
    success: 'OK',
    warning: 'WARN',
    error: 'ERROR',
    step: 'STEP'
  };
  console.log(`${levelColors[level]}[${timestamp}] [${prefix[level]}]${colors.reset} ${message}`);
}

function execCommand(command, options = {}) {
  const { silent = false, ignoreError = false } = options;
  try {
    const result = execSync(command, {
      stdio: silent ? 'pipe' : 'inherit',
      encoding: 'utf8',
      ...options
    });
    return result;
  } catch (error) {
    if (ignoreError) {
      return null;
    }
    throw error;
  }
}

function checkDependency(name, command, installHint) {
  try {
    execCommand(`which ${command}`, { silent: true });
    return true;
  } catch {
    log(`${name} not found. ${installHint}`, 'warning');
    return false;
  }
}

function checkBuildEnvironment() {
  log('Checking build environment...', 'step');

  const hostPlatform = os.platform();
  const hostArch = os.arch();

  log(`Host: ${hostPlatform} (${hostArch})`);

  const checks = {
    node: checkDependency('Node.js', 'node', 'Install from https://nodejs.org'),
    npm: checkDependency('npm', 'npm', 'Install from https://nodejs.org'),
    wine: hostPlatform === 'linux' ? checkDependency('Wine', 'wine', 'sudo apt install wine64') : true
  };

  // Check for electron-builder
  try {
    execCommand('npx electron-builder --version', { silent: true });
    checks.electronBuilder = true;
  } catch {
    log('electron-builder not found. Will be installed with npm install.', 'warning');
    checks.electronBuilder = false;
  }

  return checks;
}

function installDependencies() {
  log('Installing dependencies...', 'step');

  // Check if node_modules exists
  if (!fs.existsSync(path.join(process.cwd(), 'node_modules'))) {
    log('Running npm install...');
    execCommand('npm install');
  } else {
    log('Dependencies already installed', 'success');
  }
}

function prepareBuildConfig(environment = 'production') {
  log(`Preparing ${environment} build configuration...`, 'step');

  const configScript = path.join(process.cwd(), 'scripts', 'prepare-build-config.js');
  if (fs.existsSync(configScript)) {
    execCommand(`node ${configScript} ${environment}`);
    log(`${environment} configuration prepared`, 'success');
  } else {
    log('No prepare-build-config.js found, skipping', 'warning');
  }
}

function buildCSS() {
  log('Building CSS...', 'step');
  execCommand('npm run build:css');
  log('CSS built successfully', 'success');
}

function getTargetsForPlatform(platform, targets) {
  const config = BUILD_CONFIG[platform];
  if (!config) {
    throw new Error(`Unknown platform: ${platform}`);
  }

  if (targets && targets.length > 0) {
    return targets;
  }

  return config.targets;
}

function buildPlatform(platform, arch, targets, options = {}) {
  const { publish = false } = options;

  const targetStr = targets ? targets.join(',') : 'default';
  log(`Building ${platform} (${arch}) - targets: ${targetStr}`, 'step');

  // Base command
  let command = 'npx electron-builder';

  // Platform flag
  command += ` --${platform}`;

  // Architecture
  command += ` --${arch}`;

  // Specific targets if provided
  if (targets && targets.length > 0) {
    // For electron-builder, we pass targets via config override
    command += ` -c.${platform}.target=${JSON.stringify(targets.map(t => ({ target: t, arch: [arch] })))}`;
  }

  // Publish flag
  if (publish) {
    command += ' --publish always';
  }

  // Environment variables for cross-compilation
  const env = { ...process.env };

  // Enable cross-compilation warnings suppression
  env.ELECTRON_BUILDER_ALLOW_UNRESOLVED_DEPENDENCIES = 'true';

  // For Windows builds on Linux
  if (platform === 'win' && os.platform() === 'linux') {
    env.USE_SYSTEM_7ZA = 'true';
    log('Cross-compiling Windows from Linux', 'info');
  }

  // For macOS builds on Linux (unsigned)
  if (platform === 'mac' && os.platform() === 'linux') {
    log('Building unsigned macOS package from Linux', 'warning');
    env.CSC_IDENTITY_AUTO_DISCOVERY = 'false';
  }

  try {
    execSync(command, { stdio: 'inherit', env });
    log(`${platform} (${arch}) build completed`, 'success');
    return true;
  } catch (error) {
    log(`${platform} (${arch}) build failed: ${error.message}`, 'error');
    return false;
  }
}

function buildAllForPlatform(platform, architectures, targets, options = {}) {
  const config = BUILD_CONFIG[platform];
  if (!config) {
    log(`Unknown platform: ${platform}`, 'error');
    return false;
  }

  const archList = architectures || config.architectures;
  const targetList = targets || config.targets;

  log(`Building ${platform} for architectures: ${archList.join(', ')}`, 'step');

  let allSucceeded = true;

  for (const arch of archList) {
    const success = buildPlatform(platform, arch, targetList, options);
    if (!success) {
      allSucceeded = false;
    }
  }

  return allSucceeded;
}

function buildAll(options = {}) {
  log('Building for all platforms...', 'step');

  const results = {
    linux: false,
    win: false,
    mac: false
  };

  // Build in order: Linux (native), Windows (cross), macOS (cross/unsigned)
  results.linux = buildAllForPlatform('linux', null, null, options);
  results.win = buildAllForPlatform('win', null, null, options);
  results.mac = buildAllForPlatform('mac', null, null, options);

  return results;
}

function listArtifacts() {
  log('Generated artifacts:', 'step');

  const distDir = path.join(process.cwd(), 'dist');
  if (!fs.existsSync(distDir)) {
    log('No dist directory found', 'warning');
    return;
  }

  const files = fs.readdirSync(distDir)
    .filter(f => !fs.statSync(path.join(distDir, f)).isDirectory())
    .filter(f => !f.startsWith('.') && !f.endsWith('.blockmap') && f !== 'builder-effective-config.yaml');

  if (files.length === 0) {
    log('No artifacts found', 'warning');
    return;
  }

  const categories = {
    'Windows': [],
    'macOS': [],
    'Linux': [],
    'Other': []
  };

  files.forEach(file => {
    const ext = path.extname(file).toLowerCase();
    const stats = fs.statSync(path.join(distDir, file));
    const sizeMB = (stats.size / (1024 * 1024)).toFixed(2);
    const entry = `${file} (${sizeMB} MB)`;

    if (['.exe', '.msi'].includes(ext) || file.includes('-win')) {
      categories['Windows'].push(entry);
    } else if (['.dmg', '.pkg'].includes(ext) || file.includes('-mac')) {
      categories['macOS'].push(entry);
    } else if (['.deb', '.rpm', '.appimage', '.snap'].includes(ext) || file.includes('-linux')) {
      categories['Linux'].push(entry);
    } else {
      categories['Other'].push(entry);
    }
  });

  Object.entries(categories).forEach(([category, items]) => {
    if (items.length > 0) {
      console.log(`\n${colors.cyan}${category}:${colors.reset}`);
      items.forEach(item => console.log(`  - ${item}`));
    }
  });
}

function showHelp() {
  console.log(`
${colors.cyan}IPTO-DMT Cross-Platform Build Script${colors.reset}

Usage: node scripts/build-cross.js [options]

${colors.yellow}Options:${colors.reset}
  --platform <platform>    Target platform (linux, win, mac, all)
  --arch <arch>            Target architecture (x64, arm64, ia32, armv7l)
  --target <target>        Build target (AppImage, deb, nsis, dmg, etc.)
  --env <environment>      Build environment (production, staging, development)
  --publish                Publish to GitHub releases
  --skip-deps              Skip dependency installation
  --skip-css               Skip CSS build
  --list                   List generated artifacts
  --help                   Show this help message

${colors.yellow}Platform-specific targets:${colors.reset}
  Linux:   AppImage, deb, rpm, tar.gz
  Windows: nsis, portable, zip
  macOS:   dmg, zip

${colors.yellow}Examples:${colors.reset}
  # Build all platforms
  node scripts/build-cross.js --platform all

  # Build Linux x64 AppImage
  node scripts/build-cross.js --platform linux --arch x64 --target AppImage

  # Build Windows for all architectures
  node scripts/build-cross.js --platform win

  # Build production release for all platforms
  node scripts/build-cross.js --platform all --env production

${colors.yellow}Cross-compilation notes:${colors.reset}
  - Windows builds require Wine on Linux
  - macOS builds from Linux will be unsigned
  - For signed macOS builds, use a macOS runner
`);
}

function parseArgs() {
  const args = process.argv.slice(2);
  const options = {
    platform: null,
    arch: null,
    target: null,
    env: 'production',
    publish: false,
    skipDeps: false,
    skipCss: false,
    list: false,
    help: false
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];

    switch (arg) {
      case '--platform':
      case '-p':
        options.platform = args[++i];
        break;
      case '--arch':
      case '-a':
        options.arch = args[++i];
        break;
      case '--target':
      case '-t':
        options.target = args[++i];
        break;
      case '--env':
      case '-e':
        options.env = args[++i];
        break;
      case '--publish':
        options.publish = true;
        break;
      case '--skip-deps':
        options.skipDeps = true;
        break;
      case '--skip-css':
        options.skipCss = true;
        break;
      case '--list':
        options.list = true;
        break;
      case '--help':
      case '-h':
        options.help = true;
        break;
    }
  }

  return options;
}

async function main() {
  const options = parseArgs();

  if (options.help) {
    showHelp();
    process.exit(0);
  }

  if (options.list) {
    listArtifacts();
    process.exit(0);
  }

  console.log(`
${colors.cyan}╔════════════════════════════════════════╗
║  IPTO-DMT Cross-Platform Build Script  ║
╚════════════════════════════════════════╝${colors.reset}
`);

  try {
    // Check environment
    const checks = checkBuildEnvironment();

    // Install dependencies
    if (!options.skipDeps) {
      installDependencies();
    }

    // Prepare build config
    prepareBuildConfig(options.env);

    // Build CSS
    if (!options.skipCss) {
      buildCSS();
    }

    // Build
    let success = false;
    const buildOpts = { publish: options.publish };

    if (options.platform === 'all') {
      const results = buildAll(buildOpts);
      success = Object.values(results).some(r => r);

      console.log(`\n${colors.cyan}Build Summary:${colors.reset}`);
      Object.entries(results).forEach(([platform, result]) => {
        const status = result ? `${colors.green}SUCCESS${colors.reset}` : `${colors.red}FAILED${colors.reset}`;
        console.log(`  ${platform}: ${status}`);
      });
    } else if (options.platform) {
      const targets = options.target ? [options.target] : null;
      const archs = options.arch ? [options.arch] : null;

      if (options.arch) {
        success = buildPlatform(options.platform, options.arch, targets, buildOpts);
      } else {
        success = buildAllForPlatform(options.platform, archs, targets, buildOpts);
      }
    } else {
      // Default: build for current platform
      const currentPlatform = os.platform() === 'darwin' ? 'mac' :
                             os.platform() === 'win32' ? 'win' : 'linux';
      success = buildAllForPlatform(currentPlatform, null, null, buildOpts);
    }

    // List artifacts
    console.log('');
    listArtifacts();

    if (success) {
      log('\nBuild completed successfully!', 'success');
      process.exit(0);
    } else {
      log('\nBuild completed with errors', 'error');
      process.exit(1);
    }

  } catch (error) {
    log(`Build failed: ${error.message}`, 'error');
    console.error(error.stack);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  main();
}

module.exports = {
  buildPlatform,
  buildAllForPlatform,
  buildAll,
  BUILD_CONFIG
};
