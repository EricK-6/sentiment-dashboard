// Design tokens shared by every component: fonts, colours and glow helpers.
export const FONT_SANS = "'Geist', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";

export const FONT_MONO = "'JetBrains Mono', ui-monospace, 'SF Mono', Menlo, monospace";

export const ACCENT = '#ffffff'; // white accent

// Sentiment colors keep their meaning (green good, red bad, etc.).
export const COLORS = {
  POSITIVE: '#22e37a',
  NEGATIVE: '#ff4d6d',
  NEUTRAL:  '#9aa7bd',
  MIXED:    '#b57bff',
};

export const LABELS = { POSITIVE: 'Positive', NEGATIVE: 'Negative', NEUTRAL: 'Neutral', MIXED: 'Mixed' };

export const ORDER = ['POSITIVE', 'NEGATIVE', 'NEUTRAL', 'MIXED'];

export const UI = {
  pageBg: '#000000',
  card:   'rgba(20, 20, 23, 0.85)',
  border: 'rgba(255, 255, 255, 0.12)',
  ink:    '#f4f4f6',
  inkSoft:'#b0b3bb',
  inkMute:'#8b90a0',
  track:  'rgba(255, 255, 255, 0.09)',
};

// Glow helpers.
export const glow = (hex, px = 14, a = '66') => `0 0 ${px}px ${hex}${a}`;

export const textGlow = (hex, px = 12) => `0 0 ${px}px ${hex}bb`;
