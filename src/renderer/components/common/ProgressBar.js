/**
 * ProgressBar Component
 * Animated progress indicator
 */

(function(global) {
  'use strict';

  const ProgressBar = {
    name: 'ProgressBar',
    props: {
      value: {
        type: Number,
        default: 0,
        validator: v => v >= 0 && v <= 100
      },
      variant: {
        type: String,
        default: 'default',
        validator: v => ['default', 'success', 'warning', 'danger', 'accent'].includes(v)
      },
      size: {
        type: String,
        default: 'md',
        validator: v => ['sm', 'md', 'lg'].includes(v)
      },
      showLabel: {
        type: Boolean,
        default: false
      },
      indeterminate: {
        type: Boolean,
        default: false
      },
      animated: {
        type: Boolean,
        default: true
      }
    },
    computed: {
      containerClasses() {
        const sizes = {
          sm: 'h-1',
          md: 'h-2',
          lg: 'h-3'
        };
        return `w-full overflow-hidden rounded-full bg-slate-200 ${sizes[this.size]}`;
      },
      barClasses() {
        const variants = {
          default: 'bg-slate-900',
          success: 'bg-emerald-500',
          warning: 'bg-amber-500',
          danger: 'bg-rose-500',
          accent: 'bg-violet-500'
        };

        let classes = `h-full rounded-full ${variants[this.variant]}`;

        if (this.animated && !this.indeterminate) {
          classes += ' transition-all duration-300 ease-out';
        }

        if (this.indeterminate) {
          classes += ' animate-indeterminate';
        }

        return classes;
      },
      barStyle() {
        if (this.indeterminate) {
          return { width: '30%' };
        }
        return { width: `${Math.min(100, Math.max(0, this.value))}%` };
      }
    },
    template: `
      <div>
        <div v-if="showLabel" class="flex justify-between text-xs text-slate-500 mb-1">
          <slot name="label"></slot>
          <span>{{ Math.round(value) }}%</span>
        </div>
        <div
          :class="containerClasses"
          role="progressbar"
          :aria-valuenow="indeterminate ? undefined : value"
          :aria-valuemin="0"
          :aria-valuemax="100"
          :aria-busy="indeterminate"
        >
          <div :class="barClasses" :style="barStyle"></div>
        </div>
      </div>
    `
  };

  // Register globally
  global.ProgressBar = ProgressBar;

})(typeof window !== 'undefined' ? window : this);
