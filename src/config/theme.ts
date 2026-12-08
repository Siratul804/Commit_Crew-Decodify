import type { Theme, ThemeName } from '@/types';

/**
 * Visual themes. A level picks one with `"theme": "cave"`.
 *
 * Colours are plain numbers so you can pass them straight to Phaser.
 * Add a theme here and it is instantly usable in any level JSON.
 *
 * Decodify: Gopal Bhar — The Royal Trouble. Palette: terracotta, maroon,
 * mustard-gold, cream (see PROJECT_RULES.md).
 */
export const THEMES: Record<ThemeName, Theme> = {
  /** Royal Court — warm courtyard daylight. Used by 1-1. */
  meadow: {
    sky: 0xf3cf86,
    hillFar: 0xd98a4a,
    hillNear: 0xb5522e,
    cloud: 0xfff3d6,
    accent: 0xe8b33d,
  },
  /** Palace Interior — deep maroon halls lit by gold. Used by 1-2. */
  dusk: {
    sky: 0x3a1620,
    hillFar: 0x5c1a26,
    hillNear: 0x7a2130,
    cloud: 0xe8b33d,
    accent: 0xf4c94f,
  },
  /** Reserved for the Fish Market (1-3) once that level is built. */
  cave: {
    sky: 0xf0d9a0,
    hillFar: 0xd4a537,
    hillNear: 0xb5522e,
    cloud: 0xfff3d6,
    accent: 0x2ec4c6,
  },
  /** Haunted Palace (1-4) — moonlit blue/purple palace ruins. */
  haunted: {
    sky: 0x161b33,
    hillFar: 0x2a244f,
    hillNear: 0x3b2a5a,
    cloud: 0xaab8e6,
    accent: 0x9a6cff,
  },
};

export function resolveTheme(name?: string): Theme {
  if (name && name in THEMES) return THEMES[name as ThemeName];
  return THEMES.meadow;
}
