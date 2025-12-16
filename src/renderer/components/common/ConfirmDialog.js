/**
 * ConfirmDialog - Confirmation dialog for destructive actions
 *
 * Props:
 * - show: Boolean - Controls visibility
 * - title: String - Dialog title
 * - message: String - Confirmation message
 * - confirmText: String - Confirm button text (default: 'Confirm')
 * - cancelText: String - Cancel button text (default: 'Cancel')
 * - variant: String - 'danger' | 'warning' | 'default' (default: 'danger')
 *
 * Events:
 * - confirm: Emitted when user confirms
 * - cancel: Emitted when user cancels
 */
const ConfirmDialog = {
  name: 'ConfirmDialog',
  props: {
    show: {
      type: Boolean,
      default: false
    },
    title: {
      type: String,
      default: 'Confirm Action'
    },
    message: {
      type: String,
      default: 'Are you sure you want to proceed?'
    },
    confirmText: {
      type: String,
      default: 'Confirm'
    },
    cancelText: {
      type: String,
      default: 'Cancel'
    },
    variant: {
      type: String,
      default: 'danger',
      validator: (value) => ['danger', 'warning', 'default'].includes(value)
    }
  },
  emits: ['confirm', 'cancel'],
  template: `
    <teleport to="body">
      <transition name="modal">
        <div
          v-if="show"
          class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm"
          role="alertdialog"
          aria-modal="true"
          :aria-labelledby="'confirm-title-' + _uid"
          :aria-describedby="'confirm-desc-' + _uid"
          @click.self="$emit('cancel')"
          @keydown.escape="$emit('cancel')"
        >
          <div
            ref="dialogContent"
            class="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl"
            @click.stop
          >
            <!-- Icon -->
            <div class="flex justify-center mb-4">
              <div
                class="flex h-12 w-12 items-center justify-center rounded-full"
                :class="iconBgClass"
              >
                <span class="text-2xl" :class="iconClass" v-html="iconHtml"></span>
              </div>
            </div>

            <!-- Title -->
            <h3
              :id="'confirm-title-' + _uid"
              class="text-lg font-semibold text-slate-900 text-center"
            >
              {{ title }}
            </h3>

            <!-- Message -->
            <p
              :id="'confirm-desc-' + _uid"
              class="mt-2 text-sm text-slate-600 text-center"
            >
              {{ message }}
            </p>

            <!-- Actions -->
            <div class="mt-6 flex justify-center gap-3">
              <button
                type="button"
                class="inline-flex items-center justify-center rounded-full border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-500 focus:ring-offset-2"
                @click="$emit('cancel')"
              >
                {{ cancelText }}
              </button>
              <button
                ref="confirmButton"
                type="button"
                class="inline-flex items-center justify-center rounded-full px-5 py-2.5 text-sm font-medium text-white transition focus:outline-none focus:ring-2 focus:ring-offset-2"
                :class="confirmButtonClass"
                @click="$emit('confirm')"
              >
                {{ confirmText }}
              </button>
            </div>
          </div>
        </div>
      </transition>
    </teleport>
  `,
  computed: {
    iconBgClass() {
      const classes = {
        danger: 'bg-rose-100',
        warning: 'bg-amber-100',
        default: 'bg-slate-100'
      };
      return classes[this.variant];
    },
    iconClass() {
      const classes = {
        danger: 'text-rose-600',
        warning: 'text-amber-600',
        default: 'text-slate-600'
      };
      return classes[this.variant];
    },
    iconHtml() {
      const icons = {
        danger: '&#9888;',  // Warning triangle
        warning: '&#10067;', // Question mark
        default: '&#8505;'  // Info icon
      };
      return icons[this.variant];
    },
    confirmButtonClass() {
      const classes = {
        danger: 'bg-rose-600 hover:bg-rose-700 focus:ring-rose-500',
        warning: 'bg-amber-600 hover:bg-amber-700 focus:ring-amber-500',
        default: 'bg-slate-900 hover:bg-slate-800 focus:ring-slate-500'
      };
      return classes[this.variant];
    }
  },
  watch: {
    show(newVal) {
      if (newVal) {
        this.$nextTick(() => {
          // Focus the confirm button when dialog opens
          if (this.$refs.confirmButton) {
            this.$refs.confirmButton.focus();
          }
        });
      }
    }
  }
};

// Export for global registration
if (typeof window !== 'undefined') {
  window.ConfirmDialog = ConfirmDialog;
}
