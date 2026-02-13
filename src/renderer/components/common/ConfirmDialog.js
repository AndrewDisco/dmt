/**
<<<<<<< HEAD
 * ConfirmDialog - Confirmation dialog for destructive actions
 *
 * Props:
 * - show: Boolean - Controls visibility
 * - title: String - Dialog title
 * - message: String - Confirmation message
 * - confirmText: String - Confirm button text (default: 'Confirm')
 * - cancelText: String - Cancel button text (default: 'Cancel')
 * - variant: String - 'danger' | 'warning' | 'default' (default: 'danger')
 *
 * Events:
 * - confirm: Emitted when user confirms
 * - cancel: Emitted when user cancels
 */
const ConfirmDialog = {
  name: 'ConfirmDialog',
  props: {
    show: {
      type: Boolean,
      default: false
    },
    title: {
      type: String,
      default: 'Confirm Action'
    },
    message: {
      type: String,
      default: 'Are you sure you want to proceed?'
    },
    confirmText: {
      type: String,
      default: 'Confirm'
    },
    cancelText: {
      type: String,
      default: 'Cancel'
    },
    variant: {
      type: String,
      default: 'danger',
      validator: (value) => ['danger', 'warning', 'default'].includes(value)
    }
  },
  emits: ['confirm', 'cancel'],
  template: `
    <teleport to="body">
      <transition name="modal">
        <div
          v-if="show"
          class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm"
          role="alertdialog"
          aria-modal="true"
          :aria-labelledby="'confirm-title-' + _uid"
          :aria-describedby="'confirm-desc-' + _uid"
          @click.self="$emit('cancel')"
          @keydown.escape="$emit('cancel')"
        >
          <div
            ref="dialogContent"
            class="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl"
            @click.stop
          >
            <!-- Icon -->
            <div class="flex justify-center mb-4">
              <div
                class="flex h-12 w-12 items-center justify-center rounded-full"
                :class="iconBgClass"
              >
                <span class="text-2xl" :class="iconClass" v-html="iconHtml"></span>
              </div>
            </div>

            <!-- Title -->
            <h3
              :id="'confirm-title-' + _uid"
              class="text-lg font-semibold text-slate-900 text-center"
            >
              {{ title }}
            </h3>

            <!-- Message -->
            <p
              :id="'confirm-desc-' + _uid"
              class="mt-2 text-sm text-slate-600 text-center"
            >
              {{ message }}
            </p>

            <!-- Actions -->
            <div class="mt-6 flex justify-center gap-3">
              <button
                type="button"
                class="inline-flex items-center justify-center rounded-full border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-500 focus:ring-offset-2"
                @click="$emit('cancel')"
              >
                {{ cancelText }}
              </button>
              <button
                ref="confirmButton"
                type="button"
                class="inline-flex items-center justify-center rounded-full px-5 py-2.5 text-sm font-medium text-white transition focus:outline-none focus:ring-2 focus:ring-offset-2"
                :class="confirmButtonClass"
                @click="$emit('confirm')"
              >
                {{ confirmText }}
              </button>
            </div>
          </div>
        </div>
      </transition>
    </teleport>
  `,
  computed: {
    iconBgClass() {
      const classes = {
        danger: 'bg-rose-100',
        warning: 'bg-amber-100',
        default: 'bg-slate-100'
      };
      return classes[this.variant];
    },
    iconClass() {
      const classes = {
        danger: 'text-rose-600',
        warning: 'text-amber-600',
        default: 'text-slate-600'
      };
      return classes[this.variant];
    },
    iconHtml() {
      const icons = {
        danger: '&#9888;',  // Warning triangle
        warning: '&#10067;', // Question mark
        default: '&#8505;'  // Info icon
      };
      return icons[this.variant];
    },
    confirmButtonClass() {
      const classes = {
        danger: 'bg-rose-600 hover:bg-rose-700 focus:ring-rose-500',
        warning: 'bg-amber-600 hover:bg-amber-700 focus:ring-amber-500',
        default: 'bg-slate-900 hover:bg-slate-800 focus:ring-slate-500'
      };
      return classes[this.variant];
    }
  },
  watch: {
    show(newVal) {
      if (newVal) {
        this.$nextTick(() => {
          // Focus the confirm button when dialog opens
          if (this.$refs.confirmButton) {
            this.$refs.confirmButton.focus();
          }
        });
      }
    }
  }
};

