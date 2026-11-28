const f = (v) => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};

export function hexToRgb(hex) {
  const h = String(hex).trim().replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const n = parseInt(full.slice(0, 6), 16);
  if (Number.isNaN(n)) return null;
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

export function relativeLuminance(hex) {
  const c = typeof hex === 'string' ? hexToRgb(hex) : hex;
  if (!c) return 0;
  return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
}

export function contrastRatio(a, b) {
  const l1 = relativeLuminance(a);
  const l2 = relativeLuminance(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

/**
 * Picks whichever of near-white / near-black reads better on `bg`. Used where a
 * surface takes its colour from data (society brand colours), so a light amber
 * or orange brand can never end up with unreadable white text on top of it.
 */
export function readableTextOn(bg) {
  return contrastRatio('#ffffff', bg) >= contrastRatio('#0b0b18', bg) ? '#ffffff' : '#0b0b18';
}

const clamp255 = (v) => Math.max(0, Math.min(255, Math.round(v)));

/**
 * Mixes `hex` toward white by `amount` (0-1). Brand colours on the units page
 * are mid-tones that fall below 4.5:1 on the navy background, so text derived
 * from them has to be lifted rather than used raw.
 */
export function lighten(hex, amount) {
  const c = hexToRgb(hex);
  if (!c) return hex;
  const t = amount * 255;
  const to = (v) => clamp255(v + t).toString(16).padStart(2, '0');
  return `#${to(c.r)}${to(c.g)}${to(c.b)}`;
}

/** Returns `hex` lightened just enough to clear `target` against `bg`. */
export function ensureContrast(hex, bg, target = 4.5) {
  if (contrastRatio(hex, bg) >= target) return hex;
  let amount = 0.1;
  while (amount < 1) {
    const next = lighten(hex, amount);
    if (contrastRatio(next, bg) >= target) return next;
    amount += 0.05;
  }
  return '#ffffff';
}
