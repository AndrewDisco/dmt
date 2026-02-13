/**
 * WalletTab Component
 * Wallet balance and transaction history
 */

(function(global) {
  'use strict';

  const WalletTab = {
    name: 'WalletTab',
    components: {
      'metric-card': global.MetricCard,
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
        loading: true,
        balance: null,
        transactions: [],
        summary: null,
        page: 1,
        pageSize: 20,
        totalTransactions: 0,
        error: null
      };
    },
    computed: {
      formattedAvailable() {
        if (!this.balance?.available) return '0.00';
        return parseFloat(this.balance.available).toFixed(2);
      },
      formattedPending() {
        if (!this.balance?.pending) return '0.00';
        return parseFloat(this.balance.pending).toFixed(2);
      },
      formattedEarned() {
        if (!this.summary?.total_earned) return '0.00';
        return parseFloat(this.summary.total_earned).toFixed(2);
      },
      formattedSpent() {
        if (!this.summary?.total_spent) return '0.00';
        return parseFloat(this.summary.total_spent).toFixed(2);
      },
      hasMorePages() {
        return this.page * this.pageSize < this.totalTransactions;
      }
    },
    async mounted() {
      if (this.isAuthenticated) {
        await this.loadData();
      } else {
        this.loading = false;
      }
    },
    watch: {
      isAuthenticated(newVal) {
        if (newVal) {
          this.loadData();
        } else {
          this.resetData();
        }
      }
    },
    methods: {
      resetData() {
        this.balance = null;
        this.transactions = [];
        this.summary = null;
        this.page = 1;
        this.totalTransactions = 0;
        this.loading = false;
      },

      async loadData() {
        if (!this.isAuthenticated) {
          this.loading = false;
          return;
        }

        this.loading = true;
        this.error = null;

        try {
          const [balanceResult, summaryResult, transactionsResult] = await Promise.all([
            window.electronAPI.getWalletBalance(false),
            window.electronAPI.getWalletSummary(),
            window.electronAPI.getTransactionHistory({ page: this.page, page_size: this.pageSize })
          ]);

          if (balanceResult.success) {
            this.balance = balanceResult.data;
          }

          if (summaryResult.success) {
            this.summary = summaryResult.data;
          }

          if (transactionsResult.success) {
            this.transactions = transactionsResult.data?.transactions || [];
            this.totalTransactions = transactionsResult.data?.total || 0;
          }
        } catch (err) {
          this.error = err.message || 'Failed to load wallet data';
        } finally {
          this.loading = false;
        }
      },

      async refreshBalance() {
        try {
          const result = await window.electronAPI.getWalletBalance(true);
          if (result.success) {
            this.balance = result.data;
            this.$emit('show-toast', {
              type: 'success',
              message: 'Balance refreshed'
            });
          }
        } catch (err) {
          this.$emit('show-toast', {
            type: 'error',
            message: 'Failed to refresh balance'
          });
        }
      },

      async loadMoreTransactions() {
        if (!this.hasMorePages) return;

        this.page++;
        try {
          const result = await window.electronAPI.getTransactionHistory({
            page: this.page,
            page_size: this.pageSize
          });

          if (result.success && result.data?.transactions) {
            this.transactions = [...this.transactions, ...result.data.transactions];
          }
        } catch (err) {
          this.page--;
          this.$emit('show-toast', {
            type: 'error',
            message: 'Failed to load more transactions'
          });
        }
      },

      getTransactionBadgeVariant(type) {
        const variants = {
          credit: 'success',
          debit: 'error',
          reward: 'warning',
          refund: 'info',
          purchase: 'default',
          sale: 'success'
        };
        return variants[type?.toLowerCase()] || 'default';
      },

      formatDate(dateStr) {
        if (!dateStr) return '-';
        const date = new Date(dateStr);
        return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      },

      formatAmount(amount, type) {
        const value = parseFloat(amount || 0).toFixed(2);
        const isPositive = ['credit', 'reward', 'sale', 'refund'].includes(type?.toLowerCase());
        return isPositive ? `+$${value}` : `-$${value}`;
      }
    },
    template: `
      <div class="space-y-6">
        <section class="s-card p-6">
          <div class="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div>
              <h3 class="section-title">Wallet</h3>
              <p class="section-subtitle">View your balance and transaction history.</p>
            </div>
            <button
              v-if="isAuthenticated"
              type="button"
              class="rounded-full border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 hover:border-slate-400 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-500"
              @click="refreshBalance"
            >
              Refresh Balance
            </button>
          </div>

          <!-- Not Authenticated -->
          <div v-if="!isAuthenticated" class="max-w-md mx-auto py-12 text-center">
            <div class="text-4xl mb-4">🔐</div>
            <h4 class="text-lg font-semibold text-slate-900 mb-2">Sign in to view your wallet</h4>
            <p class="text-sm text-slate-600 mb-4">
              Your wallet tracks earnings from file sales, rewards, and purchases.
            </p>
            <button
              type="button"
              class="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900"
              @click="$emit('navigate-to-auth')"
            >
              Sign In
            </button>
          </div>

          <!-- Loading State -->
          <div v-else-if="loading" class="flex items-center justify-center py-12">
            <div class="animate-spin h-8 w-8 border-2 border-slate-900 border-t-transparent rounded-full"></div>
          </div>

          <!-- Error State -->
          <div v-else-if="error" class="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-700">
            {{ error }}
          </div>

          <!-- Wallet Content -->
          <div v-else class="space-y-6">
            <!-- Balance Cards -->
            <div class="flex gap-4">
              <metric-card
                class="flex-1"
                label="Available"
                :value="formattedAvailable"
                prefix="$"
                variant="dark"
              />
              <metric-card
                class="flex-1"
                label="Pending"
                :value="formattedPending"
                prefix="$"
                variant="dark"
              />
              <metric-card
                class="flex-1"
                label="Total Earned"
                :value="formattedEarned"
                prefix="$"
                variant="dark"
              />
              <metric-card
                class="flex-1"
                label="Total Spent"
                :value="formattedSpent"
                prefix="$"
                variant="dark"
              />
            </div>

            <!-- Transaction History -->
            <div class="rounded-2xl border border-slate-200 bg-white/70 p-4 space-y-3">
              <h4 class="text-sm font-semibold text-slate-700">Transaction History</h4>

              <div v-if="transactions.length > 0" class="space-y-3">
                <div class="overflow-x-auto">
                  <table class="w-full text-sm">
                    <thead>
                      <tr class="border-b border-slate-200">
                        <th class="text-left py-2 px-2 font-medium text-slate-600">Date</th>
                        <th class="text-left py-2 px-2 font-medium text-slate-600">Type</th>
                        <th class="text-left py-2 px-2 font-medium text-slate-600">Description</th>
                        <th class="text-right py-2 px-2 font-medium text-slate-600">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="tx in transactions" :key="tx.id" class="border-b border-slate-100 last:border-0">
                        <td class="py-2 px-2 text-slate-600 text-xs">
                          {{ formatDate(tx.created_at) }}
                        </td>
                        <td class="py-2 px-2">
                          <badge :variant="getTransactionBadgeVariant(tx.type)">
                            {{ tx.type }}
                          </badge>
                        </td>
                        <td class="py-2 px-2 text-slate-700 max-w-[200px] truncate" :title="tx.description">
                          {{ tx.description || '-' }}
                        </td>
                        <td class="py-2 px-2 text-right font-medium" :class="['credit', 'reward', 'sale', 'refund'].includes(tx.type?.toLowerCase()) ? 'text-emerald-600' : 'text-slate-900'">
                          {{ formatAmount(tx.amount, tx.type) }}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div v-if="hasMorePages" class="text-center pt-2">
                  <button
                    type="button"
                    class="text-sm text-slate-600 hover:text-slate-900"
                    @click="loadMoreTransactions"
                  >
                    Load more...
                  </button>
                </div>
              </div>

              <p v-else class="text-sm text-slate-500 text-center py-4">
                No transactions yet.
              </p>
            </div>

            <!-- Quick Stats -->
            <div v-if="summary" class="grid gap-4 lg:grid-cols-3">
              <div class="rounded-2xl border border-slate-200 bg-white/70 p-4 text-center">
                <div class="text-2xl font-bold text-slate-900">{{ summary.total_transactions || 0 }}</div>
                <div class="text-sm text-slate-600">Total Transactions</div>
              </div>
              <div class="rounded-2xl border border-slate-200 bg-white/70 p-4 text-center">
                <div class="text-2xl font-bold text-emerald-600">{{ summary.total_credits || 0 }}</div>
                <div class="text-sm text-slate-600">Credits Received</div>
              </div>
              <div class="rounded-2xl border border-slate-200 bg-white/70 p-4 text-center">
                <div class="text-2xl font-bold text-slate-900">{{ summary.total_debits || 0 }}</div>
                <div class="text-sm text-slate-600">Purchases Made</div>
              </div>
            </div>
          </div>
        </section>
      </div>
    `
  };

  // Register globally
  global.WalletTab = WalletTab;

})(typeof window !== 'undefined' ? window : this);
