/**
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
