/**
 * Configuration utilities - Bridge to modular config system
 *
 * This file provides backward compatibility for the legacy config API.
 * Internally uses the modular AppConfig and file-based config.
 */
const fs = require('fs');
const path = require('path');
const { app } = require('electron');

// Config file path
const getConfigPath = () => {
  const userDataPath = app.getPath('userData');
  return path.join(userDataPath, 'config.json');
};

/**
 * Load configuration from file
 */
function loadConfig() {
  try {
    const configPath = getConfigPath();
    if (fs.existsSync(configPath)) {
      const data = fs.readFileSync(configPath, 'utf8');
      return JSON.parse(data);
    }
  } catch (error) {
    console.error('Error loading config:', error);
  }

  // Return default config
  return {
    selectedFolders: [],
    settings: {
      maxConcurrent: 2,
      respectIdle: true,
      autoUpdateEnabled: true,
      processingPaused: false
    }
  };
}

/**
 * Save configuration to file
 */
function saveConfig(config) {
  try {
    const configPath = getConfigPath();
    const configDir = path.dirname(configPath);

    // Ensure directory exists
    if (!fs.existsSync(configDir)) {
      fs.mkdirSync(configDir, { recursive: true });
    }

    fs.writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf8');
    return true;
  } catch (error) {
    console.error('Error saving config:', error);
    return false;
  }
}

module.exports = {
  loadConfig,
  saveConfig,
  getConfigPath
};
