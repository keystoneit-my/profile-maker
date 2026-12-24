// The pitch deck: 16:9, one idea to a slide, in the order an investor or a grant panel expects.
// A slide appears only when there is something to put on it.
import { Doc, has, filled, fitRow, pngShape } from './engine.js';
import { docWords } from './words.js';
import { palette } from '../colour.js';

const W = 960, H = 540, M = 56, CW = W - M * 2, GAP = 32;

export function deck(data, measure) {
  const d = new Doc({ width: W, height: H, measure });
  const t = docWords[data.look.lang];
  const c = palette(data.look.colour);
  const head = data.look.heading === 'serif' ? 'serif' : 'bold';
  const loud = head === 'serif' ? 1.15 : 1;
  const sizes = (...list) => list.map((s) => s * loud);
  const name = data.name.trim() || '—';

  const slide = (section, label, onColour = false) => {
    d.page(section, onColour ? c.colour : c.paper);
    d.text(label, { x: M, y: 40, w: 500, size: 15, lead: 20, color: onColour ? c.onSoft : c.strong });
    d.text(String(d.pages.length), { x: W - M - 60, y: 40, w: 60, size: 12, lead: 20, align: 'right', color: onColour ? c.onSoft : c.soft });
  };

  // Slides that list things carry their heading at full size instead of a small label.
  const titled = (section, title) => {
    slide(section, '');
    d.text(title, { font: head, size: 40 * loud, lead: 46 * loud, x: M, y: 44, w: 780, color: c.ink });
  };

  /* cover */
  d.page('business', c.colour);
  const cw = data.cover ? 520 - M : 760;
  if (data.cover) d.picture({ src: data.cover, x: 560, y: 0, w: W - 560, h: H });
  if (data.logo) {
    // A white plate the shape of the logo, because a logo may be any colour.
    const shape = Math.min(pngShape(data.logo), 170 / 48);
    d.rect({ x: M, y: 44, w: 48 * shape + 20, h: 68, fill: '#ffffff' });
    d.picture({ src: data.logo, x: M + 10, y: 54, w: 48 * shape, h: 48, fit: 'contain' });
  }
  const tag = { size: 20, lead: 28, w: Math.min(cw, 560) };
  const tagH = d.height_(data.tagline, tag);
  const title = d.fit(name, { font: head, w: cw, h: 270, sizes: sizes(76, 66, 58, 50, 42, 36, 30, 26), ratio: 1.02 });
  const base = H - 52 - (tagH ? tagH + 18 : 0);
  d.text(name, { ...title, x: M, y: base - d.height_(name, title), color: c.on });
  d.text(data.tagline, { ...tag, x: M, y: H - 52 - tagH, color: c.on });

  // One sentence, said large, with the evidence for it lower on the right.
  const statement = (key) => {
    const line = data[key], detail = data[`${key}Detail`];
    if (!has(line, detail)) return;
    slide('pitch', t[key]);
    if (!has(line)) { d.text(detail, { ...d.fit(detail, { font: 'sans', w: 760, h: 340, sizes: [30, 26, 22], ratio: 1.4 }), x: M, y: 104, color: c.ink }); return; }
    const big = d.fit(line, { font: head, w: 780, h: 210, sizes: sizes(56, 50, 44, 38, 34, 30), ratio: 1.08 });
    d.text(line, { ...big, x: M, y: 92, color: c.ink });
    if (!has(detail)) return;
    const small = d.fit(detail, { font: 'sans', w: 500, h: 170, sizes: [20, 18, 16, 14], ratio: 1.45 });
    d.text(detail, { ...small, x: W - M - 500, y: H - 52 - d.height_(detail, small), color: c.ink });
  };

  const grid = (rows, cols, top, bottom, draw) => {
    const w = (CW - GAP * (cols - 1)) / cols, lines = Math.ceil(rows.length / cols), h = (bottom - top) / lines;
    rows.forEach((r, i) => draw(r, M + (i % cols) * (w + GAP), top + Math.floor(i / cols) * h, w, h - 20));
    drawPairs();
  };
  // A title and a sentence under it. They wait until the whole grid is placed, so that every cell
  // on a slide uses the same size: the largest at which the fullest one still fits.
  let waiting = [];
  const styles = (size, w) => {
    const small = Math.max(size * 0.78, 10);
    return [{ font: 'bold', size, lead: size * 1.25, w, color: c.ink }, { size: small, lead: small * 1.45, w, color: c.soft }];
  };
  const pair = (top, under, x, y, w, h) => waiting.push({ top, under, x, y, w, h });
  const drawPairs = () => {
    const sizes = [22, 20, 18, 16, 14, 12, 10];
    const size = sizes.find((s) => waiting.every((p) => { const [a, b] = styles(s, p.w); return d.height_(p.top, a) + 6 + d.height_(p.under, b) <= p.h; })) || 10;
    for (const p of waiting) {
      const [a, b] = styles(size, p.w);
      const used = d.text(p.top, { ...a, x: p.x, y: p.y });
      d.text(p.under, { ...b, x: p.x, y: p.y + used + 6 });
    }
    waiting = [];
  };

  statement('problem');
  statement('solution');

  const services = filled(data.services);
  if (services.length) {
    titled('offer', t.services);
    grid(services, services.length === 4 ? 2 : Math.min(3, services.length), services.length > 3 ? 160 : 230, H - 32, (s, x, y, w, h) => {
      d.rect({ x, y, w, h: 2, fill: c.strong });
      pair(s.name, s.detail, x, y + 16, w, h - 16);
    });
  }

  const numbers = filled(data.numbers);
  if (numbers.length) {
    titled('why', t.numbers);
    const cols = numbers.length === 4 ? 2 : numbers.length;
    const big = fitRow(d, numbers.map((n) => n.value), { font: head, w: (CW - GAP * (cols - 1)) / cols, h: 96, sizes: sizes(84, 72, 60, 48, 38, 30, 24, 18), ratio: 1.05 });
    grid(numbers, cols, numbers.length > 3 ? 160 : 250, H - 30, (n, x, y, w) => {
      const used = d.text(n.value, { ...big, x, y, color: c.strong });
      d.text(n.label, { x, y: y + used + 4, w: Math.min(w, 300), size: 17, lead: 24, color: c.ink });
    });
  }

  statement('market');
  statement('model');

  const projects = filled(data.projects);
  for (let i = 0; i < projects.length; i += 3) {
    const three = projects.slice(i, i + 3);
    titled('work', t.work);
    const photos = three.some((p) => p.photo);
    grid(three, three.length === 1 ? 1 : three.length, photos ? 124 : 210, H - 24, (p, x, y, w, h) => {
      const width = three.length === 1 ? 640 : w;
      const ph = photos ? 176 : 0;
      if (p.photo) d.picture({ src: p.photo, x, y, w: width, h: ph });
      else d.rect({ x, y: y + ph, w: width, h: 2, fill: c.strong });
      const under = [[p.client, p.year].filter((v) => v.trim()).join(', '), p.detail].filter((v) => v.trim()).join('\n');
      pair(p.name, under, x, y + ph + 16, width, h - ph - 16);
    });
  }

  const team = filled(data.team);
  const faces = team.some((p) => p.photo);
  // Five or six people with photos are too many for one slide.
  const most = faces && team.length > 4 ? 3 : 6;
  for (let i = 0; i < team.length; i += most) {
    const group = team.slice(i, i + most);
    titled('people', t.team);
    const cols = group.length <= 2 || group.length === 4 ? 2 : 3;
    const beside = faces && cols === 2;
    grid(group, cols, group.length > cols ? 150 : faces ? 124 : 200, H - 32, (p, x, y, w, h) => {
      const side = beside ? 84 : 130;
      if (p.photo) d.picture({ src: p.photo, x, y, w: side, h: side });
      const xx = beside ? x + side + 16 : x, ww = beside ? w - side - 16 : w, top = faces && !beside ? side + 14 : 0;
      pair(p.name, [p.role, p.detail].filter((v) => v.trim()).join('\n'), xx, y + top - 3, ww, h - top);
    });
  }

  statement('plan');

  if (has(data.ask, data.askDetail)) {
    slide('pitch', t.ask, true);
    if (has(data.ask)) d.text(data.ask, { ...d.fit(data.ask, { font: head, w: CW, h: 200, sizes: sizes(104, 88, 72, 60, 48, 40), ratio: 1.02 }), x: M, y: 100, color: c.on });
    if (has(data.askDetail)) {
      const small = d.fit(data.askDetail, { font: 'sans', w: 500, h: 180, sizes: [20, 18, 16, 14], ratio: 1.45 });
      d.text(data.askDetail, { ...small, x: W - M - 500, y: H - 52 - d.height_(data.askDetail, small), color: c.on });
    }
  }

  const lines = ['person', 'phone', 'email', 'website'].filter((k) => has(data[k])).map((k) => data[k]);
  if (lines.length) {
    slide('contact', t.contact);
    d.text(name, { ...d.fit(name, { font: head, w: 780, h: 200, sizes: sizes(56, 48, 40, 34, 28), ratio: 1.06 }), x: M, y: 92, color: c.strong });
    const row = { size: 20, lead: 32, w: CW, color: c.ink };
    let yy = H - 52 - lines.reduce((s, v) => s + d.height_(v, row), 0);
    for (const v of lines) yy += d.text(v, { ...row, x: M, y: yy });
  }
  return d;
}
