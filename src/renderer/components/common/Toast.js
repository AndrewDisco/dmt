/**
<<<<<<< HEAD
 * Toast - Toast notification component
 *
 * Props:
 * - message: String - Toast message
 * - show: Boolean - Controls visibility
 * - duration: Number - Auto-hide duration in ms (default: 3000, 0 = no auto-hide)
 * - variant: String - 'default' | 'success' | 'warning' | 'error' (default: 'default')
 *
 * Events:
 * - close: Emitted when toast is closed
 */
const Toast = {
  name: 'Toast',
  props: {
    message: {
      type: String,
      default: ''
    },
    show: {
      type: Boolean,
      default: false
    },
    duration: {
      type: Number,
      default: 3000
    },
    variant: {
      type: String,
      default: 'default',
      validator: (value) => ['default', 'success', 'warning', 'error'].includes(value)
    }
  },
  emits: ['close'],
  data() {
    return {
      timeoutId: null
    };
  },
  template: `
    <teleport to="body">
      <transition name="toast">
        <div
          v-if="show && message"
          class="fixed bottom-6 right-6 z-50"
        >
          <div :class="toastClasses">
            <span class="mr-2">{{ icon }}</span>
            <span>{{ message }}</span>
            <button
              type="button"
              class="ml-3 opacity-70 hover:opacity-100 transition-opacity"
              @click="$emit('close')"
              aria-label="Dismiss"
            >
              &#10005;
=======
 * Toast Component
 * Notification message that appears briefly
 */

(function(global) {
  'use strict';

  const Toast = {
    name: 'Toast',
    props: {
      message: {
        type: String,
        default: ''
      },
      variant: {
        type: String,
        default: 'default',
        validator: v => ['default', 'success', 'warning', 'error', 'info'].includes(v)
      },
      position: {
        type: String,
        default: 'bottom-right',
        validator: v => ['top-left', 'top-right', 'top-center', 'bottom-left', 'bottom-right', 'bottom-center'].includes(v)
      },
      duration: {
        type: Number,
        default: 3000
      },
      dismissible: {
        type: Boolean,
        default: true
      }
    },
    emits: ['dismiss'],
    data() {
      return {
        visible: false,
        timer: null
      };
    },
    computed: {
      positionClasses() {
        const positions = {
          'top-left': 'top-6 left-6',
          'top-right': 'top-6 right-6',
          'top-center': 'top-6 left-1/2 -translate-x-1/2',
          'bottom-left': 'bottom-6 left-6',
          'bottom-right': 'bottom-6 right-6',
          'bottom-center': 'bottom-6 left-1/2 -translate-x-1/2'
        };
        return `fixed z-50 ${positions[this.position]}`;
      },
      toastClasses() {
        const base = 'flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium shadow-xl';

        const variants = {
          default: 'bg-slate-900 text-white',
          success: 'bg-emerald-600 text-white',
          warning: 'bg-amber-500 text-white',
          error: 'bg-rose-600 text-white',
          info: 'bg-blue-600 text-white'
        };

        return `${base} ${variants[this.variant]}`;
      },
      icon() {
        const icons = {
          default: null,
          success: '✓',
          warning: '⚠',
          error: '✕',
          info: 'ℹ'
        };
        return icons[this.variant];
      }
    },
    watch: {
      message: {
        immediate: true,
        handler(val) {
          if (val) {
            this.show();
          }
        }
      }
    },
    methods: {
      show() {
        this.visible = true;
        this.startTimer();
      },
      hide() {
        this.visible = false;
        this.$emit('dismiss');
      },
      startTimer() {
        this.clearTimer();
        if (this.duration > 0) {
          this.timer = setTimeout(() => {
            this.hide();
          }, this.duration);
        }
      },
      clearTimer() {
        if (this.timer) {
          clearTimeout(this.timer);
          this.timer = null;
        }
      }
    },
    beforeUnmount() {
      this.clearTimer();
    },
    template: `
      <transition
        enter-active-class="transition duration-200 ease-out"
        enter-from-class="opacity-0 translate-y-2"
        enter-to-class="opacity-100 translate-y-0"
        leave-active-class="transition duration-150 ease-in"
        leave-from-class="opacity-100 translate-y-0"
        leave-to-class="opacity-0 translate-y-2"
      >
        <div
          v-if="visible && message"
          :class="positionClasses"
          role="alert"
          aria-live="polite"
        >
          <div
            :class="toastClasses"
            @mouseenter="clearTimer"
            @mouseleave="startTimer"
          >
            <span v-if="icon" class="text-lg" aria-hidden="true">{{ icon }}</span>
            <span>{{ message }}</span>
            <button
              v-if="dismissible"
              type="button"
              class="ml-2 -mr-1 opacity-70 hover:opacity-100 focus:outline-none"
              @click="hide"
              aria-label="Dismiss"
            >
              <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
            </button>
          </div>
        </div>
      </transition>
<<<<<<< HEAD
    </teleport>
  `,
  computed: {
    toastClasses() {
      const base = 'flex items-center rounded-2xl px-4 py-3 text-sm font-medium shadow-xl';
      const variants = {
        default: 'bg-slate-900 text-white',
        success: 'bg-emerald-600 text-white',
        warning: 'bg-amber-500 text-white',
        error: 'bg-rose-600 text-white'
      };
      return `${base} ${variants[this.variant]}`;
    },
    icon() {
      const icons = {
        default: '',
        success: '&#10003;',
        warning: '&#9888;',
        error: '&#10007;'
      };
      return icons[this.variant];
    }
  },
  watch: {
    show: {
      immediate: true,
      handler(newVal) {
        if (newVal && this.duration > 0) {
          this.startAutoHide();
        } else {
          this.clearAutoHide();
        }
      }
    }
  },
  methods: {
    startAutoHide() {
      this.clearAutoHide();
      this.timeoutId = setTimeout(() => {
        this.$emit('close');
      }, this.duration);
    },
    clearAutoHide() {
      if (this.timeoutId) {
        clearTimeout(this.timeoutId);
        this.timeoutId = null;
      }
    }
  },
  beforeUnmount() {
    this.clearAutoHide();
  }
};

// Export for global registration
if (typeof window !== 'undefined') {
  window.Toast = Toast;
}
=======
    `
  };

  // Register globally
  global.Toast = Toast;

})(typeof window !== 'undefined' ? window : this);
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
