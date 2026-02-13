/**
<<<<<<< HEAD
 * Badge - Status badge component
 *
 * Props:
 * - variant: String - 'default' | 'success' | 'warning' | 'danger' (default: 'default')
 * - size: String - 'sm' | 'md' (default: 'md')
 */
const Badge = {
  name: 'Badge',
  props: {
    variant: {
      type: String,
      default: 'default',
      validator: (value) => ['default', 'success', 'warning', 'danger'].includes(value)
    },
    size: {
      type: String,
      default: 'md',
      validator: (value) => ['sm', 'md'].includes(value)
    }
  },
  template: `
    <span :class="badgeClasses">
      <slot></slot>
    </span>
  `,
  computed: {
    badgeClasses() {
      const base = 'inline-flex items-center rounded-full font-semibold';

      const variants = {
        default: 'bg-slate-100 text-slate-600',
        success: 'bg-emerald-100 text-emerald-700',
        warning: 'bg-amber-100 text-amber-700',
        danger: 'bg-rose-100 text-rose-700'
      };

      const sizes = {
        sm: 'px-2 py-0.5 text-xs',
        md: 'px-2.5 py-1 text-xs'
      };

      return `${base} ${variants[this.variant]} ${sizes[this.size]}`;
    }
  }
};

// Export for global registration
if (typeof window !== 'undefined') {
  window.Badge = Badge;
}
=======
 * Badge Component
 * Small status indicator / label
 */

(function(global) {
  'use strict';

  const Badge = {
    name: 'Badge',
    props: {
      variant: {
        type: String,
        default: 'default',
        validator: v => ['default', 'success', 'warning', 'danger', 'info'].includes(v)
      },
      size: {
        type: String,
        default: 'md',
        validator: v => ['sm', 'md'].includes(v)
      },
      dot: {
        type: Boolean,
        default: false
      }
    },
    computed: {
      badgeClasses() {
        const base = 'inline-flex items-center gap-1.5 font-medium rounded-full';

        const variants = {
          default: 'bg-slate-100 text-slate-600',
          success: 'bg-emerald-50 text-emerald-600',
          warning: 'bg-amber-50 text-amber-600',
          danger: 'bg-rose-50 text-rose-600',
          info: 'bg-blue-50 text-blue-600'
        };

        const sizes = {
          sm: 'px-2 py-0.5 text-xs',
          md: 'px-2.5 py-1 text-xs'
        };

        return `${base} ${variants[this.variant]} ${sizes[this.size]}`;
      },
      dotClasses() {
        const variants = {
          default: 'bg-slate-400',
          success: 'bg-emerald-500',
          warning: 'bg-amber-500',
          danger: 'bg-rose-500',
          info: 'bg-blue-500'
        };
        return `w-1.5 h-1.5 rounded-full ${variants[this.variant]}`;
      }
    },
    template: `
      <span :class="badgeClasses">
        <span v-if="dot" :class="dotClasses" aria-hidden="true"></span>
        <slot></slot>
      </span>
    `
  };

  /**
   * Chip Component
   * Similar to Badge but with slightly different styling
   */
  const Chip = {
    name: 'Chip',
    props: {
      variant: {
        type: String,
        default: 'default',
        validator: v => ['default', 'primary', 'success', 'warning', 'danger'].includes(v)
      },
      removable: {
        type: Boolean,
        default: false
      }
    },
    emits: ['remove'],
    computed: {
      chipClasses() {
        const base = 'inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium';

        const variants = {
          default: 'bg-slate-50/80 text-slate-600',
          primary: 'bg-slate-900 text-white',
          success: 'bg-emerald-50 text-emerald-600',
          warning: 'bg-amber-50 text-amber-600',
          danger: 'bg-rose-50 text-rose-600'
        };

        return `${base} ${variants[this.variant]}`;
      }
    },
    template: `
      <span :class="chipClasses">
        <slot></slot>
        <button
          v-if="removable"
          type="button"
          class="ml-0.5 -mr-1 h-4 w-4 rounded-full hover:bg-black/10 inline-flex items-center justify-center"
          @click="$emit('remove')"
          aria-label="Remove"
        >
          <svg class="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </span>
    `
  };

  // Register globally
  global.Badge = Badge;
  global.Chip = Chip;

})(typeof window !== 'undefined' ? window : this);
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
