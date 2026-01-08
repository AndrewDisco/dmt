const { app, Tray, Menu, nativeImage, Notification } = require('electron');
const path = require('path');
const os = require('os');
const { execSync } = require('child_process');

// Embedded fallback icon (1x1 purple pixel, can be resized)
// This is a minimal valid PNG with a solid color
const FALLBACK_ICON_BASE64 = 'iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAAEklEQVR42mP4z8Dwn2E4AAB25APh2dpbngAAAABJRU5ErkJggg==';

// System tray manager
class SystemTrayManager {
  constructor(mainWindow) {
    this.mainWindow = mainWindow;
    this.tray = null;
    this.isProcessing = false;
    this.filesProcessed = 0;
    this.pendingCount = 0;
    this.isPaused = false;
    this.platform = os.platform();
    this.hasSystemTraySupport = this.checkSystemTraySupport();
    this.trayClickHandler = null;
  }

  // Check if system tray is supported on this platform
  checkSystemTraySupport() {
    if (this.platform !== 'linux') {
      return true; // Windows and macOS have reliable tray support
    }

    try {
      // Check desktop environment
      const desktop = process.env.XDG_CURRENT_DESKTOP || process.env.DESKTOP_SESSION || '';
      const gdmsession = process.env.GDMSESSION || '';

      console.log(`Linux Desktop Environment: ${desktop}, Session: ${gdmsession}`);

      // Modern Electron uses StatusNotifierItem (AppIndicator protocol) by default
      // which works on most modern Linux distros including:
      // - GNOME Shell with StatusNotifierIndicator extension
      // - KDE Plasma
      // - XFCE
      // - MATE
      // - Cinnamon
      // - LXQt
      // - Budgie
      // - Pantheon

      // Known environments with good tray support (StatusNotifierItem)
      const goodTrayEnvironments = [
        'KDE', 'kde', 'Plasma', 'plasma',
        'XFCE', 'xfce',
        'MATE', 'mate',
        'Cinnamon', 'cinnamon',
        'LXDE', 'lxde', 'LXQt', 'lxqt',
        'Budgie', 'budgie',
        'Pantheon', 'pantheon',
        'GNOME', 'gnome',  // Works with StatusNotifierIndicator extension
        'ubuntu:GNOME', 'Ubuntu', 'ubuntu',  // Works on Ubuntu with extensions
        'pop:GNOME',  // Pop!_OS
        'zorin:GNOME', 'fedora:GNOME'
      ];

      // Check if current environment is known to have good tray support
      const hasGoodTray = goodTrayEnvironments.some(env =>
        desktop.toLowerCase().includes(env.toLowerCase()) ||
        gdmsession.toLowerCase().includes(env.toLowerCase())
      );

      if (hasGoodTray) {
        console.log('Desktop environment detected with good tray support (StatusNotifierItem/AppIndicator)');
        return true;
      }

      // For unknown environments, try to detect tray support by checking for system tray process
      try {
        const processes = execSync('ps aux', { encoding: 'utf8' });
        const hasTrayProcess = processes.includes('tray') ||
                              processes.includes('systray') ||
                              processes.includes('panel') ||
                              processes.includes('waybar') ||
                              processes.includes('polybar') ||
                              processes.includes('dock');

        console.log(`System tray process detection: ${hasTrayProcess ? 'found' : 'not found'}`);
        return hasTrayProcess;
      } catch (e) {
        console.log('Could not detect system tray processes, assuming tray is supported');
        return true; // Assume support on unknown environments
      }

    } catch (error) {
      console.log('Error detecting Linux tray support, assuming support:', error.message);
      return true; // Assume support on error
    }
  }

  // Create system tray
  createTray() {
    try {
      // On Linux, check if we should even attempt tray creation
      if (this.platform === 'linux' && !this.hasSystemTraySupport) {
        console.log('Linux system tray not supported on this desktop environment');
        console.log('Using desktop notifications and window management as fallback');
        this.setupLinuxFallback();
        return false;
      }

      if (this.platform === 'linux') {
        console.log('Attempting to create system tray on Linux...');
      }
      
      // Create tray icon
      const iconPath = path.join(__dirname, '../../../assets/icon.png');
      let icon = null;

      // Check if icon file exists
      if (require('fs').existsSync(iconPath)) {
        icon = nativeImage.createFromPath(iconPath);
        // Resize for better visibility on different platforms
        if (this.platform === 'darwin') {
          icon = icon.resize({ width: 20, height: 20 });
        } else {
          icon = icon.resize({ width: 16, height: 16 });
        }
      } else {
        console.log('Icon file not found at:', iconPath);
        console.log('Using embedded fallback icon');
        // Use embedded base64 icon as fallback
        try {
          icon = nativeImage.createFromDataURL(`data:image/png;base64,${FALLBACK_ICON_BASE64}`);
          if (this.platform === 'darwin') {
            icon = icon.resize({ width: 20, height: 20 });
          } else {
            icon = icon.resize({ width: 16, height: 16 });
          }
        } catch (e) {
          console.error('Failed to load fallback icon:', e);
          // Last resort: try empty icon
          icon = nativeImage.createEmpty();
        }
      }
      
      // Create tray
      this.tray = new Tray(icon);

      // Set initial tooltip
      this.updateTooltip();

      // Create initial context menu
      this.updateContextMenu();

      // Handle tray click - single click shows window
      this.trayClickHandler = () => {
        if (this.mainWindow.isMinimized()) {
          this.mainWindow.restore();
        }
        this.mainWindow.show();
        this.mainWindow.focus();
      };
      this.tray.on('click', this.trayClickHandler);

      console.log('System tray created successfully');
      return true;
    } catch (error) {
      console.error('Error creating system tray:', error);

      if (this.platform === 'linux') {
        console.log('System tray creation failed on Linux - setting up fallback methods');
        this.setupLinuxFallback();
      } else {
        console.log('System tray not available on this platform');
      }

      this.tray = null;
      return false;
    }
  }

