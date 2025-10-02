#!/usr/bin/env node
// Prepare build configuration based on environment
const fs = require('fs');
const path = require('path');

// Get environment from command line or environment variable
const environment = process.argv[2] || process.env.BUILD_ENV || 'production';

console.log(`Preparing build configuration for: ${environment}`);

const sourceFile = path.join(__dirname, '..', `build-config.${environment}.json`);
const targetFile = path.join(__dirname, '..', 'build-config.json');

// Check if environment-specific config exists
if (fs.existsSync(sourceFile)) {
  console.log(`Using configuration from: build-config.${environment}.json`);

  // Read source configuration
  const configContent = fs.readFileSync(sourceFile, 'utf8');

  // Write to target file
  fs.writeFileSync(targetFile, configContent, 'utf8');

  console.log('Build configuration prepared successfully');

  // Parse and display configuration summary
  try {
    const config = JSON.parse(configContent);
    console.log('\nConfiguration Summary:');
    console.log(`  API Base URL: ${config.api?.baseUrl || 'not set'}`);
    console.log(`  Environment: ${config.app?.environment || 'not set'}`);
    console.log(`  Telemetry: ${config.features?.telemetry ? 'enabled' : 'disabled'}`);
    console.log(`  Auto Update: ${config.features?.autoUpdate ? 'enabled' : 'disabled'}`);
  } catch (error) {
    console.warn('Could not parse configuration for summary display');
  }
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
