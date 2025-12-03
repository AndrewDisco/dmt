/**
 * Mock for Electron module in tests
 */

const os = require('os');
const path = require('path');

module.exports = {
  app: {
    getPath: (name) => {
      switch (name) {
        case 'userData':
          return path.join(os.tmpdir(), 'dmt-test');
        case 'downloads':
          return path.join(os.tmpdir(), 'dmt-test-downloads');
        default:
          return os.tmpdir();
      }
    },
    quit: jest.fn(),
    isReady: jest.fn().mockReturnValue(true)
  },
  BrowserWindow: jest.fn().mockImplementation(() => ({
    loadFile: jest.fn(),
    on: jest.fn(),
    webContents: {
      send: jest.fn(),
      openDevTools: jest.fn()
    },
    show: jest.fn(),
    hide: jest.fn(),
    isDestroyed: jest.fn().mockReturnValue(false)
  })),
  ipcMain: {
    handle: jest.fn(),
    on: jest.fn()
  },
  dialog: {
    showOpenDialog: jest.fn(),
    showMessageBox: jest.fn()
  },
  shell: {
    openExternal: jest.fn()
  },
  session: {
    defaultSession: {
      webRequest: {
        onHeadersReceived: jest.fn()
      }
    }
  },
  powerMonitor: {
    getSystemIdleState: jest.fn().mockReturnValue('active'),
    on: jest.fn()
  }
};
