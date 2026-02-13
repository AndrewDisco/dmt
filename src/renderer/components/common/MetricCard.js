/**
 * MetricCard Component
 * Display a single metric with label and value
 */

(function(global) {
  'use strict';

  const MetricCard = {
    name: 'MetricCard',
    props: {
      label: {
        type: String,
        required: true
      },
      value: {
        type: [String, Number],
        required: true
      },
      prefix: {
        type: String,
        default: ''
      },
      suffix: {
        type: String,
        default: ''
      },
      variant: {
        type: String,
        default: 'dark',
        validator: v => ['dark', 'light', 'accent'].includes(v)
      },
      trend: {
        type: String,
        default: null,
        validator: v => v === null || ['up', 'down', 'neutral'].includes(v)
      },
      trendValue: {
        type: String,
        default: ''
      }
    },
    computed: {
      cardClasses() {
        const base = 'rounded-2xl p-4 text-center';
        const variants = {
          dark: 'bg-slate-900 text-white',
          light: 'bg-white border border-slate-200',
          accent: 'bg-gradient-to-br from-violet-500 to-purple-600 text-white'
        };
        return `${base} ${variants[this.variant]}`;
      },
      labelClasses() {
        const variants = {
          dark: 'text-white/60',
          light: 'text-slate-500',
          accent: 'text-white/80'
        };
        return `text-xs uppercase tracking-wide ${variants[this.variant]}`;
      },
      valueClasses() {
        const variants = {
          dark: 'text-white',
          light: 'text-slate-900',
          accent: 'text-white'
        };
        return `text-2xl font-semibold ${variants[this.variant]}`;
      },
      trendClasses() {
        if (!this.trend) return '';
        const trends = {
          up: 'text-emerald-500',
          down: 'text-rose-500',
          neutral: 'text-slate-400'
        };
        return trends[this.trend];
      },
      trendIcon() {
        if (!this.trend) return '';
        const icons = {
          up: '↑',
          down: '↓',
          neutral: '→'
        };
        return icons[this.trend];
      }
    },
    template: `
      <div :class="cardClasses">
        <div class="space-y-1">
          <p :class="labelClasses">{{ label }}</p>
          <p :class="valueClasses">
            <span v-if="prefix">{{ prefix }}</span>{{ value }}<span v-if="suffix">{{ suffix }}</span>
          </p>
          <p v-if="trend && trendValue" :class="['text-xs font-medium', trendClasses]">
            <span aria-hidden="true">{{ trendIcon }}</span>
            {{ trendValue }}
          </p>
        </div>
      </div>
    `
  };

  // Register globally
  global.MetricCard = MetricCard;

})(typeof window !== 'undefined' ? window : this);
