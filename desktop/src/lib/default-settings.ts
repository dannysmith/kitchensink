import { defaultSettings, type Settings } from './bindings'

/** The settings before any are changed. Rust has them, and its arrays come out read-only. */
export const DEFAULT_SETTINGS = defaultSettings as unknown as Settings
