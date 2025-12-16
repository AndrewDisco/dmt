/**
 * ProgressBar - Progress indicator component
 *
 * Props:
 * - value: Number - Current value (0-100)
 * - variant: String - 'default' | 'primary' | 'success' | 'warning' | 'info' (default: 'default')
 * - size: String - 'sm' | 'md' (default: 'sm')
 * - showLabel: Boolean - Show percentage label
 */
const ProgressBar = {
  name: 'ProgressBar',
  props: {
    value: {
      type: Number,
      default: 0,
      validator: (value) => value >= 0 && value <= 100
    },
    variant: {
      type: String,
      default: 'default',
      validator: (value) => ['default', 'primary', 'success', 'warning', 'info'].includes(value)
    },
    size: {
      type: String,
      default: 'sm',
      validator: (value) => ['sm', 'md'].includes(value)
    },
    showLabel: {
      type: Boolean,
      default: false
    }
  },
  template: `
    <div>
      <div v-if="showLabel" class="flex justify-between text-xs text-slate-500 mb-1">
        <slot name="label"></slot>
        <span>{{ Math.round(value) }}%</span>
      </div>
      <div :class="containerClasses">
        <div
          :class="barClasses"
          :style="{ width: value + '%' }"
        ></div>
      </div>
    </div>
  `,
  computed: {
    containerClasses() {
      const base = 'w-full overflow-hidden rounded-full bg-slate-200';
      const sizes = {
        sm: 'h-2',
        md: 'h-3'
      };
      return `${base} ${sizes[this.size]}`;
    },
    barClasses() {
      const base = 'h-full transition-all duration-300';
      const variants = {
        default: 'bg-slate-900',
        primary: 'bg-violet-500',
        success: 'bg-emerald-500',
        warning: 'bg-amber-500',
        info: 'bg-sky-500'
      };
      return `${base} ${variants[this.variant]}`;
    }
  }
};

// Export for global registration
if (typeof window !== 'undefined') {
  window.ProgressBar = ProgressBar;
}
