// WalletService - Wallet balance and transaction management
const { EventEmitter } = require('events');
const { getApiClient } = require('../api/ApiClient');

class WalletService extends EventEmitter {
  constructor() {
    super();
    this.apiClient = getApiClient();

    // Cache for balance (refreshed on demand)
    this.cachedBalance = null;
    this.cacheExpiry = null;
    this.CACHE_TTL = 5 * 60 * 1000; // 5 minutes

    console.log('WalletService initialized');
  }

  /**
   * Get wallet balance
   * Returns cached balance if still valid, otherwise fetches fresh data
   */
  async getBalance(forceRefresh = false) {
    try {
      // Check cache
      if (!forceRefresh && this.cachedBalance && this.cacheExpiry && Date.now() < this.cacheExpiry) {
        return {
          success: true,
          data: this.cachedBalance,
          cached: true
        };
      }

      const response = await this.apiClient.get('/api/v1/wallet');

      // Update cache
      this.cachedBalance = {
        id: response.id,
        balance: response.balance,
        currency: response.currency || 'USD',
        total_earned: response.total_earned,
        total_spent: response.total_spent,
        created_at: response.created_at
      };
      this.cacheExpiry = Date.now() + this.CACHE_TTL;

      this.emit('balance-updated', this.cachedBalance);

      return {
        success: true,
        data: this.cachedBalance,
        cached: false
      };
    } catch (error) {
      console.error('Failed to get wallet balance:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get transaction history
   * Supports pagination
   */
  async getTransactionHistory(options = {}) {
    try {
      const params = new URLSearchParams();

      if (options.page) params.append('page', options.page);
      if (options.page_size) params.append('page_size', options.page_size);
      if (options.type) params.append('type', options.type);
      if (options.status) params.append('status', options.status);
      if (options.start_date) params.append('start_date', options.start_date);
      if (options.end_date) params.append('end_date', options.end_date);

      const queryString = params.toString();
      const url = `/api/v1/wallet/transactions${queryString ? '?' + queryString : ''}`;

      const response = await this.apiClient.get(url);

      return {
        success: true,
        data: {
          transactions: response.transactions || response,
          total: response.total,
          page: response.page,
          page_size: response.page_size
        }
      };
    } catch (error) {
      console.error('Failed to get transaction history:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get a specific transaction by ID
   */
  async getTransaction(transactionId) {
    try {
      const response = await this.apiClient.get(`/api/v1/wallet/transactions/${transactionId}`);

      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Failed to get transaction:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Clear cached balance
   * Call this after operations that might change the balance
   */
  clearCache() {
    this.cachedBalance = null;
    this.cacheExpiry = null;
  }

  /**
   * Get cached balance without API call
   * Returns null if no cached data
   */
  getCachedBalance() {
    if (this.cachedBalance && this.cacheExpiry && Date.now() < this.cacheExpiry) {
      return this.cachedBalance;
    }
    return null;
  }

  /**
   * Check if balance cache is valid
   */
  isCacheValid() {
    return this.cachedBalance && this.cacheExpiry && Date.now() < this.cacheExpiry;
  }

  /**
   * Get wallet summary (convenience method)
   * Combines balance and recent transactions
   */
  async getWalletSummary() {
    try {
      const [balanceResult, transactionsResult] = await Promise.all([
        this.getBalance(),
        this.getTransactionHistory({ page: 1, page_size: 5 })
      ]);

      return {
        success: balanceResult.success && transactionsResult.success,
        data: {
          balance: balanceResult.data,
          recentTransactions: transactionsResult.data?.transactions || []
        },
        errors: {
          balance: balanceResult.error,
          transactions: transactionsResult.error
        }
      };
    } catch (error) {
      console.error('Failed to get wallet summary:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Destroy service (cleanup)
   */
  destroy() {
    this.clearCache();
    this.removeAllListeners();
    console.log('WalletService destroyed');
  }
}

// Singleton instance
let walletServiceInstance = null;

function getWalletService() {
  if (!walletServiceInstance) {
    walletServiceInstance = new WalletService();
  }
  return walletServiceInstance;
}

module.exports = {
  WalletService,
  getWalletService
};
