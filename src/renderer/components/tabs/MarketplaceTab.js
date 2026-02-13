/**
 * MarketplaceTab Component
 * Browse and purchase marketplace listings
 */

(function(global) {
  'use strict';

  const MarketplaceTab = {
    name: 'MarketplaceTab',
    components: {
      'badge': global.Badge
    },
    props: {
      isAuthenticated: {
        type: Boolean,
        default: false
      }
    },
    emits: ['show-toast', 'navigate-to-auth'],
    data() {
      return {
        activeView: 'browse', // 'browse' or 'purchases'
        loading: true,
        listings: [],
        purchases: [],
        selectedListing: null,
        showPurchaseModal: false,
        purchasing: false,

        // Browse options
        searchQuery: '',
        category: '',
        sortBy: 'created_at',
        sortOrder: 'desc',
        page: 1,
        pageSize: 12,
        totalListings: 0,

        // Purchases pagination
        purchasesPage: 1,
        totalPurchases: 0,

        error: null
      };
    },
    computed: {
      hasMoreListings() {
        return this.page * this.pageSize < this.totalListings;
      },
      hasMorePurchases() {
        return this.purchasesPage * this.pageSize < this.totalPurchases;
      },
      categories() {
        return [
          { value: '', label: 'All Categories' },
          { value: 'image', label: 'Images' },
          { value: 'video', label: 'Videos' },
          { value: 'audio', label: 'Audio' },
          { value: 'document', label: 'Documents' },
          { value: '3d', label: '3D Models' }
        ];
      },
      sortOptions() {
        return [
          { value: 'created_at', label: 'Newest' },
          { value: 'price', label: 'Price' },
          { value: 'quality_score', label: 'Quality' },
          { value: 'downloads', label: 'Popular' }
        ];
      }
    },
    async mounted() {
      await this.loadListings();
    },
    methods: {
      async loadListings() {
        this.loading = true;
        this.error = null;

        try {
          const result = await window.electronAPI.browseMarketplace({
            page: this.page,
            page_size: this.pageSize,
            category: this.category || undefined,
            search: this.searchQuery || undefined,
            sort_by: this.sortBy,
            sort_order: this.sortOrder
          });

          if (result.success) {
            this.listings = result.data?.listings || [];
            this.totalListings = result.data?.total || 0;
          } else {
            this.error = result.error || 'Failed to load listings';
          }
        } catch (err) {
          this.error = err.message || 'Failed to load listings';
        } finally {
          this.loading = false;
        }
      },

      async loadPurchases() {
        if (!this.isAuthenticated) return;

        this.loading = true;
        this.error = null;

        try {
          const result = await window.electronAPI.getMyPurchases({
            page: this.purchasesPage,
            page_size: this.pageSize
          });

          if (result.success) {
            this.purchases = result.data?.purchases || [];
            this.totalPurchases = result.data?.total || 0;
          } else {
            this.error = result.error || 'Failed to load purchases';
          }
        } catch (err) {
          this.error = err.message || 'Failed to load purchases';
        } finally {
          this.loading = false;
        }
      },

      async search() {
        this.page = 1;
        await this.loadListings();
      },

      async applyFilters() {
        this.page = 1;
        await this.loadListings();
      },

      async loadMoreListings() {
        if (!this.hasMoreListings) return;

        this.page++;
        try {
          const result = await window.electronAPI.browseMarketplace({
            page: this.page,
            page_size: this.pageSize,
            category: this.category || undefined,
            search: this.searchQuery || undefined,
            sort_by: this.sortBy,
            sort_order: this.sortOrder
          });

          if (result.success && result.data?.listings) {
            this.listings = [...this.listings, ...result.data.listings];
          }
        } catch (err) {
          this.page--;
          this.$emit('show-toast', {
            type: 'error',
            message: 'Failed to load more listings'
          });
        }
      },

      async loadMorePurchases() {
        if (!this.hasMorePurchases) return;

        this.purchasesPage++;
        try {
          const result = await window.electronAPI.getMyPurchases({
            page: this.purchasesPage,
            page_size: this.pageSize
          });

          if (result.success && result.data?.purchases) {
            this.purchases = [...this.purchases, ...result.data.purchases];
          }
        } catch (err) {
          this.purchasesPage--;
          this.$emit('show-toast', {
            type: 'error',
            message: 'Failed to load more purchases'
          });
        }
      },

      switchView(view) {
        this.activeView = view;
        if (view === 'purchases' && this.isAuthenticated) {
          this.loadPurchases();
        } else if (view === 'browse') {
          this.loadListings();
        }
      },

      openListing(listing) {
        this.selectedListing = listing;
        this.showPurchaseModal = true;
      },

      closePurchaseModal() {
        this.selectedListing = null;
        this.showPurchaseModal = false;
      },

      async purchaseListing() {
        if (!this.isAuthenticated) {
          this.$emit('navigate-to-auth');
          return;
        }

        if (!this.selectedListing) return;

        this.purchasing = true;
        try {
          const result = await window.electronAPI.purchaseFromMarketplace(this.selectedListing.id);

          if (result.success) {
            this.$emit('show-toast', {
              type: 'success',
              message: 'Purchase successful!'
            });
            this.closePurchaseModal();
            // Reload purchases if on that view
            if (this.activeView === 'purchases') {
              await this.loadPurchases();
            }
          } else {
            this.$emit('show-toast', {
              type: 'error',
              message: result.error || 'Purchase failed'
            });
          }
        } catch (err) {
          this.$emit('show-toast', {
            type: 'error',
            message: err.message || 'Purchase failed'
          });
        } finally {
          this.purchasing = false;
        }
      },

      getQualityBadgeVariant(tier) {
        const variants = {
          platinum: 'success',
          gold: 'warning',
          silver: 'info',
          bronze: 'default'
        };
        return variants[tier?.toLowerCase()] || 'default';
      },

      formatPrice(price) {
        return parseFloat(price || 0).toFixed(2);
      },

      formatDate(dateStr) {
        if (!dateStr) return '-';
        return new Date(dateStr).toLocaleDateString();
      },

      truncateTitle(title, maxLength = 30) {
        if (!title || title.length <= maxLength) return title;
        return title.slice(0, maxLength) + '...';
      }
    },
    template: `
      <div class="space-y-6">
        <section class="s-card p-6">
          <div class="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div>
              <h3 class="section-title">Marketplace</h3>
              <p class="section-subtitle">Browse and purchase licensed media files.</p>
            </div>
            <div class="flex gap-2">
              <button
                type="button"
                class="rounded-full px-4 py-1.5 text-sm font-medium transition-colors"
                :class="activeView === 'browse' ? 'bg-slate-900 text-white' : 'border border-slate-300 text-slate-600 hover:border-slate-400'"
                @click="switchView('browse')"
              >
                Browse
              </button>
              <button
                type="button"
                class="rounded-full px-4 py-1.5 text-sm font-medium transition-colors"
                :class="activeView === 'purchases' ? 'bg-slate-900 text-white' : 'border border-slate-300 text-slate-600 hover:border-slate-400'"
                @click="switchView('purchases')"
              >
                My Purchases
              </button>
            </div>
          </div>

          <!-- Browse View -->
          <div v-if="activeView === 'browse'" class="space-y-4">
            <!-- Search and Filters -->
            <div class="flex flex-wrap gap-3">
              <div class="flex-1 min-w-[200px]">
                <input
                  v-model="searchQuery"
                  type="text"
                  placeholder="Search listings..."
                  class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                  @keyup.enter="search"
                />
              </div>
              <select
                v-model="category"
                class="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                @change="applyFilters"
              >
                <option v-for="cat in categories" :key="cat.value" :value="cat.value">{{ cat.label }}</option>
              </select>
              <select
                v-model="sortBy"
                class="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                @change="applyFilters"
              >
                <option v-for="opt in sortOptions" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
              </select>
              <button
                type="button"
                class="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
                @click="search"
              >
                Search
              </button>
            </div>

            <!-- Loading -->
            <div v-if="loading" class="flex items-center justify-center py-12">
              <div class="animate-spin h-8 w-8 border-2 border-slate-900 border-t-transparent rounded-full"></div>
            </div>

            <!-- Error -->
            <div v-else-if="error" class="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-700">
              {{ error }}
            </div>

            <!-- Listings Grid -->
            <div v-else-if="listings.length > 0" class="space-y-4">
              <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                <div
                  v-for="listing in listings"
                  :key="listing.id"
                  class="rounded-2xl border border-slate-200 bg-white/70 overflow-hidden hover:border-slate-300 hover:shadow-md transition-all cursor-pointer"
                  @click="openListing(listing)"
                >
                  <!-- Thumbnail -->
                  <div class="aspect-video bg-slate-100 flex items-center justify-center">
                    <img
                      v-if="listing.thumbnail_url"
                      :src="listing.thumbnail_url"
                      :alt="listing.title"
                      class="w-full h-full object-cover"
                    />
                    <span v-else class="text-3xl text-slate-300">📄</span>
                  </div>

                  <!-- Info -->
                  <div class="p-3 space-y-2">
                    <h4 class="font-medium text-slate-900 text-sm truncate" :title="listing.title">
                      {{ truncateTitle(listing.title) }}
                    </h4>
                    <div class="flex items-center justify-between">
                      <badge :variant="getQualityBadgeVariant(listing.quality_tier)">
                        {{ listing.quality_tier || 'Standard' }}
                      </badge>
                      <span class="font-semibold text-slate-900">\${{ formatPrice(listing.price) }}</span>
                    </div>
                    <div class="text-xs text-slate-500 flex justify-between">
                      <span>{{ listing.media_type || 'File' }}</span>
                      <span>{{ listing.downloads || 0 }} downloads</span>
                    </div>
                  </div>
                </div>
              </div>

              <div v-if="hasMoreListings" class="text-center pt-2">
                <button
                  type="button"
                  class="text-sm text-slate-600 hover:text-slate-900"
                  @click="loadMoreListings"
                >
                  Load more...
                </button>
              </div>
            </div>

            <!-- Empty State -->
            <div v-else class="text-center py-12">
              <div class="text-4xl mb-4">🛒</div>
              <h4 class="text-lg font-semibold text-slate-900 mb-2">No listings found</h4>
              <p class="text-sm text-slate-600">Try adjusting your search or filters.</p>
            </div>
          </div>

          <!-- Purchases View -->
          <div v-else-if="activeView === 'purchases'" class="space-y-4">
            <!-- Not Authenticated -->
            <div v-if="!isAuthenticated" class="max-w-md mx-auto py-12 text-center">
              <div class="text-4xl mb-4">🔐</div>
              <h4 class="text-lg font-semibold text-slate-900 mb-2">Sign in to view purchases</h4>
              <p class="text-sm text-slate-600 mb-4">
                Your purchase history will appear here after signing in.
              </p>
              <button
                type="button"
                class="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800"
                @click="$emit('navigate-to-auth')"
              >
                Sign In
              </button>
            </div>

            <!-- Loading -->
            <div v-else-if="loading" class="flex items-center justify-center py-12">
              <div class="animate-spin h-8 w-8 border-2 border-slate-900 border-t-transparent rounded-full"></div>
            </div>

            <!-- Error -->
            <div v-else-if="error" class="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-700">
              {{ error }}
            </div>

            <!-- Purchases List -->
            <div v-else-if="purchases.length > 0" class="space-y-3">
              <div
                v-for="purchase in purchases"
                :key="purchase.id"
                class="rounded-2xl border border-slate-200 bg-white/70 p-4 flex items-center justify-between gap-4"
              >
                <div class="flex items-center gap-4">
                  <div class="w-16 h-16 rounded-lg bg-slate-100 flex items-center justify-center flex-shrink-0">
                    <img
                      v-if="purchase.thumbnail_url"
                      :src="purchase.thumbnail_url"
                      :alt="purchase.title"
                      class="w-full h-full object-cover rounded-lg"
                    />
                    <span v-else class="text-2xl text-slate-300">📄</span>
                  </div>
                  <div>
                    <h4 class="font-medium text-slate-900">{{ purchase.title }}</h4>
                    <div class="text-sm text-slate-500">
                      Purchased {{ formatDate(purchase.purchased_at) }}
                    </div>
                    <div class="text-sm font-medium text-slate-700">
                      \${{ formatPrice(purchase.price) }}
                    </div>
                  </div>
                </div>
                <div class="flex gap-2">
                  <a
                    v-if="purchase.download_url"
                    :href="purchase.download_url"
                    target="_blank"
                    class="rounded-lg bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-800"
                  >
                    Download
                  </a>
                  <button
                    v-else
                    type="button"
                    class="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-600"
                    disabled
                  >
                    Unavailable
                  </button>
                </div>
              </div>

              <div v-if="hasMorePurchases" class="text-center pt-2">
                <button
                  type="button"
                  class="text-sm text-slate-600 hover:text-slate-900"
                  @click="loadMorePurchases"
                >
                  Load more...
                </button>
              </div>
            </div>

            <!-- Empty Purchases -->
            <div v-else class="text-center py-12">
              <div class="text-4xl mb-4">📦</div>
              <h4 class="text-lg font-semibold text-slate-900 mb-2">No purchases yet</h4>
              <p class="text-sm text-slate-600 mb-4">Browse the marketplace to find files to purchase.</p>
              <button
                type="button"
                class="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
                @click="switchView('browse')"
              >
                Browse Marketplace
              </button>
            </div>
          </div>
        </section>

        <!-- Purchase Modal -->
        <div
          v-if="showPurchaseModal && selectedListing"
          class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          @click.self="closePurchaseModal"
        >
          <div class="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-auto shadow-xl">
            <!-- Header -->
            <div class="p-6 border-b border-slate-200">
              <div class="flex items-start justify-between">
                <h3 class="text-lg font-semibold text-slate-900">{{ selectedListing.title }}</h3>
                <button
                  type="button"
                  class="text-slate-400 hover:text-slate-600"
                  @click="closePurchaseModal"
                >
                  ✕
                </button>
              </div>
            </div>

            <!-- Content -->
            <div class="p-6 space-y-4">
              <!-- Preview -->
              <div class="aspect-video rounded-lg bg-slate-100 flex items-center justify-center overflow-hidden">
                <img
                  v-if="selectedListing.thumbnail_url"
                  :src="selectedListing.thumbnail_url"
                  :alt="selectedListing.title"
                  class="w-full h-full object-cover"
                />
                <span v-else class="text-4xl text-slate-300">📄</span>
              </div>

              <!-- Details -->
              <dl class="space-y-2 text-sm">
                <div class="flex justify-between">
                  <dt class="text-slate-600">Type</dt>
                  <dd class="text-slate-900">{{ selectedListing.media_type || 'File' }}</dd>
                </div>
                <div class="flex justify-between items-center">
                  <dt class="text-slate-600">Quality</dt>
                  <dd>
                    <badge :variant="getQualityBadgeVariant(selectedListing.quality_tier)">
                      {{ selectedListing.quality_tier || 'Standard' }}
                    </badge>
                  </dd>
                </div>
                <div v-if="selectedListing.file_size" class="flex justify-between">
                  <dt class="text-slate-600">Size</dt>
                  <dd class="text-slate-900">{{ selectedListing.file_size }}</dd>
                </div>
                <div class="flex justify-between">
                  <dt class="text-slate-600">Downloads</dt>
                  <dd class="text-slate-900">{{ selectedListing.downloads || 0 }}</dd>
                </div>
              </dl>

              <div v-if="selectedListing.description" class="text-sm text-slate-600">
                {{ selectedListing.description }}
              </div>

              <!-- Price -->
              <div class="rounded-lg bg-slate-50 p-4 text-center">
                <div class="text-3xl font-bold text-slate-900">\${{ formatPrice(selectedListing.price) }}</div>
                <div class="text-sm text-slate-500">One-time purchase</div>
              </div>
            </div>

            <!-- Footer -->
            <div class="p-6 border-t border-slate-200 flex gap-3">
              <button
                type="button"
                class="flex-1 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-600 hover:border-slate-400"
                @click="closePurchaseModal"
              >
                Cancel
              </button>
              <button
                type="button"
                class="flex-1 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                :disabled="purchasing"
                @click="purchaseListing"
              >
                {{ purchasing ? 'Processing...' : (isAuthenticated ? 'Purchase' : 'Sign in to Purchase') }}
              </button>
            </div>
          </div>
        </div>
      </div>
    `
  };

  // Register globally
  global.MarketplaceTab = MarketplaceTab;

})(typeof window !== 'undefined' ? window : this);
