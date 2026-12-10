export type ColorScheme = typeof colors;

export const darkColors = {
  primary:      '#60A5FA',
  primaryLight: '#1E3A5F',
  primaryFaint: '#172554',
  accent:       '#93C5FD',

  navBg:        '#0F172A',
  navBgMid:     '#1E293B',

  bg:           '#0F172A',
  surface:      '#1E293B',
  border:       '#334155',

  text:          '#F1F5F9',
  textSecondary: '#94A3B8',
  textMuted:     '#475569',

  success:      '#34D399',
  successLight: '#064E3B',
  warning:      '#FBBF24',
  warningLight: '#451A03',
  danger:       '#F87171',
  dangerLight:  '#450A0A',

  dark:         '#F1F5F9',
  darkSurface:  '#334155',
};

export const colors = {
  // ── Brand (matches welcome screen) ──────────────────────────────────────────
  primary:      '#2563EB',   // blue — buttons, active states, accents
  primaryLight: '#DBEAFE',   // blue tint — chip backgrounds, badges
  primaryFaint: '#EFF6FF',   // very faint blue — hover / subtle bg
  accent:       '#60A5FA',   // lighter blue — glow, robot eyes

  // ── Header band (matches welcome screen top band) ────────────────────────────
  navBg:        '#1E3A8A',   // deep navy — tab bar, screen headers
  navBgMid:     '#243258',   // slightly lighter navy — gradients

  // ── Surface & background ─────────────────────────────────────────────────────
  bg:           '#F8FAFC',   // warm off-white — screen backgrounds
  surface:      '#FFFFFF',   // pure white — cards, inputs
  border:       '#E2E8F0',   // light grey border

  // ── Text ─────────────────────────────────────────────────────────────────────
  text:          '#0F172A',  // near-black
  textSecondary: '#475569',  // medium slate
  textMuted:     '#94A3B8',  // muted slate

  // ── Semantic ─────────────────────────────────────────────────────────────────
  success:      '#10B981',
  successLight: '#ECFDF5',
  warning:      '#F59E0B',
  warningLight: '#FFFBEB',
  danger:       '#EF4444',
  dangerLight:  '#FEF2F2',

  // ── Legacy aliases (keep existing code compiling) ────────────────────────────
  dark:         '#0F172A',
  darkSurface:  '#1E293B',
};
