/**
 * AdScope Design Token System
 * Single source of truth for palette, typography, spacing, radii, and layout dimensions.
 * Mirrors CSS custom properties defined in src/index.css.
 */

export const colors = {
  // Surfaces
  bgBase: '#101319',
  surfacePrimary: '#191F28',
  surfaceSecondary: '#202733',
  surfaceElevated: '#262E3C',

  // Borders
  borderSubtle: '#2B3441',
  borderStrong: '#394455',

  // Text
  textPrimary: '#E6EDF5',
  textSecondary: '#9AA8B8',
  textMuted: '#738093',

  // Semantic (use strictly for meaning)
  positive: '#46C7A5',
  warning: '#E6A85C',
  negative: '#E16F78',
  accent: '#7EA9E8',
} as const;

export const typography = {
  fontSans: '"Geist", "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  fontMono: '"Geist Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
  scale: {
    micro: '10.5px',
    caption: '11px',
    label: '11.5px',
    compact: '12px',
    body: '12.5px',
    base: '13px',
    section: '13.5px',
    subhead: '14.5px',
    pageTitle: '18px',
    kpi: '20px',
  },
} as const;

export const spacing = {
  0.5: '2px',
  1: '4px',
  1.5: '6px',
  2: '8px',
  2.5: '10px',
  3: '12px',
  3.5: '14px',
  4: '16px',
  5: '20px',
  6: '24px',
  8: '32px',
} as const;

export const radii = {
  xs: '3px',
  sm: '4px',
  md: '6px',
  lg: '8px',
} as const;

export const layout = {
  sidebarWidth: '216px',
  toolbarHeight: '48px',
  contentMaxWidth: '1480px',
  rowHeightCompact: '40px',
  rowHeightDefault: '44px',
  controlHeightSm: '28px',
  controlHeightMd: '32px',
} as const;
