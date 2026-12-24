// The user picks one colour. These keep text readable on it and with it, whatever they pick.
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const hex = (parts) => `#${parts.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
const light = (h) => {
  const [r, g, b] = rgb(h).map((v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
export const mix = (a, b, amount) => { const [x, y] = [rgb(a), rgb(b)]; return hex(x.map((v, i) => v + (y[i] - v) * amount)); };

export const INK = '#171614';
export function palette(colour) {
  const on = contrast(colour, '#ffffff') >= contrast(colour, INK) ? '#ffffff' : INK;
  let strong = colour;
  while (contrast(strong, '#ffffff') < 4.5) strong = mix(strong, INK, 0.12);
  // Quieter text on the colour, but never below a readable contrast.
  let onSoft = mix(on, colour, 0.25);
  while (contrast(onSoft, colour) < 4.5 && onSoft !== on) { const next = mix(onSoft, on, 0.3); if (next === onSoft) break; onSoft = next; }
  return { colour, on, onSoft, strong, ink: INK, soft: '#5d5a55', hair: '#d9d6cf', paper: '#ffffff' };
}
