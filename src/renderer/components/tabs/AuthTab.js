/**
 * AuthTab Component
 * Magic link authentication with polling-based verification
 */

(function(global) {
  'use strict';

  const AuthTab = {
    name: 'AuthTab',
    components: {
      'progress-bar': global.ProgressBar,
      'badge': global.Badge
    },
    emits: ['show-toast', 'auth-status-changed'],
    data() {
      return {
        // Auth state: 'logged_out', 'requesting', 'polling', 'logged_in'
        authState: 'logged_out',
        email: '',
        fullName: '',
        sessionToken: null,
        user: null,
        subscription: null,
        pollingProgress: 0,
        pollingStartTime: null,
        pollingTimer: null,
        error: null
      };
    },
    computed: {
      subscriptionBadgeVariant() {
        if (!this.subscription?.tier) return 'default';
        const variants = {
          free: 'default',
          pro: 'info',
          enterprise: 'success'
        };
        return variants[this.subscription.tier] || 'default';
      },
      pollingTimeRemaining() {
        if (!this.pollingStartTime) return 15;
        const elapsed = (Date.now() - this.pollingStartTime) / 1000 / 60;
        return Math.max(0, Math.ceil(15 - elapsed));
      }
    },
    async mounted() {
      await this.checkAuthStatus();
      this.setupEventListeners();
    },
    beforeUnmount() {
      this.removeEventListeners();
      this.clearPollingTimer();
    },
    methods: {
      async checkAuthStatus() {
        try {
          const status = await window.electronAPI.getAuthStatus();
          if (status && status.isAuthenticated) {
            this.user = status.user;
            this.subscription = status.subscription;
            this.authState = 'logged_in';
            this.$emit('auth-status-changed', {
              isAuthenticated: true,
              user: this.user
            });
          }
        } catch (err) {
          console.error('Failed to check auth status:', err);
        }
      },

      setupEventListeners() {
        this.onPollingComplete = (event, data) => {
          this.clearPollingTimer();
          this.authState = 'logged_in';
          this.user = data.user;
          this.subscription = data.subscription;
          this.$emit('auth-status-changed', {
            isAuthenticated: true,
            user: this.user
          });
          this.$emit('show-toast', {
            type: 'success',
            message: 'Successfully logged in!'
          });
        };

        this.onPollingTimeout = () => {
          this.clearPollingTimer();
          this.authState = 'logged_out';
          this.error = 'Login link expired. Please request a new one.';
          this.$emit('show-toast', {
            type: 'error',
            message: 'Login link expired'
          });
        };

        this.onPollingError = (event, data) => {
          this.clearPollingTimer();
          this.authState = 'logged_out';
          this.error = data?.error || 'Authentication failed';
          this.$emit('show-toast', {
            type: 'error',
            message: 'Authentication failed'
          });
        };

        this.onPollingStatus = (event, data) => {
          this.pollingProgress = data.progress || 0;
        };

        window.electronAPI.onAuthPollingComplete(this.onPollingComplete);
        window.electronAPI.onAuthPollingTimeout(this.onPollingTimeout);
        window.electronAPI.onAuthPollingError(this.onPollingError);
        window.electronAPI.onAuthPollingStatus(this.onPollingStatus);
      },

      removeEventListeners() {
        if (this.onPollingComplete) {
          window.electronAPI.removeListener('auth-polling-complete', this.onPollingComplete);
        }
        if (this.onPollingTimeout) {
          window.electronAPI.removeListener('auth-polling-timeout', this.onPollingTimeout);
        }
        if (this.onPollingError) {
          window.electronAPI.removeListener('auth-polling-error', this.onPollingError);
        }
        if (this.onPollingStatus) {
          window.electronAPI.removeListener('auth-polling-status', this.onPollingStatus);
        }
      },

      clearPollingTimer() {
        if (this.pollingTimer) {
          clearInterval(this.pollingTimer);
          this.pollingTimer = null;
        }
      },

      async requestMagicLink() {
        if (!this.email) {
          this.error = 'Please enter your email address';
          return;
        }

        this.error = null;
        this.authState = 'requesting';

        try {
          const result = await window.electronAPI.requestMagicLink(this.email, this.fullName);

          if (result.success) {
            this.sessionToken = result.session_token;
            this.authState = 'polling';
            this.pollingStartTime = Date.now();
            this.pollingProgress = 0;

            // Start polling
            await window.electronAPI.startAuthPolling(this.sessionToken);

            // Update progress bar
            this.pollingTimer = setInterval(() => {
              const elapsed = Date.now() - this.pollingStartTime;
              const maxTime = 15 * 60 * 1000; // 15 minutes
              this.pollingProgress = Math.min(100, (elapsed / maxTime) * 100);
            }, 1000);

            this.$emit('show-toast', {
              type: 'success',
              message: 'Check your email for the login link!'
            });
          } else {
            this.error = result.error || 'Failed to send login link';
            this.authState = 'logged_out';
          }
        } catch (err) {
          this.error = err.message || 'Failed to request login link';
          this.authState = 'logged_out';
        }
      },

      async cancelPolling() {
        try {
          await window.electronAPI.stopAuthPolling();
        } catch (err) {
          console.error('Failed to stop polling:', err);
        }
        this.clearPollingTimer();
        this.authState = 'logged_out';
        this.sessionToken = null;
        this.pollingStartTime = null;
        this.pollingProgress = 0;
      },

      async logout() {
        try {
          await window.electronAPI.logout();
          this.user = null;
          this.subscription = null;
          this.authState = 'logged_out';
          this.email = '';
          this.fullName = '';
          this.$emit('auth-status-changed', {
            isAuthenticated: false,
            user: null
          });
          this.$emit('show-toast', {
            type: 'success',
            message: 'Successfully logged out'
          });
        } catch (err) {
          this.$emit('show-toast', {
            type: 'error',
            message: 'Failed to logout'
          });
        }
      },

      async refreshUser() {
        try {
          const result = await window.electronAPI.refreshUser();
          if (result.success) {
            this.user = result.user;
            this.subscription = result.subscription;
          }
        } catch (err) {
          console.error('Failed to refresh user:', err);
        }
      }
    },
    template: `
      <div class="space-y-6">
        <section class="s-card p-6">
          <div class="mb-6">
            <h3 class="section-title">Account</h3>
            <p class="section-subtitle">Manage your IPTO account and subscription.</p>
          </div>

          <!-- Logged Out State -->
          <div v-if="authState === 'logged_out'" class="max-w-md mx-auto">
            <div class="rounded-2xl border border-slate-200 bg-white/70 p-6 space-y-4">
              <h4 class="text-lg font-semibold text-slate-900 text-center">Sign in to IPTO</h4>
              <p class="text-sm text-slate-600 text-center">
                Enter your email to receive a magic login link.
              </p>

              <div v-if="error" class="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700">
                {{ error }}
              </div>

              <div class="space-y-3">
                <div>
                  <label class="block text-sm font-medium text-slate-700 mb-1">Email</label>
                  <input
                    v-model="email"
                    type="email"
                    placeholder="you@example.com"
                    class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                    @keyup.enter="requestMagicLink"
                  />
                </div>
                <div>
                  <label class="block text-sm font-medium text-slate-700 mb-1">Full Name (optional)</label>
                  <input
                    v-model="fullName"
                    type="text"
                    placeholder="Your name"
                    class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                    @keyup.enter="requestMagicLink"
                  />
                </div>
              </div>

              <button
                type="button"
                class="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:ring-offset-2"
                @click="requestMagicLink"
              >
                Send Login Link
              </button>
            </div>
          </div>

          <!-- Requesting State -->
          <div v-else-if="authState === 'requesting'" class="max-w-md mx-auto">
            <div class="rounded-2xl border border-slate-200 bg-white/70 p-6 text-center space-y-4">
              <div class="animate-spin h-8 w-8 border-2 border-slate-900 border-t-transparent rounded-full mx-auto"></div>
              <p class="text-sm text-slate-600">Sending login link...</p>
            </div>
          </div>

          <!-- Polling State -->
          <div v-else-if="authState === 'polling'" class="max-w-md mx-auto">
            <div class="rounded-2xl border border-slate-200 bg-white/70 p-6 space-y-4">
              <div class="text-center space-y-2">
                <div class="text-3xl">📧</div>
                <h4 class="text-lg font-semibold text-slate-900">Check your email</h4>
                <p class="text-sm text-slate-600">
                  We sent a login link to <strong>{{ email }}</strong>
                </p>
              </div>

              <div class="space-y-2">
                <div class="flex justify-between text-xs text-slate-500">
                  <span>Waiting for verification</span>
                  <span>{{ pollingTimeRemaining }} min remaining</span>
                </div>
                <progress-bar :value="pollingProgress" variant="default" size="sm" />
              </div>

              <p class="text-xs text-slate-500 text-center">
                Click the link in your email to complete sign in. This page will update automatically.
              </p>

              <button
                type="button"
                class="w-full rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:border-slate-400 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-500"
                @click="cancelPolling"
              >
                Cancel
              </button>
            </div>
          </div>

          <!-- Logged In State -->
          <div v-else-if="authState === 'logged_in'" class="space-y-6">
            <div class="grid gap-6 lg:grid-cols-2">
              <!-- User Info -->
              <div class="rounded-2xl border border-slate-200 bg-white/70 p-6 space-y-4">
                <div class="flex items-center gap-4">
                  <div class="h-14 w-14 rounded-full bg-slate-200 flex items-center justify-center text-xl font-semibold text-slate-600">
                    {{ user?.email?.charAt(0)?.toUpperCase() || '?' }}
                  </div>
                  <div>
                    <h4 class="font-semibold text-slate-900">{{ user?.full_name || user?.email || 'User' }}</h4>
                    <p class="text-sm text-slate-500">{{ user?.email }}</p>
                  </div>
                </div>

                <dl class="space-y-2 text-sm">
                  <div class="flex justify-between items-center">
                    <dt class="text-slate-600">Subscription</dt>
                    <dd>
                      <badge :variant="subscriptionBadgeVariant">
                        {{ subscription?.tier || 'Free' }}
                      </badge>
                    </dd>
                  </div>
                  <div v-if="subscription?.current_period_end" class="flex justify-between">
                    <dt class="text-slate-600">Renews</dt>
                    <dd class="text-slate-900">{{ new Date(subscription.current_period_end).toLocaleDateString() }}</dd>
                  </div>
                  <div v-if="user?.created_at" class="flex justify-between">
                    <dt class="text-slate-600">Member since</dt>
                    <dd class="text-slate-900">{{ new Date(user.created_at).toLocaleDateString() }}</dd>
                  </div>
                </dl>

                <div class="flex gap-2 pt-2">
                  <button
                    type="button"
                    class="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-600 hover:border-slate-400 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-500"
                    @click="refreshUser"
                  >
                    Refresh
                  </button>
                  <button
                    type="button"
                    class="flex-1 rounded-lg border border-red-300 px-3 py-2 text-sm font-medium text-red-600 hover:border-red-400 hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-500"
                    @click="logout"
                  >
                    Logout
                  </button>
                </div>
              </div>

              <!-- Subscription Details -->
              <div class="rounded-2xl border border-slate-200 bg-white/70 p-6 space-y-4">
                <h4 class="font-semibold text-slate-900">Subscription Features</h4>

                <ul class="space-y-2 text-sm">
                  <li class="flex items-center gap-2">
                    <span class="text-emerald-500">✓</span>
                    <span class="text-slate-600">
                      {{ subscription?.tier === 'free' ? '100 files/month' : 'Unlimited files' }}
                    </span>
                  </li>
                  <li class="flex items-center gap-2">
                    <span :class="subscription?.tier !== 'free' ? 'text-emerald-500' : 'text-slate-300'">
                      {{ subscription?.tier !== 'free' ? '✓' : '✗' }}
                    </span>
                    <span class="text-slate-600">Cloud license sync</span>
                  </li>
                  <li class="flex items-center gap-2">
                    <span :class="subscription?.tier !== 'free' ? 'text-emerald-500' : 'text-slate-300'">
                      {{ subscription?.tier !== 'free' ? '✓' : '✗' }}
                    </span>
                    <span class="text-slate-600">Gold tier licenses</span>
                  </li>
                  <li class="flex items-center gap-2">
                    <span :class="subscription?.tier === 'enterprise' ? 'text-emerald-500' : 'text-slate-300'">
                      {{ subscription?.tier === 'enterprise' ? '✓' : '✗' }}
                    </span>
                    <span class="text-slate-600">Platinum tier licenses</span>
                  </li>
                  <li class="flex items-center gap-2">
                    <span :class="subscription?.tier === 'enterprise' ? 'text-emerald-500' : 'text-slate-300'">
                      {{ subscription?.tier === 'enterprise' ? '✓' : '✗' }}
                    </span>
                    <span class="text-slate-600">70% revenue share</span>
                  </li>
                </ul>

                <div v-if="subscription?.tier === 'free'" class="pt-2">
                  <button
                    type="button"
                    class="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:ring-offset-2"
                    @click="$emit('show-toast', { type: 'info', message: 'Upgrade feature coming soon!' })"
                  >
                    Upgrade to Pro
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    `
  };

  // Register globally
  global.AuthTab = AuthTab;

})(typeof window !== 'undefined' ? window : this);
