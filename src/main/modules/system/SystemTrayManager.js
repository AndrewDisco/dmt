const { app, Tray, Menu, nativeImage } = require('electron');
const path = require('path');

// System tray manager
class SystemTrayManager {
  constructor(mainWindow) {
    this.mainWindow = mainWindow;
    this.tray = null;
  }

  // Create system tray
  createTray() {
    try {
      // Create tray icon
      const iconPath = path.join(__dirname, '../../assets/icon.png');
      let icon = null;
      
      // Check if icon file exists
      if (require('fs').existsSync(iconPath)) {
        icon = nativeImage.createFromPath(iconPath);
      } else {
        // Use a simple icon as fallback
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
    } catch (error) {
      console.error('Error creating system tray:', error);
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