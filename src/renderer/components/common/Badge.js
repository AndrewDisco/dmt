/**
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
