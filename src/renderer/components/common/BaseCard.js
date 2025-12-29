/**
 * BaseCard Component
 * Reusable card container with variants
 */

(function(global) {
  'use strict';

  const BaseCard = {
    name: 'BaseCard',
    props: {
      variant: {
        type: String,
        default: 'default',
        validator: v => ['default', 'dark', 'bordered', 'flat'].includes(v)
      },
      padding: {
        type: String,
        default: 'md',
        validator: v => ['none', 'sm', 'md', 'lg'].includes(v)
      },
      hoverable: {
        type: Boolean,
        default: false
      }
    },
    computed: {
      cardClasses() {
        const base = 'rounded-2xl transition-all';

        const variants = {
          default: 'border border-slate-200 bg-white/80 backdrop-blur-sm shadow-sm',
          dark: 'bg-slate-900 text-white shadow-lg',
          bordered: 'border-2 border-slate-200 bg-white',
          flat: 'bg-slate-50'
        };

        const paddings = {
          none: '',
          sm: 'p-3',
          md: 'p-4',
          lg: 'p-6'
        };

        const classes = [base, variants[this.variant], paddings[this.padding]];

        if (this.hoverable) {
          classes.push('hover:shadow-md hover:border-slate-300 cursor-pointer');
        }

        return classes.join(' ');
      }
    },
    template: `
      <div :class="cardClasses">
        <slot></slot>
      </div>
    `
  };

  // Register globally
  global.BaseCard = BaseCard;

})(typeof window !== 'undefined' ? window : this);
