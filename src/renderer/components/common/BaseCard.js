/**
<<<<<<< HEAD
 * BaseCard - Reusable card component
 *
 * Props:
 * - variant: String - 'default' | 'dark' (default: 'default')
 * - padding: String - 'none' | 'sm' | 'md' | 'lg' (default: 'md')
 *
 * Slots:
 * - header: Card header content
 * - default: Card body content
 * - footer: Card footer content
 */
const BaseCard = {
  name: 'BaseCard',
  props: {
    variant: {
      type: String,
      default: 'default',
      validator: (value) => ['default', 'dark'].includes(value)
    },
    padding: {
      type: String,
      default: 'md',
      validator: (value) => ['none', 'sm', 'md', 'lg'].includes(value)
    }
  },
  template: `
    <div :class="cardClasses">
      <div v-if="$slots.header" class="border-b border-slate-200/80 pb-4 mb-4">
        <slot name="header"></slot>
      </div>
      <slot></slot>
      <div v-if="$slots.footer" class="border-t border-slate-200/80 pt-4 mt-4">
        <slot name="footer"></slot>
      </div>
    </div>
  `,
  computed: {
    cardClasses() {
      const base = 'rounded-2xl border shadow-sm backdrop-blur';
      const variants = {
        default: 'border-slate-200/70 bg-white/80',
        dark: 'border-slate-900/70 bg-slate-900 text-white'
      };
      const paddings = {
        none: '',
        sm: 'p-3',
        md: 'p-4',
        lg: 'p-6'
      };
      return `${base} ${variants[this.variant]} ${paddings[this.padding]}`;
    }
  }
};

// Export for global registration
if (typeof window !== 'undefined') {
  window.BaseCard = BaseCard;
}
=======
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
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
