const fs = require('fs');
const path = require('path');
const { getAppDataPath } = require('./utils');

// Get the configuration file path
function getConfigPath() {
  return path.join(getAppDataPath(), 'config.json');
}

// Load configuration from file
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
  // Return default config if none exists
  return {
    selectedFolders: [],
    processingQueue: [],
    processedFiles: [],
    settings: {
      autoUpdateEnabled: true,
      respectIdle: true,
      maxConcurrent: 2,
      processingPaused: false
    }
  };
}

// Save configuration to file
function saveConfig(config) {
  try {
    const configPath = getConfigPath();
    // Ensure the directory exists
    const configDir = path.dirname(configPath);
    if (!fs.existsSync(configDir)) {
      fs.mkdirSync(configDir, { recursive: true });
    }
    // Write the config file
    fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
    return true;
  } catch (error) {
    console.error('Error saving config:', error);
    return false;
  }
}

// Add a folder to the configuration
function addFolderToConfig(folderPath) {
  const config = loadConfig();
  // Check if folder is already in the list
  if (!config.selectedFolders.includes(folderPath)) {
    config.selectedFolders.push(folderPath);
    return saveConfig(config);
  }
  return true; // Already exists, so technically successful
}

// Remove a folder from the configuration
function removeFolderFromConfig(folderPath) {
  const config = loadConfig();
  const index = config.selectedFolders.indexOf(folderPath);
  if (index > -1) {
    config.selectedFolders.splice(index, 1);
    return saveConfig(config);
  }
  return true; // Not found, but that's fine
}

module.exports = {
  loadConfig,
  saveConfig,
  addFolderToConfig,
  removeFolderFromConfig
};
