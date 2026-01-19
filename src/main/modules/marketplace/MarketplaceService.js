// MarketplaceService - Browse and purchase marketplace listings
const { EventEmitter } = require('events');
const { getApiClient } = require('../api/ApiClient');

class MarketplaceService extends EventEmitter {
  constructor() {
    super();
    this.apiClient = getApiClient();

    console.log('MarketplaceService initialized');
  }

  /**
   * Browse marketplace listings
   * Can be used without authentication
   */
  async browse(options = {}) {
    try {
      const params = new URLSearchParams();

      // Pagination
      if (options.page) params.append('page', options.page);
      if (options.page_size) params.append('page_size', options.page_size);

      // Filters
      if (options.category) params.append('category', options.category);
      if (options.media_type) params.append('media_type', options.media_type);
      if (options.quality_tier) params.append('quality_tier', options.quality_tier);
      if (options.min_price) params.append('min_price', options.min_price);
      if (options.max_price) params.append('max_price', options.max_price);

      // Search
      if (options.search) params.append('search', options.search);

      // Sorting
      if (options.sort_by) params.append('sort_by', options.sort_by);
      if (options.sort_order) params.append('sort_order', options.sort_order);

      const queryString = params.toString();
      const url = `/api/v1/marketplace${queryString ? '?' + queryString : ''}`;

      const response = await this.apiClient.get(url);

      return {
        success: true,
        data: {
          listings: response.listings || response,
          total: response.total,
          page: response.page,
          page_size: response.page_size
        }
      };
    } catch (error) {
      console.error('Failed to browse marketplace:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get a specific listing by ID
   */
  async getListing(listingId) {
    try {
      const response = await this.apiClient.get(`/api/v1/marketplace/${listingId}`);

      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Failed to get listing:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Purchase a marketplace listing
   * Requires authentication
   */
  async purchase(listingId) {
    try {
      const response = await this.apiClient.post(`/api/v1/marketplace/${listingId}/purchase`);

      this.emit('purchase-completed', {
        listingId,
        transaction: response
      });

      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Failed to purchase listing:', error);

      this.emit('purchase-failed', {
        listingId,
        error: error.message
      });

      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get user's purchases
   * Requires authentication
   */
  async getMyPurchases(options = {}) {
    try {
      const params = new URLSearchParams();

      if (options.page) params.append('page', options.page);
      if (options.page_size) params.append('page_size', options.page_size);

      const queryString = params.toString();
      const url = `/api/v1/marketplace/purchases${queryString ? '?' + queryString : ''}`;

      const response = await this.apiClient.get(url);

      return {
        success: true,
        data: {
          purchases: response.purchases || response,
          total: response.total,
          page: response.page,
          page_size: response.page_size
        }
      };
    } catch (error) {
      console.error('Failed to get purchases:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get featured listings
   * Useful for home page display
   */
  async getFeatured(limit = 10) {
    try {
      const response = await this.apiClient.get(`/api/v1/marketplace/featured?limit=${limit}`);

      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Failed to get featured listings:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get marketplace categories
   */
  async getCategories() {
    try {
      const response = await this.apiClient.get('/api/v1/marketplace/categories');

      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('Failed to get categories:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Search marketplace
   * Convenience method for searching listings
   */
  async search(query, options = {}) {
    return this.browse({
      ...options,
      search: query
    });
  }

  /**
   * Destroy service (cleanup)
   */
  destroy() {
    this.removeAllListeners();
    console.log('MarketplaceService destroyed');
  }
}

// Singleton instance
let marketplaceServiceInstance = null;

function getMarketplaceService() {
  if (!marketplaceServiceInstance) {
    marketplaceServiceInstance = new MarketplaceService();
  }
  return marketplaceServiceInstance;
}

module.exports = {
  MarketplaceService,
  getMarketplaceService
};