// Export for global registration
if (typeof window !== 'undefined') {
  window.ConfirmDialog = ConfirmDialog;
}
=======
 * ConfirmDialog Component
 * Confirmation dialog for destructive actions
 */

(function(global) {
  'use strict';

  const ConfirmDialog = {
    name: 'ConfirmDialog',
    props: {
      show: {
        type: Boolean,
        default: false
      },
      title: {
        type: String,
        default: 'Confirm Action'
      },
      message: {
        type: String,
        default: 'Are you sure you want to proceed?'
      },
      confirmText: {
        type: String,
        default: 'Confirm'
      },
      cancelText: {
        type: String,
        default: 'Cancel'
      },
      variant: {
        type: String,
        default: 'danger',
        validator: v => ['danger', 'warning', 'info'].includes(v)
      },
      loading: {
        type: Boolean,
        default: false
      }
    },
    emits: ['confirm', 'cancel'],
    computed: {
      iconClasses() {
        const variants = {
          danger: 'text-rose-600 bg-rose-100',
          warning: 'text-amber-600 bg-amber-100',
          info: 'text-blue-600 bg-blue-100'
        };
        return `h-12 w-12 rounded-full flex items-center justify-center ${variants[this.variant]}`;
      },
      confirmButtonClasses() {
        const base = 'rounded-full px-4 py-2 text-sm font-medium shadow transition focus:outline-none focus:ring-2 focus:ring-offset-2';
        const variants = {
          danger: 'bg-rose-600 text-white hover:bg-rose-700 focus:ring-rose-600',
          warning: 'bg-amber-600 text-white hover:bg-amber-700 focus:ring-amber-600',
          info: 'bg-blue-600 text-white hover:bg-blue-700 focus:ring-blue-600'
        };
        return `${base} ${variants[this.variant]}`;
      },
      icon() {
        const icons = {
          danger: `<svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>`,
          warning: `<svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>`,
          info: `<svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>`
        };
        return icons[this.variant];
      }
    },
    watch: {
      show(val) {
        if (val) {
          document.body.style.overflow = 'hidden';
        } else {
          document.body.style.overflow = '';
        }
      }
    },
    mounted() {
      document.addEventListener('keydown', this.handleKeydown);
    },
    beforeUnmount() {
      document.removeEventListener('keydown', this.handleKeydown);
      document.body.style.overflow = '';
    },
    methods: {
      handleKeydown(e) {
        if (!this.show) return;
        if (e.key === 'Escape') {
          this.$emit('cancel');
        }
      }
    },
    template: `
      <teleport to="body">
        <transition
          enter-active-class="transition duration-200 ease-out"
          enter-from-class="opacity-0"
          enter-to-class="opacity-100"
          leave-active-class="transition duration-150 ease-in"
          leave-from-class="opacity-100"
          leave-to-class="opacity-0"
        >
          <div
            v-if="show"
            class="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            aria-describedby="confirm-message"
          >
            <!-- Backdrop -->
            <div
              class="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
              @click="$emit('cancel')"
              aria-hidden="true"
            ></div>

            <!-- Dialog -->
            <div class="relative w-full max-w-md rounded-3xl bg-white p-6 shadow-xl">
              <div class="text-center">
                <!-- Icon -->
                <div :class="iconClasses" class="mx-auto mb-4" v-html="icon"></div>

                <!-- Title -->
                <h3 id="confirm-title" class="text-lg font-semibold text-slate-900 mb-2">
                  {{ title }}
                </h3>

                <!-- Message -->
                <p id="confirm-message" class="text-sm text-slate-600 mb-6">
                  {{ message }}
                </p>

                <!-- Actions -->
                <div class="flex justify-center gap-3">
                  <button
                    type="button"
                    class="rounded-full border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:border-slate-400 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-500 focus:ring-offset-2"
                    @click="$emit('cancel')"
                    :disabled="loading"
                  >
                    {{ cancelText }}
                  </button>
                  <button
                    type="button"
                    :class="confirmButtonClasses"
                    @click="$emit('confirm')"
                    :disabled="loading"
                  >
                    <span v-if="loading" class="animate-spin h-4 w-4 border-2 border-current border-t-transparent rounded-full mr-2"></span>
                    {{ confirmText }}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </transition>
      </teleport>
    `
  };

  // Register globally
  global.ConfirmDialog = ConfirmDialog;

})(typeof window !== 'undefined' ? window : this);
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
