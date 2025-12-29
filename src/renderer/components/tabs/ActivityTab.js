/**
 * ActivityTab Component
 * Activity feed showing recent events
 */

(function(global) {
  'use strict';

  const ActivityTab = {
    name: 'ActivityTab',
    props: {
      logs: {
        type: Array,
        default: () => []
      }
    },
    emits: ['clear-logs'],
    methods: {
      logAccent(type) {
        return window.formatters.getLogAccentClass(type);
      },
      logTone(type) {
        return window.formatters.getLogToneClass(type);
      }
    },
    template: `
      <div class="space-y-6">
        <section class="s-card p-6 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 class="section-title">Activity feed</h3>
              <p class="section-subtitle">Latest events from the orchestrator.</p>
            </div>
            <button
              type="button"
              class="rounded-full border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 hover:border-slate-400 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-500"
              @click="$emit('clear-logs')"
              :disabled="!logs.length"
              aria-label="Clear activity log"
            >
              Clear log
            </button>
          </div>

          <div
            class="max-h-[460px] overflow-y-auto space-y-3 pr-2 scrollbar-thin scrollbar-thumb-slate-300 scrollbar-track-transparent"
            role="log"
            aria-live="polite"
            aria-label="Activity feed"
          >
            <div
              v-if="!logs.length"
              class="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center text-sm text-slate-500"
            >
              Everything is quiet for now. New activity will appear here.
            </div>

            <article
              v-for="log in logs"
              :key="log.id"
              class="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white/80 px-4 py-3"
            >
              <span
                class="mt-1.5 h-2.5 w-2.5 flex-shrink-0 rounded-full"
                :class="logAccent(log.type)"
                aria-hidden="true"
              ></span>
              <div class="min-w-0 flex-1">
                <div class="flex items-center justify-between text-xs text-slate-500">
                  <time>{{ log.time }}</time>
                  <span :class="logTone(log.type)">{{ log.type }}</span>
                </div>
                <p class="mt-1 text-sm text-slate-700">{{ log.message }}</p>
              </div>
            </article>
          </div>
        </section>
      </div>
    `
  };

  // Register globally
  global.ActivityTab = ActivityTab;

})(typeof window !== 'undefined' ? window : this);
