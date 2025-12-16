/**
 * TabNavigation - Tab navigation component
 *
 * Props:
 * - tabs: Array - Array of tab objects { id, label }
 * - activeTab: String - Currently active tab id
 *
 * Events:
 * - update:activeTab: Emitted when tab is changed
 */
const TabNavigation = {
  name: 'TabNavigation',
  props: {
    tabs: {
      type: Array,
      required: true,
      default: () => []
    },
    activeTab: {
      type: String,
      required: true
    }
  },
  emits: ['update:activeTab'],
  template: `
    <div class="s-card p-4">
      <div class="flex flex-wrap items-center gap-2">
        <button
          v-for="tab in tabs"
          :key="tab.id"
          type="button"
          class="tab-button"
          :class="{ 'tab-button--active': activeTab === tab.id }"
          @click="$emit('update:activeTab', tab.id)"
        >
          {{ tab.label }}
        </button>
      </div>
    </div>
  `
};

// Export for global registration
if (typeof window !== 'undefined') {
  window.TabNavigation = TabNavigation;
}
