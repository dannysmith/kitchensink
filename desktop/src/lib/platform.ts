import { detectPlatform, type HotkeyPlatform } from '@tanstack/react-hotkeys'

/** Where a dev build keeps the platform it's been told to look like. */
export const LOOK_LIKE_KEY = 'debug-look-like'

/**
 * The platform the window looks as if it's on, which decides its title bar and how
 * shortcuts are written. It's the real one, unless a Developer command says otherwise.
 */
export const PLATFORM: HotkeyPlatform =
  (import.meta.env.DEV &&
    (localStorage.getItem(LOOK_LIKE_KEY) as HotkeyPlatform | null)) ||
  detectPlatform()
