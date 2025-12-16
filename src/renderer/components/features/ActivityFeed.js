/**
 * ActivityFeed - Activity log tab component
 *
 * Props:
 * - logs: Array - Array of log entries { id, time, type, message }
 *
 * Events:
 * - clear-logs: Request to clear logs
 */
const ActivityFeed = {
  name: 'ActivityFeed',
  props: {
    logs: {
      type: Array,
      default: () => []
    }
  },
  emits: ['clear-logs'],
  template: `
    <div class="space-y-6">
      <section class="s-card p-6 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 class="section-title">Activity feed</h3>
            <p class="section-subtitle">Latest events from the orchestrator.</p>
          </div>
          <base-button
            variant="secondary"
            size="sm"
            aria-label="Clear all activity logs"
            @click="$emit('clear-logs')"
          >
            Clear log
          </base-button>
        </div>

        <div class="max-h-[460px] overflow-y-auto space-y-3 pr-2 scrollbar-thin scrollbar-thumb-slate-300">
          <!-- Empty State -->
          <div
            v-if="!logs.length"
            class="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center text-sm text-slate-600"
          >
            Everything is quiet for now. New activity will appear here.
          </div>

          <!-- Log Entries -->
          <article
            v-for="log in logs"
            :key="log.id"
            class="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white/80 px-4 py-3"
          >
            <span
              class="mt-1.5 h-2.5 w-2.5 flex-shrink-0 rounded-full"
              :class="getAccentClass(log.type)"
            ></span>
            <div class="min-w-0 flex-1">
              <div class="flex items-center justify-between text-xs text-slate-600">
                <span>{{ log.time }}</span>
                <span :class="getToneClass(log.type)">{{ log.type }}</span>
              </div>
              <p class="mt-1 text-sm text-slate-700">{{ log.message }}</p>
            </div>
          </article>
        </div>
      </section>
    </div>
  `,
  methods: {
    getAccentClass(type) {
      const accents = {
        success: 'bg-emerald-500',
        warning: 'bg-amber-500',
        error: 'bg-rose-500',
        info: 'bg-slate-400'
      };
      return accents[type] || accents.info;
    },
    getToneClass(type) {
      const tones = {
        success: 'text-emerald-600',
        warning: 'text-amber-600',
        error: 'text-rose-600',
        info: 'text-slate-600'
      };
      return tones[type] || tones.info;
    }
  }
};

// Export for global registration
if (typeof window !== 'undefined') {
  window.ActivityFeed = ActivityFeed;
}
