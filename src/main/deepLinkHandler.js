/**
 * Deep link protocol handler
 */
const { app } = require('electron');
const path = require('path');

function setupDeepLinkProtocol(protocol) {
  if (process.defaultApp) {
    if (process.argv.length >= 2) {
      app.setAsDefaultProtocolClient(protocol, process.execPath, [path.resolve(process.argv[1])]);
    }
  } else {
    app.setAsDefaultProtocolClient(protocol);
  }
}

function handleDeepLink(url, getMainWindow) {
  console.log('Deep link received:', url);

  try {
    const parsedUrl = new URL(url);
    const urlPath = parsedUrl.pathname;
    const params = Object.fromEntries(parsedUrl.searchParams);
    const mainWindow = getMainWindow();

    // Handle auth verification: ipto://auth/verify?token=...
    if (urlPath === '//auth/verify' || urlPath === '/auth/verify') {
      const token = params.token;
      if (token) {
        const { getAuthService } = require('./modules/auth/AuthService');
        const authService = getAuthService();
        authService.verifyMagicLink(token).then((result) => {
          if (mainWindow) {
            mainWindow.webContents.send('auth-verified', result);
          }
        });
      }
    }

    // Handle billing success: ipto://billing/success
    else if (urlPath === '//billing/success' || urlPath === '/billing/success') {
      const { getBillingService } = require('./modules/billing/BillingService');
      const billingService = getBillingService();
      billingService.handleCheckoutSuccess(params.session_id).then((result) => {
        if (mainWindow) {
          mainWindow.webContents.send('checkout-success', result);
        }
      });
    }

    // Handle billing cancel: ipto://billing/cancel
    else if (urlPath === '//billing/cancel' || urlPath === '/billing/cancel') {
      const { getBillingService } = require('./modules/billing/BillingService');
      const billingService = getBillingService();
      billingService.handleCheckoutCancel().then((result) => {
        if (mainWindow) {
          mainWindow.webContents.send('checkout-cancelled', result);
        }
      });
    }
  } catch (error) {
    console.error('Error handling deep link:', error);
  }
}

function setupDeepLinkHandlers(getMainWindow, protocol) {
  // Handle deep links (macOS/Linux)
  app.on('open-url', (event, url) => {
    event.preventDefault();
    handleDeepLink(url, getMainWindow);
  });

  // Handle deep links (Windows) - second instance
  app.on('second-instance', (event, commandLine) => {
    const mainWindow = getMainWindow();

    // Focus the window
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }

    // Handle deep link from command line (Windows)
    const url = commandLine.find((arg) => arg.startsWith(`${protocol}://`));
    if (url) {
      handleDeepLink(url, getMainWindow);
    }
  });
}

module.exports = {
  setupDeepLinkProtocol,
  setupDeepLinkHandlers,
  handleDeepLink
};