  // Setup Linux fallback methods when system tray is not available
  setupLinuxFallback() {
    try {
      console.log('Setting up Linux fallback methods for system tray functionality');

      // Enable desktop notifications
      if (Notification.isSupported()) {
        console.log('Desktop notifications are supported');
      } else {
        console.log('Desktop notifications are not supported');
      }

      // Setup global shortcuts for common actions (if supported)
      this.setupGlobalShortcuts();

      // Show initial notification about fallback mode
      this.showDesktopNotification(
        'IPTO.AI Data Management Tool',
        'Running in background mode. Use Alt+Tab or the dock to access the application.'
      );

    } catch (error) {
      console.error('Error setting up Linux fallback:', error);
    }
  }

  // Setup global shortcuts for Linux fallback
  setupGlobalShortcuts() {
    try {
      const { globalShortcut } = require('electron');

      // Register Ctrl+Alt+D to show/hide the main window
      const shortcutRegistered = globalShortcut.register('CommandOrControl+Alt+D', () => {
        if (this.mainWindow) {
          if (this.mainWindow.isVisible()) {
            this.mainWindow.hide();
          } else {
            this.mainWindow.show();
            this.mainWindow.focus();
          }
        }
      });

      if (shortcutRegistered) {
        console.log('Global shortcut Ctrl+Alt+D registered for show/hide');
      } else {
        console.log('Failed to register global shortcut');
      }

    } catch (error) {
      console.error('Error setting up global shortcuts:', error);
    }
  }

  // Update tray menu with current status
  updateContextMenu() {
    try {
      if (!this.tray) return;

      const contextMenu = Menu.buildFromTemplate([
        {
          label: this.mainWindow.isVisible() ? 'Hide Window' : 'Show Window',
          click: () => {
            if (this.mainWindow.isVisible()) {
              this.mainWindow.hide();
            } else {
              this.mainWindow.show();
              this.mainWindow.focus();
            }
          }
        },
        {
          type: 'separator'
        },
        {
          label: `Processing: ${this.isPaused ? 'Paused' : (this.isProcessing ? 'Active' : 'Idle')}`,
          enabled: false
        },
        {
          label: `Files Processed: ${this.filesProcessed}`,
          enabled: false
        },
        {
          label: `Pending Items: ${this.pendingCount}`,
          enabled: false
        },
        {
          type: 'separator'
        },
        {
          label: this.isPaused ? 'Resume Processing' : 'Pause Processing',
          click: () => {
            // Send toggle processing command to main window
            this.mainWindow.webContents.send('toggle-processing-from-tray');
          }
        },
        {
          label: 'Open Dashboard',
          click: () => {
            this.mainWindow.show();
            this.mainWindow.focus();
          }
        },
        {
          type: 'separator'
        },
        {
          label: 'Quit Application',
          click: () => {
            app.quit();
          }
        }
      ]);

      this.tray.setContextMenu(contextMenu);
    } catch (error) {
      console.error('Error updating tray menu:', error);
    }
  }

  // Update tray menu with custom items
  updateTrayMenu(items) {
    try {
      if (this.tray) {
        const contextMenu = Menu.buildFromTemplate(items);
        this.tray.setContextMenu(contextMenu);
      }
    } catch (error) {
      console.error('Error updating tray menu:', error);
    }
  }

  // Update tooltip with current status
  updateTooltip() {
    try {
      if (!this.tray) return;

      let status = 'Idle';
      if (this.isPaused) {
        status = 'Paused';
      } else if (this.isProcessing) {
        status = 'Processing';
      }

      const tooltip = `IPTO.AI Data Management Tool\nStatus: ${status}\nFiles Processed: ${this.filesProcessed}\nPending: ${this.pendingCount}`;
      this.tray.setToolTip(tooltip);
    } catch (error) {
      console.error('Error updating tray tooltip:', error);
    }
  }

  // Set custom tray tooltip
  setTrayTooltip(tooltip) {
    try {
      if (this.tray) {
        this.tray.setToolTip(tooltip);
      }
    } catch (error) {
      console.error('Error setting tray tooltip:', error);
    }
  }

