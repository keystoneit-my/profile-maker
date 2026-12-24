import { jsPDF } from 'jspdf';
import { baseline, families } from './svg.js';
import { placed } from './pictures.js';
import { fontUrls } from '../fonts.js';

const base64 = async (url) => {
  const bytes = new Uint8Array(await (await fetch(url)).arrayBuffer());
  let s = '';
  for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(s);
};

export async function pdf(doc, title) {
  const size = [doc.width, doc.height], orientation = doc.width > doc.height ? 'landscape' : 'portrait';
  const out = new jsPDF({ unit: 'pt', format: size, orientation, compress: true });
  out.setProperties({ title });
  for (const [key, url] of Object.entries(fontUrls)) {
    out.addFileToVFS(`${key}.ttf`, await base64(url));
    out.addFont(`${key}.ttf`, families[key], 'normal');
  }
  for (const [n, page] of doc.pages.entries()) {
    if (n) out.addPage(size, orientation);
    for (const it of page.items) {
      if (it.kind === 'rect') { out.setFillColor(it.fill); out.rect(it.x, it.y, it.w, it.h, 'F'); }
      else if (it.kind === 'image') { const p = await placed(it); out.addImage(p.src, p.src.startsWith('data:image/png') ? 'PNG' : 'JPEG', p.x, p.y, p.w, p.h, undefined, 'FAST'); }
      else {
        out.setFont(families[it.font], 'normal');
        out.setFontSize(it.size);
        out.setTextColor(it.color);
        it.lines.forEach((line, i) => out.text(line, it.align === 'right' ? it.x + it.w : it.x, baseline(it, i), { align: it.align }));
      }
    }
  }
  return out.output('blob');
}
