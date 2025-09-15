const path = require('path');
const { app } = require('electron');

// Get the application data path
function getAppDataPath() {
  if (process.env.NODE_ENV === 'development') {
    return path.join(__dirname, '../../');
  }
  return app.getPath('userData');
}

// Get the models path
function getModelsPath() {
  if (process.env.NODE_ENV === 'development') {
    return path.join(__dirname, '../../models');
  }
  return path.join(getAppDataPath(), 'models');
}

// Get the database path
function getDatabasePath() {
  if (process.env.NODE_ENV === 'development') {
    return path.join(__dirname, '../../data/dmt.db');
  }
  return path.join(getAppDataPath(), 'data', 'dmt.db');
}

module.exports = {
  getAppDataPath,
  getModelsPath,
  getDatabasePath
};