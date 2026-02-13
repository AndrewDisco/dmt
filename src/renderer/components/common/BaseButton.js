/**
<<<<<<< HEAD
 * BaseButton - Reusable button component
 *
 * Props:
 * - variant: String - 'primary' | 'secondary' | 'ghost' | 'danger' | 'success' (default: 'primary')
 * - size: String - 'sm' | 'md' | 'lg' (default: 'md')
 * - rounded: String - 'md' | 'full' (default: 'full')
 * - disabled: Boolean
 * - loading: Boolean
 *
 * Events:
 * - click: Emitted on button click (if not disabled/loading)
 */
const BaseButton = {
  name: 'BaseButton',
  props: {
    variant: {
      type: String,
      default: 'primary',
      validator: (value) => ['primary', 'secondary', 'ghost', 'danger', 'success'].includes(value)
    },
    size: {
      type: String,
      default: 'md',
      validator: (value) => ['sm', 'md', 'lg'].includes(value)
    },
    rounded: {
      type: String,
      default: 'full',
      validator: (value) => ['md', 'full'].includes(value)
    },
    disabled: {
      type: Boolean,
      default: false
    },
    loading: {
      type: Boolean,
      default: false
    },
    ariaLabel: {
      type: String,
      default: ''
    }
  },
  emits: ['click'],
  template: `
    <button
      type="button"
      :class="buttonClasses"
      :disabled="disabled || loading"
      :aria-label="ariaLabel || undefined"
      :aria-busy="loading"
      :aria-disabled="disabled || loading"
      @click="handleClick"
    >
      <span v-if="loading" class="inline-block animate-spin mr-2" aria-hidden="true">&#8635;</span>
      <span v-if="loading" class="sr-only">Loading...</span>
      <slot></slot>
    </button>
  `,
  computed: {
    buttonClasses() {
      const base = 'inline-flex items-center justify-center font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2';

      const variants = {
        primary: 'bg-slate-900 text-white shadow hover:bg-slate-800 focus:ring-slate-900',
        secondary: 'border border-slate-300 text-slate-600 hover:border-slate-400 hover:text-slate-900 focus:ring-slate-500',
        ghost: 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus:ring-slate-500',
        danger: 'bg-rose-500 text-white shadow hover:bg-rose-600 focus:ring-rose-500',
        success: 'bg-emerald-500 text-white shadow hover:bg-emerald-600 focus:ring-emerald-500'
      };

      const sizes = {
        sm: 'px-3 py-1.5 text-xs',
        md: 'px-4 py-2 text-sm',
        lg: 'px-5 py-2.5 text-base'
      };

      const roundeds = {
        md: 'rounded-lg',
        full: 'rounded-full'
      };

      const disabled = this.disabled || this.loading ? 'opacity-50 cursor-not-allowed' : '';

      return `${base} ${variants[this.variant]} ${sizes[this.size]} ${roundeds[this.rounded]} ${disabled}`;
    }
  },
  methods: {
    handleClick(event) {
      if (!this.disabled && !this.loading) {
        this.$emit('click', event);
      }
    }
  }
};

// Export for global registration
if (typeof window !== 'undefined') {
  window.BaseButton = BaseButton;
}
=======
 * BaseButton Component
 * Reusable button with variants and states
 */

(function(global) {
  'use strict';

  const BaseButton = {
    name: 'BaseButton',
    props: {
      variant: {
        type: String,
        default: 'primary',
        validator: v => ['primary', 'secondary', 'danger', 'ghost', 'link'].includes(v)
      },
      size: {
        type: String,
        default: 'md',
        validator: v => ['sm', 'md', 'lg'].includes(v)
      },
      disabled: {
        type: Boolean,
        default: false
      },
      loading: {
        type: Boolean,
        default: false
      },
      fullWidth: {
        type: Boolean,
        default: false
      },
      rounded: {
        type: String,
        default: 'full',
        validator: v => ['none', 'sm', 'md', 'lg', 'full'].includes(v)
      }
    },
    computed: {
      buttonClasses() {
        const base = 'inline-flex items-center justify-center gap-2 font-medium transition focus:outline-none focus:ring-2 focus:ring-offset-2';

        const variants = {
          primary: 'bg-slate-900 text-white shadow hover:bg-slate-800 focus:ring-slate-900',
          secondary: 'border border-slate-300 text-slate-600 hover:border-slate-400 hover:text-slate-900 focus:ring-slate-500',
          danger: 'bg-red-600 text-white shadow hover:bg-red-700 focus:ring-red-600',
          ghost: 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus:ring-slate-500',
          link: 'text-blue-600 hover:text-blue-800 underline-offset-2 hover:underline focus:ring-blue-500'
        };

        const sizes = {
          sm: 'px-3 py-1.5 text-xs',
          md: 'px-4 py-2 text-sm',
          lg: 'px-6 py-3 text-base'
        };

        const roundeds = {
          none: 'rounded-none',
          sm: 'rounded',
          md: 'rounded-lg',
          lg: 'rounded-xl',
          full: 'rounded-full'
        };

        const classes = [
          base,
          variants[this.variant],
          sizes[this.size],
          roundeds[this.rounded]
        ];

        if (this.fullWidth) classes.push('w-full');
        if (this.disabled || this.loading) classes.push('opacity-50 cursor-not-allowed');

        return classes.join(' ');
      }
    },
    template: `
      <button
        :class="buttonClasses"
        :disabled="disabled || loading"
        :aria-disabled="disabled || loading"
        :aria-busy="loading"
        @click="$emit('click', $event)"
      >
        <span v-if="loading" class="animate-spin h-4 w-4 border-2 border-current border-t-transparent rounded-full" aria-hidden="true"></span>
        <slot></slot>
      </button>
    `
  };

  // Register globally
  global.BaseButton = BaseButton;

})(typeof window !== 'undefined' ? window : this);
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
