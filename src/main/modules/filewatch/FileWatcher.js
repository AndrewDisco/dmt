const chokidar = require('chokidar');
const path = require('path');

// File watching module
class FileWatcher {
  constructor() {
    this.watchers = new Map();
    this.callbacks = new Map();
  }

  // Watch a folder for changes
  watchFolder(folderPath, callbacks) {
    try {
      // Store callbacks for this folder
      this.callbacks.set(folderPath, callbacks);
      
      // Create watcher
      const watcher = chokidar.watch(folderPath, {
        ignored: /(^|[\/\\])\../, // Ignore dot files
        persistent: true,
        ignoreInitial: true,
        awaitWriteFinish: {
          stabilityThreshold: 2000,
          pollInterval: 100
        }
      });

      // Set up event listeners
      watcher
        .on('add', (filePath) => {
          console.log(`File ${filePath} has been added`);
          if (callbacks.onAdd) {
            callbacks.onAdd(filePath, 'added');
          }
        })
        .on('change', (filePath) => {
          console.log(`File ${filePath} has been changed`);
          if (callbacks.onChange) {
            callbacks.onChange(filePath, 'modified');
          }
        })
        .on('unlink', (filePath) => {
          console.log(`File ${filePath} has been removed`);
          if (callbacks.onRemove) {
            callbacks.onRemove(filePath, 'removed');
          }
        })
        .on('error', (error) => {
          console.error(`Watcher error for ${folderPath}:`, error);
          if (callbacks.onError) {
            callbacks.onError(folderPath, error);
          }
        });

      // Store watcher
      this.watchers.set(folderPath, watcher);
      console.log(`Started watching folder: ${folderPath}`);
      
      return watcher;
    } catch (error) {
      console.error(`Error setting up watcher for ${folderPath}:`, error);
      throw error;
    }
  }

  // Stop watching a folder
  async unwatchFolder(folderPath) {
    try {
      const watcher = this.watchers.get(folderPath);
      if (watcher) {
        await watcher.close();
        this.watchers.delete(folderPath);
        this.callbacks.delete(folderPath);
        console.log(`Stopped watching folder: ${folderPath}`);
      }
    } catch (error) {
      console.error(`Error stopping watcher for ${folderPath}:`, error);
      throw error;
    }
  }

  // Stop watching all folders
  async unwatchAll() {
    try {
      for (const [folderPath, watcher] of this.watchers) {
        await watcher.close();
        console.log(`Stopped watching folder: ${folderPath}`);
      }
      
      this.watchers.clear();
      this.callbacks.clear();
      console.log('Stopped watching all folders');
    } catch (error) {
      console.error('Error stopping all watchers:', error);
      throw error;
    }
  }
}

module.exports = FileWatcher;