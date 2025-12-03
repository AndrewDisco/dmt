/**
 * IPC handlers for authentication operations
 */
const { ipcMain } = require('electron');

function registerAuthHandlers() {
  ipcMain.handle('auth:request-magic-link', async (_event, email) => {
    const { getAuthService } = require('../modules/auth/AuthService');
    const authService = getAuthService();
    return await authService.requestMagicLink(email);
  });

  ipcMain.handle('auth:verify-token', async (_event, token) => {
    const { getAuthService } = require('../modules/auth/AuthService');
    const authService = getAuthService();
    return await authService.verifyMagicLink(token);
  });

  ipcMain.handle('auth:logout', async () => {
    const { getAuthService } = require('../modules/auth/AuthService');
    const authService = getAuthService();
    return await authService.logout();
  });

  ipcMain.handle('auth:get-status', async () => {
    const { getAuthService } = require('../modules/auth/AuthService');
    const authService = getAuthService();
    return await authService.getAuthStatus();
  });
}

module.exports = { registerAuthHandlers };
