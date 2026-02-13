/**
<<<<<<< HEAD
 * BaseModal - Reusable modal component with accessibility support
 *
 * Props:
 * - show: Boolean - Controls visibility
 * - title: String - Modal title
 * - subtitle: String - Optional subtitle
 * - size: String - 'sm' | 'md' | 'lg' | 'xl' (default: 'md')
 *
 * Slots:
 * - default: Modal body content
 * - footer: Modal footer content
 *
 * Events:
 * - close: Emitted when modal is closed
 *
 * Accessibility:
 * - Focus trap within modal
 * - Escape key closes modal
 * - aria-modal and role="dialog"
 * - Focus returns to trigger element on close
 */
const BaseModal = {
  name: 'BaseModal',
  props: {
    show: {
      type: Boolean,
      default: false
    },
    title: {
      type: String,
      default: ''
    },
    subtitle: {
      type: String,
      default: ''
    },
    size: {
      type: String,
      default: 'md',
      validator: (value) => ['sm', 'md', 'lg', 'xl'].includes(value)
    }
  },
  emits: ['close'],
  data() {
    return {
      previousActiveElement: null
    };
  },
  template: `
    <teleport to="body">
      <transition name="modal">
        <div
          v-if="show"
          class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          :aria-labelledby="title ? 'modal-title' : undefined"
          @click.self="handleClose"
          @keydown.escape="handleClose"
          @keydown.tab="handleTab"
        >
          <div
            ref="modalContent"
            class="w-full rounded-3xl bg-white p-6 shadow-xl"
            :class="sizeClass"
            @click.stop
          >
            <!-- Header -->
            <div class="flex items-start justify-between gap-3">
              <div>
                <h3
                  v-if="title"
                  id="modal-title"
                  class="text-lg font-semibold text-slate-900"
                >
                  {{ title }}
                </h3>
                <p v-if="subtitle" class="text-sm text-slate-500">{{ subtitle }}</p>
              </div>
              <button
                ref="closeButton"
                type="button"
                class="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 focus:outline-none focus:ring-2 focus:ring-slate-500"
                @click="handleClose"
                aria-label="Close dialog"
              >
                <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <!-- Body -->
            <div class="mt-4">
              <slot></slot>
            </div>

            <!-- Footer -->
            <div v-if="$slots.footer" class="mt-6 flex justify-end gap-2">
              <slot name="footer"></slot>
            </div>
          </div>
        </div>
      </transition>
    </teleport>
  `,
  computed: {
    sizeClass() {
      const sizes = {
        sm: 'max-w-sm',
        md: 'max-w-md',
        lg: 'max-w-lg',
        xl: 'max-w-xl'
      };
      return sizes[this.size] || sizes.md;
    }
  },
  watch: {
    show(newVal) {
      if (newVal) {
        // Store the previously focused element
        this.previousActiveElement = document.activeElement;
        // Focus the first focusable element in modal
        this.$nextTick(() => {
          this.focusFirstElement();
        });
        // Prevent body scroll
        document.body.style.overflow = 'hidden';
      } else {
        // Restore body scroll
        document.body.style.overflow = '';
        // Return focus to previous element
        if (this.previousActiveElement) {
          this.previousActiveElement.focus();
        }
      }
    }
  },
  methods: {
    handleClose() {
      this.$emit('close');
    },
    focusFirstElement() {
      const modal = this.$refs.modalContent;
      if (!modal) return;

      const focusableElements = modal.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      if (focusableElements.length > 0) {
        focusableElements[0].focus();
      }
    },
    handleTab(event) {
      // Focus trap implementation
      const modal = this.$refs.modalContent;
      if (!modal) return;

      const focusableElements = modal.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      if (event.shiftKey) {
        // Shift + Tab: if on first element, move to last
        if (document.activeElement === firstElement) {
          event.preventDefault();
          lastElement.focus();
        }
      } else {
        // Tab: if on last element, move to first
        if (document.activeElement === lastElement) {
          event.preventDefault();
          firstElement.focus();
        }
      }
    }
  },
  beforeUnmount() {
    // Cleanup
    document.body.style.overflow = '';
  }
};

// Export for global registration
if (typeof window !== 'undefined') {
  window.BaseModal = BaseModal;
}
=======
 * BaseModal Component
 * Accessible modal dialog with keyboard support
 */

(function(global) {
  'use strict';

  const BaseModal = {
    name: 'BaseModal',
    props: {
      show: {
        type: Boolean,
        default: false
      },
      title: {
        type: String,
        default: ''
      },
      size: {
        type: String,
        default: 'md',
        validator: v => ['sm', 'md', 'lg', 'xl', 'full'].includes(v)
      },
      closeOnBackdrop: {
        type: Boolean,
        default: true
      },
      closeOnEscape: {
        type: Boolean,
        default: true
      }
    },
    emits: ['close', 'confirm'],
    computed: {
      sizeClasses() {
        const sizes = {
          sm: 'max-w-sm',
          md: 'max-w-md',
          lg: 'max-w-lg',
          xl: 'max-w-xl',
          full: 'max-w-4xl'
        };
        return sizes[this.size];
      }
    },
    watch: {
      show(val) {
        if (val) {
          document.body.style.overflow = 'hidden';
          this.$nextTick(() => {
            this.$refs.modal?.focus();
          });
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
        if (e.key === 'Escape' && this.closeOnEscape) {
          this.$emit('close');
        }
      },
      handleBackdropClick() {
        if (this.closeOnBackdrop) {
          this.$emit('close');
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
            role="dialog"
            aria-modal="true"
            :aria-labelledby="title ? 'modal-title' : undefined"
          >
            <!-- Backdrop -->
            <div
              class="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
              @click="handleBackdropClick"
              aria-hidden="true"
            ></div>

            <!-- Modal content -->
            <div
              ref="modal"
              :class="['relative w-full rounded-3xl bg-white p-6 shadow-xl', sizeClasses]"
              tabindex="-1"
              @click.stop
            >
              <!-- Header -->
              <div v-if="title || $slots.header" class="flex items-start justify-between gap-3 mb-4">
                <slot name="header">
                  <h3 id="modal-title" class="text-lg font-semibold text-slate-900">{{ title }}</h3>
                </slot>
                <button
                  type="button"
                  class="flex-shrink-0 text-slate-400 hover:text-slate-600 focus:outline-none focus:ring-2 focus:ring-slate-500 rounded-full p-1"
                  @click="$emit('close')"
                  aria-label="Close modal"
                >
                  <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <!-- Body -->
              <div class="modal-body">
                <slot></slot>
              </div>

              <!-- Footer -->
              <div v-if="$slots.footer" class="mt-6 flex justify-end gap-2">
                <slot name="footer"></slot>
              </div>
            </div>
          </div>
        </transition>
      </teleport>
    `
  };

  // Register globally
  global.BaseModal = BaseModal;

})(typeof window !== 'undefined' ? window : this);
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
