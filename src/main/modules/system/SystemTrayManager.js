const { app, Tray, Menu, nativeImage } = require('electron');
const path = require('path');
const os = require('os');

// System tray manager
class SystemTrayManager {
  constructor(mainWindow) {
    this.mainWindow = mainWindow;
    this.tray = null;
  }

  // Create system tray
  createTray() {
    try {
      // On some Linux systems, system tray might not be supported
      // Check if we're on Linux and if system tray is likely to work
      const platform = os.platform();
      if (platform === 'linux') {
        console.log('Running on Linux - system tray support may be limited on some desktop environments');
        // Some Linux desktop environments (like GNOME) have limited or no system tray support
        // We'll still try to create it but with better error handling
      }
      
      // Create tray icon
      const iconPath = path.join(__dirname, '../../assets/icon.png');
      let icon = null;
      
      // Check if icon file exists
      if (require('fs').existsSync(iconPath)) {
        icon = nativeImage.createFromPath(iconPath);
        // Resize for better visibility
        icon = icon.resize({ width: 16, height: 16 });
      } else {
        console.log('Icon file not found, using default Electron icon');
        // Use a simple built-in icon as fallback
        // Create an empty icon - Electron will use a default
        icon = nativeImage.createEmpty();
      }
      
      // Create tray
      this.tray = new Tray(icon);
      
      // Set tooltip
      this.tray.setToolTip('Data Management Tool');
      
      // Create context menu
      const contextMenu = Menu.buildFromTemplate([
        {
          label: 'Show App',
          click: () => {
            this.mainWindow.show();
          }
        },
        {
          label: 'Minimize to Tray',
          click: () => {
            this.mainWindow.hide();
          }
        },
        {
          type: 'separator'
        },
        {
          label: 'Quit',
          click: () => {
            app.quit();
          }
        }
      ]);
      
      // Set context menu
      this.tray.setContextMenu(contextMenu);
      
      // Handle tray click
      this.tray.on('click', () => {
        if (this.mainWindow.isVisible()) {
          this.mainWindow.hide();
        } else {
          this.mainWindow.show();
        }
      });
      
      console.log('System tray created successfully');
      return true;
    } catch (error) {
      console.error('Error creating system tray:', error);
      console.log('System tray not available - this is common on some Linux desktop environments like GNOME');
      // On Linux, many desktop environments have removed support for system trays
      // This is especially true for GNOME 3.26+ and similar environments
      this.tray = null;
      return false;
    }
  }

  // Update tray menu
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

  // Set tray tooltip
  setTrayTooltip(tooltip) {
    try {
      if (this.tray) {
        this.tray.setToolTip(tooltip);
      }
    } catch (error) {
      console.error('Error setting tray tooltip:', error);
    }
  }

  // Destroy tray
  destroyTray() {
    try {
      if (this.tray) {
        this.tray.destroy();
        this.tray = null;
        console.log('System tray destroyed');
      }
    } catch (error) {
      console.error('Error destroying system tray:', error);
    }
  }
}

module.exports = SystemTrayManager;