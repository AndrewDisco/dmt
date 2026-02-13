#!/usr/bin/env node
// Prepare build configuration based on environment
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Get environment from command line or environment variable
const environment = process.argv[2] || process.env.BUILD_ENV || 'production';

console.log(`Preparing build configuration for: ${environment}`);

// Generate build ID from timestamp and git commit hash
function generateBuildId() {
  const timestamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);
  let gitHash = 'unknown';

  try {
    gitHash = execSync('git rev-parse --short HEAD', { encoding: 'utf8' }).trim();
  } catch (error) {
    console.warn('Could not get git commit hash, using timestamp only');
  }

  return `${timestamp}-${gitHash}`;
}

const sourceFile = path.join(__dirname, '..', `build-config.${environment}.json`);
const targetFile = path.join(__dirname, '..', 'build-config.json');

// Check if environment-specific config exists
if (fs.existsSync(sourceFile)) {
  console.log(`Using configuration from: build-config.${environment}.json`);

  // Read and parse source configuration
  const configContent = fs.readFileSync(sourceFile, 'utf8');
  const config = JSON.parse(configContent);

  // Generate and set build ID
  const buildId = generateBuildId();
  if (!config.build) {
    config.build = {};
  }
  config.build.id = buildId;
  config.build.type = environment;
  config.build.timestamp = new Date().toISOString();

  // Write to target file with pretty formatting
  fs.writeFileSync(targetFile, JSON.stringify(config, null, 2), 'utf8');

  console.log('Build configuration prepared successfully');

  // Display configuration summary
  console.log('\nConfiguration Summary:');
  console.log(`  API Base URL: ${config.api?.baseUrl || 'not set'}`);
  console.log(`  Environment: ${config.app?.environment || 'not set'}`);
  console.log(`  Build Type: ${config.build?.type || 'not set'}`);
  console.log(`  Build ID: ${config.build?.id || 'not set'}`);
  console.log(`  Telemetry: ${config.features?.telemetry ? 'enabled' : 'disabled'}`);
  console.log(`  Auto Update: ${config.features?.autoUpdate ? 'enabled' : 'disabled'}`);
} else {
  // Check if default build-config.json exists
  if (fs.existsSync(targetFile)) {
    console.log(`Using existing build-config.json (environment config not found: ${environment})`);
  } else {
    console.error(`Error: Build configuration not found for environment: ${environment}`);
    console.error(`Expected file: build-config.${environment}.json`);
    console.error('Available environments: development, staging, production');
    process.exit(1);
  }
}

console.log('');
