import type { AppCommandId } from '@/hooks/useAppCommands'

/** The buttons at each end of the title bar. Each command needs an icon. */
export const TITLE_BAR: Record<'left' | 'right', AppCommandId[]> = {
  left: ['toggle-left-sidebar'],
  right: ['toggle-right-sidebar'],
}