  // Set badge/counter for pending items
  // macOS: Uses setBadge, Linux: Shows in tooltip, Windows: Tooltip
  setBadge(count) {
    try {
      this.pendingCount = count;

      // Platform-specific badge display
      if (this.tray) {
        if (this.platform === 'darwin') {
          // macOS: Use built-in badge
          if (count > 0) {
            this.tray.setBadge(count.toString());
          } else {
            this.tray.setBadge('');
          }
        }
        // Linux and Windows: Tooltip already shows pending count
      }

      // Update context menu and tooltip
      if (this.tray) {
        this.updateTooltip();
        this.updateContextMenu();
      }
    } catch (error) {
      console.error('Error setting badge:', error);
    }
  }

  // Update processing status
  updateProcessingStatus(isProcessing, isPaused = false, filesProcessed = 0, pendingCount = null) {
    const previousStatus = {
      isProcessing: this.isProcessing,
      isPaused: this.isPaused,
      filesProcessed: this.filesProcessed,
      pendingCount: this.pendingCount
    };

    this.isProcessing = isProcessing;
    this.isPaused = isPaused;
    this.filesProcessed = filesProcessed;
    if (pendingCount !== null) {
      this.pendingCount = pendingCount;
    }

    // Update tray if available
    if (this.tray) {
      this.updateTooltip();
      this.updateContextMenu();
    }

    // For Linux without tray, update via other methods
    if (this.platform === 'linux' && !this.tray) {
      this.updateLinuxStatus();

      // Show notification for significant status changes
      if (previousStatus.isPaused !== isPaused) {
        this.showDesktopNotification(
          'IPTO.AI Processing Update',
          isPaused ? 'Processing paused' : 'Processing resumed'
        );
      }
    }
  }

  // Show notification in tray or desktop
  showNotification(title, message) {
    try {
      if (this.tray && this.platform !== 'linux') {
        // Use tray balloon on Windows/macOS
        // Note: getIcon() may not be available on all platforms
        let icon = null;
        try {
          icon = this.tray.getIcon() || undefined;
        } catch (e) {
          // Icon retrieval failed, continue without icon
        }
        this.tray.displayBalloon({
          title: title,
          content: message,
          icon: icon
        });
      } else {
        // Use desktop notification on Linux or when tray is not available
        this.showDesktopNotification(title, message);
      }
    } catch (error) {
      console.error('Error showing notification:', error);
      // Fallback to desktop notification
      this.showDesktopNotification(title, message);
    }
  }

  // Show desktop notification (cross-platform)
  showDesktopNotification(title, message) {
    try {
      if (Notification.isSupported()) {
        const notification = new Notification({
          title: title,
          body: message,
          icon: path.join(__dirname, '../../../assets/icon.png'),
          silent: false
        });

        // Click handler - focus window
        const clickHandler = () => {
          if (this.mainWindow) {
            this.mainWindow.show();
            this.mainWindow.focus();
          }
        };
        notification.on('click', clickHandler);

        // Cleanup handler - remove listeners when notification closes
        const closeHandler = () => {
          notification.removeListener('click', clickHandler);
          notification.removeListener('close', closeHandler);
          notification.removeListener('failed', closeHandler);
        };
        notification.on('close', closeHandler);
        notification.on('failed', closeHandler);

        notification.show();
        console.log(`Desktop notification shown: ${title}`);
      } else {
        console.log(`Notification not supported. Message: ${title} - ${message}`);
      }
    } catch (error) {
      console.error('Error showing desktop notification:', error);
    }
  }

  // Destroy tray and cleanup
  destroyTray() {
    try {
      if (this.tray) {
        // Remove all event listeners before destroying
        if (this.trayClickHandler) {
          this.tray.removeListener('click', this.trayClickHandler);
          this.trayClickHandler = null;
        }
        this.tray.removeAllListeners();
        this.tray.destroy();
        this.tray = null;
        console.log('System tray destroyed');
      }

      // Cleanup global shortcuts on Linux
      if (this.platform === 'linux') {
        try {
          const { globalShortcut } = require('electron');
          globalShortcut.unregister('CommandOrControl+Alt+D');
          globalShortcut.unregisterAll();
          console.log('Global shortcuts unregistered');
        } catch (error) {
          console.error('Error unregistering global shortcuts:', error);
        }
      }
    } catch (error) {
      console.error('Error destroying system tray:', error);
    }
  }

  // Get status for Linux fallback display
  getStatusText() {
    let status = 'Idle';
    if (this.isPaused) {
      status = 'Paused';
    } else if (this.isProcessing) {
      status = 'Processing';
    }
    return `Status: ${status} | Files: ${this.filesProcessed}`;
  }

  // Update status for Linux users (via notifications)
  updateLinuxStatus() {
    if (this.platform === 'linux' && !this.tray) {
      // Periodically show status via notifications (sparingly)
      const now = Date.now();
      if (!this.lastStatusNotification || (now - this.lastStatusNotification) > 300000) { // 5 minutes
        this.showDesktopNotification(
          'IPTO.AI Status Update',
          this.getStatusText()
        );
        this.lastStatusNotification = now;
      }
    }
  }
}

module.exports = SystemTrayManager;