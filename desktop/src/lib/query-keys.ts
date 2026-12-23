/**
 * Every query's key. Keys are arrays from the general to the particular, so
 * invalidating the start of one refreshes everything under it.
 */
export const queryKeys = {
  account: ['account'],
  /** Followed by what was typed */
  accountSuggestions: ['account-suggestions'],
  appVersion: ['app-version'],
  dishes: ['dishes'],
  defaultQuickPaneShortcut: ['default-quick-pane-shortcut'],
} as const
