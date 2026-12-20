/**
 * Every query's key. Keys are arrays from the general to the particular, so
 * invalidating the start of one refreshes everything under it.
 */
export const queryKeys = {
  appVersion: ['app-version'],
  dishes: ['dishes'],
} as const
