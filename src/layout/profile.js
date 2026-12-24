// The company profile: A4, flowing from section to section, starting a new page only when it must.
import { Doc, has, filled, fitRow } from './engine.js';
import { docWords } from './words.js';
import { palette } from '../colour.js';

const W = 595.28, H = 841.89, M = 48, COL = 190, CW = W - M - COL, FOOT = H - 56;

export function profile(data, measure) {
  const d = new Doc({ width: W, height: H, measure });
  const t = docWords[data.look.lang];
  const c = palette(data.look.colour);
  const head = data.look.heading === 'serif' ? 'serif' : 'bold';
  const loud = head === 'serif' ? 1.18 : 1; // the serif is drawn smaller, so it is set larger
  let y = 0;

  /* cover */
  d.page('business');
  const name = data.name.trim() || '—';
  const blockH = 540;
  if (data.cover) d.picture({ src: data.cover, x: 0, y: 0, w: W, h: blockH });
  else d.rect({ x: 0, y: 0, w: W, h: blockH, fill: c.colour });
  const title = d.fit(name, { font: head, w: W - M * 2, h: data.cover ? 110 : 300, sizes: [64, 56, 48, 42, 36, 30, 26, 22].map((s) => s * loud), ratio: 1.04 });
  if (data.cover) {
    const th = d.text(name, { ...title, x: M, y: blockH + 34, color: c.strong });
    d.text(data.tagline, { x: M, y: blockH + 34 + th + 10, w: 400, size: 14, lead: 20, color: c.ink });
  } else {
    d.text(name, { ...title, x: M, y: blockH - 40 - d.height_(name, title), color: c.on });
    d.text(data.tagline, { x: M, y: blockH + 34, w: 400, size: 17, lead: 24, color: c.ink });
  }
  if (data.logo) d.picture({ src: data.logo, x: M, y: H - M - 52, w: 150, h: 52, fit: 'contain' });
  d.text(t.profile, { x: W - M - 200, y: H - M - 16, w: 200, size: 11, lead: 16, align: 'right', color: c.soft });

  const start = (section) => {
    d.page(section);
    d.text(name, { x: M, y: H - 40, w: 400, size: 8.5, lead: 12, color: c.soft });
    d.text(String(d.pages.length), { x: W - M - 40, y: H - 40, w: 40, size: 8.5, lead: 12, align: 'right', color: c.soft });
    y = M + 8;
  };
  // Makes room for a block. The section heading always travels with the first block under it.
  let heading = null, section = 'business', fresh = true;
  const room = (h) => {
    const extra = heading && !fresh ? 40 : 0;
    if (d.pages.length === 1 || y + extra + h > FOOT) { start(section); fresh = true; }
    if (heading) {
      if (!fresh) { y += 26; d.rect({ x: M, y, w: W - M * 2, h: 0.75, fill: c.hair }); y += 22; }
      const h2 = d.fit(heading, { font: head, w: COL - M - 26, h: 90, sizes: [19, 17, 15, 13].map((s) => s * loud), ratio: 1.15 });
      d.text(heading, { ...h2, x: M, y: y - 3, color: c.strong });
      heading = null;
    }
    fresh = false;
  };
  const open = (key, title) => { section = key; heading = title; };
  const body = { size: 10.5, lead: 16, color: c.ink };
  const para = (value, o = {}) => {
    for (const p of String(value).split(/\n+/).filter((s) => s.trim())) {
      const style = { ...body, w: CW, ...o };
      room(d.height_(p, style));
      y += d.text(p, { ...style, x: COL, y }) + 9;
    }
  };
  const table = (rows, widths, header) => {
    const draw = (row, bold) => {
      const styles = row.map((v, i) => ({ size: bold ? 9 : 10, lead: 15, w: widths[i] - 12, color: bold || (i === 0 && !header) ? c.soft : c.ink }));
      const h = Math.max(...row.map((v, i) => d.height_(v, styles[i])), 15) + 13;
      room(h);
      let x = COL;
      row.forEach((v, i) => { d.text(v, { ...styles[i], x, y: y + 5 }); x += widths[i]; });
      y += h;
      d.rect({ x: COL, y: y - 1, w: CW, h: 0.5, fill: c.hair });
    };
    if (header) draw(header, true);
    rows.forEach((r) => draw(r));
    y += 8;
  };

  /* about */
  const facts = [[t.regname, data.regname], [t.regno, data.regno], [t.founded, data.founded], [t.area, data.area]].filter(([, v]) => has(v));
  if (has(data.about) || facts.length) {
    open('business', t.about);
    if (has(data.about)) para(data.about, { size: 12.5, lead: 19.5 });
    if (facts.length) { y += 6; table(facts, [120, CW - 120]); }
  }
  if (has(data.vision)) { open('official', t.vision); para(data.vision, { size: 12.5, lead: 19 }); }
  if (has(data.mission)) { open('official', t.mission); para(data.mission, { size: 12.5, lead: 19 }); }

  /* named items: services and strengths */
  const items = (rows) => rows.forEach((r) => {
    const top = { font: 'bold', size: 12, lead: 17, w: CW, color: c.ink };
    const h = d.height_(r.name, top) + d.height_(r.detail, { ...body, w: CW }) + 3;
    room(h);
    y += d.text(r.name, { ...top, x: COL, y });
    y += d.text(r.detail, { ...body, x: COL, y: y + 1, w: CW, color: c.soft }) + 14;
  });
  const services = filled(data.services);
  if (services.length) { open('offer', t.services); items(services); }

  const numbers = filled(data.numbers), strengths = filled(data.strengths);
  if (numbers.length || strengths.length) open('why', t.why);
  const across = numbers.length === 3 ? 3 : 2;
  const figure = numbers.length && fitRow(d, numbers.map((n) => n.value), { font: head, w: (CW - 20 * (across - 1)) / across, h: 40, sizes: [32, 28, 24, 20, 16, 13, 10].map((s) => s * loud), ratio: 1.1 });
  for (let i = 0; i < numbers.length; i += across) {
    const pair = numbers.slice(i, i + across);
    const w = figure.w;
    const label = { size: 10, lead: 14, w, color: c.soft };
    const h = 44 + Math.max(...pair.map((n) => d.height_(n.label, label)));
    room(h);
    pair.forEach((n, k) => {
      const x = COL + k * (w + 20);
      d.text(n.value, { ...figure, x, y, color: c.strong });
      d.text(n.label, { ...label, x, y: y + 42 });
    });
    y += h + 16;
  }
  if (strengths.length) items(strengths);

  /* work */
  const projects = filled(data.projects);
  if (projects.length) {
    open('work', t.work);
    for (const p of projects) {
      const top = { font: 'bold', size: 12, lead: 17, w: CW, color: c.ink };
      const meta = [p.client, p.year].filter((v) => v.trim()).join(', ');
      const small = { size: 9.5, lead: 15, w: CW, color: c.soft };
      const photo = p.photo ? 178 : 0;
      room(photo + d.height_(p.name, top) + d.height_(meta, small) + d.height_(p.detail, { ...body, w: CW }));
      if (photo) { d.picture({ src: p.photo, x: COL, y, w: CW, h: photo - 12 }); y += photo; }
      y += d.text(p.name, { ...top, x: COL, y });
      y += d.text(meta, { ...small, x: COL, y });
      y += d.text(p.detail, { ...body, x: COL, y: y + 2, w: CW }) + 18;
    }
  }
  const clients = data.clients.split(/\n+/).map((s) => s.trim()).filter(Boolean);
  if (clients.length) {
    open('work', t.clients);
    const w = (CW - 20) / 2;
    for (let i = 0; i < clients.length; i += 2) {
      const pair = clients.slice(i, i + 2);
      const h = Math.max(...pair.map((v) => d.height_(v, { ...body, w })));
      room(h);
      pair.forEach((v, k) => d.text(v, { ...body, x: COL + k * (w + 20), y, w }));
      y += h + 5;
    }
    y += 4;
  }

  /* people */
  const team = filled(data.team);
  if (team.length) {
    open('people', t.team);
    const inset = team.some((p) => p.photo) ? 84 : 0;
    for (const p of team) {
      const w = CW - inset;
      const top = { font: 'bold', size: 12, lead: 17, w, color: c.ink };
      const small = { size: 10, lead: 15, w, color: c.strong };
      const words = d.height_(p.name, top) + d.height_(p.role, small) + d.height_(p.detail, { ...body, w });
      const h = Math.max(words, p.photo ? 68 : 0);
      room(h);
      if (p.photo) d.picture({ src: p.photo, x: COL, y: y + 2, w: 68, h: 68 });
      let yy = y;
      yy += d.text(p.name, { ...top, x: COL + inset, y: yy });
      yy += d.text(p.role, { ...small, x: COL + inset, y: yy });
      d.text(p.detail, { ...body, x: COL + inset, y: yy + 1, w, color: c.soft });
      y += h + 18;
    }
  }

  const certs = filled(data.certs);
  if (certs.length) { open('official', t.official); table(certs.map((r) => [r.name, r.number, r.until]), [140, 120, CW - 260], [t.certName, t.certNo, t.certUntil]); }

  /* contact: always the last page, on the company's colour */
  const lines = ['person', 'phone', 'email', 'website', 'address'].filter((k) => has(data[k])).map((k) => [t[k], data[k]]);
  if (lines.length) {
    d.page('contact', c.colour);
    d.text(t.contact, { font: head, size: 44 * loud, lead: 48 * loud, x: M, y: M + 4, w: W - M * 2, color: c.on });
    const v = { size: 15, lead: 22, w: W - M - COL };
    let yy = H - M - lines.reduce((sum, [, value]) => sum + d.height_(value, v) + 14, -14);
    for (const [label, value] of lines) {
      d.text(label, { x: M, y: yy + 3, w: COL - M - 12, size: 10, lead: 16, color: c.onSoft });
      yy += d.text(value, { ...v, x: COL, y: yy, color: c.on }) + 14;
    }
  }
  return d;
}
