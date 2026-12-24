// A page is a flat list of rectangles, pictures and blocks of text, in points. The preview, the PDF
// and the PowerPoint file are all drawn from that list, so they can't disagree about where things go.
export class Doc {
  constructor({ width, height, measure }) { Object.assign(this, { width, height, measure, pages: [] }); }

  page(section, fill) {
    const page = { section, items: [] };
    this.pages.push(page);
    if (fill) this.rect({ x: 0, y: 0, w: this.width, h: this.height, fill });
    return page;
  }

  get now() { return this.pages[this.pages.length - 1]; }
  rect(box) { this.now.items.push({ kind: 'rect', ...box }); }
  picture(box) { this.now.items.push({ kind: 'image', fit: 'cover', ...box }); }

  // Breaks text into lines the way the page will show them.
  wrap(value, { font = 'sans', size, w }) {
    const fits = (s) => this.measure(s, font, size) <= w;
    const lines = [];
    for (const para of String(value).trim().split(/\n+/)) {
      let line = '';
      for (let word of para.split(/\s+/).filter(Boolean)) {
        if (line && fits(`${line} ${word}`)) { line += ` ${word}`; continue; }
        if (line) lines.push(line);
        // A single word wider than the column (a long web address) is cut where it has to be.
        while (!fits(word) && word.length > 1) {
          let n = word.length - 1;
          while (n > 1 && !fits(word.slice(0, n))) n--;
          lines.push(word.slice(0, n));
          word = word.slice(n);
        }
        line = word;
      }
      if (line) lines.push(line);
    }
    return lines;
  }

  height_(value, o) { return value ? this.wrap(value, o).length * (o.lead || o.size * 1.4) : 0; }

  // Draws text from its top edge down and returns the height used.
  text(value, o) {
    if (!value) return 0;
    const lead = o.lead || o.size * 1.4;
    const lines = this.wrap(value, o);
    const h = lines.length * lead;
    this.now.items.push({ kind: 'text', font: 'sans', align: 'left', ...o, lead, h, lines, value: String(value).trim() });
    return h;
  }

  // The largest size that fits the box, so a short line is loud and a long one still fits.
  fit(value, { sizes, ratio = 1.15, h, ...o }) {
    let last;
    for (const size of sizes) {
      last = { ...o, size, lead: size * ratio };
      const longest = Math.max(...String(value).split(/\s+/).map((word) => this.measure(word, o.font, size)));
      if (longest <= o.w && this.height_(value, last) <= h) return last;
    }
    return last;
  }
}

// Numbers side by side share one size: the largest that suits all of them.
export const fitRow = (doc, values, o) => values.map((v) => doc.fit(v || ' ', o)).reduce((a, b) => (b.size < a.size ? b : a));

// Width over height, read from a PNG's own header (logos are always kept as PNG).
export function pngShape(src) {
  try {
    const at = (i) => head.charCodeAt(i) * 2 ** 24 + head.charCodeAt(i + 1) * 65536 + head.charCodeAt(i + 2) * 256 + head.charCodeAt(i + 3);
    const head = atob(src.split(',')[1].slice(0, 32));
    return at(16) / at(20) || 1;
  } catch { return 1; }
}

export const has = (...values) => values.some((v) => (typeof v === 'string' ? v.trim() : v));
export const filled = (items) => items.filter((item) => Object.values(item).some((v) => v && v.trim()));
