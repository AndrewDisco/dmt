/**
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
