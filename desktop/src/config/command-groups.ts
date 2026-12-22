/**
 * The headings commands are under in the palette and the list of shortcuts, in order. What's
 * about the thing the user has selected comes first.
 */
export const COMMAND_GROUPS = [
  'Dish',
  'Account',
  'View',
  'Theme',
  'Help',
  'Developer',
] as const

export type CommandGroup = (typeof COMMAND_GROUPS)[number]
