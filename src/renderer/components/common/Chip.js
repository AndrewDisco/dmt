/**
 * Chip - Small info chip component
 *
 * Props:
 * - variant: String - 'default' | 'success' | 'info' (default: 'default')
 */
const Chip = {
  name: 'Chip',
  props: {
    variant: {
      type: String,
      default: 'default',
      validator: (value) => ['default', 'success', 'info'].includes(value)
    }
  },
  template: `
    <span :class="chipClasses">
      <slot></slot>
    </span>
  `,
  computed: {
    chipClasses() {
      const base = 'inline-flex items-center rounded-full px-3 py-1 text-xs font-medium';

      const variants = {
        default: 'bg-slate-900/5 text-slate-600',
        success: 'bg-emerald-50 text-emerald-600',
        info: 'bg-blue-50 text-blue-600'
      };

      return `${base} ${variants[this.variant]}`;
    }
  }
};

// Export for global registration
if (typeof window !== 'undefined') {
  window.Chip = Chip;
}
