/**
<<<<<<< HEAD
 * Common components barrel file
 * Loads and exports all common components for registration
 */

// Components are loaded via script tags and attached to window
// This file serves as documentation of available components

const CommonComponents = {
  BaseModal: () => window.BaseModal,
  BaseCard: () => window.BaseCard,
  BaseButton: () => window.BaseButton,
  Toast: () => window.Toast,
  Badge: () => window.Badge,
  Chip: () => window.Chip,
  ProgressBar: () => window.ProgressBar
};

/**
 * Register all common components with a Vue app
 * @param {object} app - Vue app instance
 */
function registerCommonComponents(app) {
  Object.entries(CommonComponents).forEach(([name, getComponent]) => {
    const component = getComponent();
    if (component) {
      app.component(name, component);
    }
  });
}

// Export for use in main app
if (typeof window !== 'undefined') {
  window.CommonComponents = CommonComponents;
  window.registerCommonComponents = registerCommonComponents;
}
=======
 * Common Components Index
 * Loads all common UI components
 */

// This file serves as documentation for available components
// Each component is loaded separately via script tags in index.html

/*
Available components (window.*):

- BaseButton: Reusable button with variants (primary, secondary, danger, ghost, link)
- BaseCard: Card container with variants (default, dark, bordered, flat)
- BaseModal: Accessible modal dialog with keyboard support
- MetricCard: Dashboard metric display card
- Badge: Small status indicator
- Chip: Tag/label component
- ProgressBar: Animated progress indicator
- Toast: Notification message component
- ConfirmDialog: Confirmation dialog for destructive actions

Usage in Vue components:
  components: {
    'base-button': window.BaseButton,
    'base-card': window.BaseCard,
    'base-modal': window.BaseModal,
    // etc.
  }
*/

console.log('Common components loaded:', [
  'BaseButton',
  'BaseCard',
  'BaseModal',
  'MetricCard',
  'Badge',
  'Chip',
  'ProgressBar',
  'Toast',
  'ConfirmDialog'
].filter(name => typeof window[name] !== 'undefined'));
>>>>>>> 5766dfaf521204ce929845269d5c9cdb2165188e
