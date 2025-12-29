/**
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
