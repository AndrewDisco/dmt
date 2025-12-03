/**
 * IPC handlers for billing operations
 */
const { ipcMain } = require('electron');

function registerBillingHandlers() {
  ipcMain.handle('billing:get-subscription', async () => {
    const { getBillingService } = require('../modules/billing/BillingService');
    const billingService = getBillingService();
    return await billingService.getSubscription();
  });

  ipcMain.handle('billing:upgrade-pro-monthly', async () => {
    const { getBillingService } = require('../modules/billing/BillingService');
    const billingService = getBillingService();
    return await billingService.upgradeToProMonthly();
  });

  ipcMain.handle('billing:upgrade-pro-yearly', async () => {
    const { getBillingService } = require('../modules/billing/BillingService');
    const billingService = getBillingService();
    return await billingService.upgradeToProYearly();
  });

  ipcMain.handle('billing:open-portal', async () => {
    const { getBillingService } = require('../modules/billing/BillingService');
    const billingService = getBillingService();
    return await billingService.openCustomerPortal();
  });
}

module.exports = { registerBillingHandlers };
