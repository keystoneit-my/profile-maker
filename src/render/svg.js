// The live preview.
const esc = (v) => String(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const families = { sans: 'PM Sans', bold: 'PM Bold', serif: 'PM Serif' };
export const baseline = (item, i) => item.y + i * item.lead + (item.lead - item.size) / 2 + item.size * 0.79;

export function pageSvg(doc, page) {
  const parts = page.items.map((it) => {
    if (it.kind === 'rect') return `<rect x="${it.x}" y="${it.y}" width="${it.w}" height="${it.h}" fill="${it.fill}"/>`;
    if (it.kind === 'image') return `<image href="${it.src}" x="${it.x}" y="${it.y}" width="${it.w}" height="${it.h}" preserveAspectRatio="${it.fit === 'cover' ? 'xMidYMid slice' : 'xMinYMid meet'}"/>`;
    const right = it.align === 'right';
    return it.lines.map((line, i) => `<text x="${right ? it.x + it.w : it.x}" y="${baseline(it, i).toFixed(2)}" font-size="${it.size}" font-family="${families[it.font]}" fill="${it.color}"${right ? ' text-anchor="end"' : ''}>${esc(line)}</text>`).join('');
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${doc.width} ${doc.height}" aria-hidden="true" style="font-kerning:none;font-variant-ligatures:none">${parts.join('')}</svg>`;
}
