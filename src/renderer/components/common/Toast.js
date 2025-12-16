/**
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
            </button>
          </div>
        </div>
      </transition>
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
