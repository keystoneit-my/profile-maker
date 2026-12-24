import test from 'node:test';
import assert from 'node:assert/strict';
import { sections, blank, normalise } from '../src/schema.js';
import { ui } from '../src/i18n.js';
import { sample } from '../src/sample.js';
import { profile } from '../src/layout/profile.js';
import { deck } from '../src/layout/deck.js';
import { contrast, palette } from '../src/colour.js';

// Close to the real fonts, erring wide.
const measure = (s, font, size) => [...String(s)].reduce((w, c) => w + (/[ilj.,'’ ]/.test(c) ? 0.3 : /[mwMW@]/.test(c) ? 0.9 : /[A-Z0-9]/.test(c) ? 0.68 : 0.56), 0) * size * (font === 'serif' ? 0.85 : 1);

const words = 'membina kitchens yang tahan twenty tahun untuk every home ';
const PNG = 'data:image/png;base64,iVBORw0KGgo=';
const fill = (f) => (f.type === 'image' ? PNG : f.key === 'clients' ? 'Contoh Electronics Sdn. Bhd.\n'.repeat(20) : words.repeat(20)).slice(0, f.type === 'image' ? undefined : f.max);
function full(change = (f, v) => v) {
  const d = blank();
  for (const s of sections) for (const f of s.fields) {
    d[f.key] = f.type === 'list' ? Array.from({ length: f.most }, () => Object.fromEntries(f.fields.map((g) => [g.key, change(g, fill(g))]))) : change(f, fill(f));
  }
  return d;
}

function check(doc, label) {
  doc.pages.forEach((page, n) => {
    const at = `${label}, page ${n + 1} (${page.section})`;
    for (const it of page.items) {
      assert.ok(Number.isFinite(it.x + it.y + it.w + it.h), `${at}: a box has no place`);
      assert.ok(it.x >= -0.01 && it.y >= -0.01 && it.x + it.w <= doc.width + 0.01 && it.y + it.h <= doc.height + 0.01, `${at}: "${(it.value || it.kind).slice(0, 40)}" runs off the page (${it.y + it.h} of ${doc.height})`);
    }
    const texts = page.items.filter((it) => it.kind === 'text').map((it) => ({ ...it, right: it.x + Math.max(...it.lines.map((l) => measure(l, it.font, it.size))) }));
    texts.forEach((a, i) => texts.slice(i + 1).forEach((b) => {
      const apart = a.right <= b.x + 1 || b.right <= a.x + 1 || a.y + a.h <= b.y + 1 || b.y + b.h <= a.y + 1 || a.align === 'right' || b.align === 'right';
      assert.ok(apart, `${at}: "${a.value.slice(0, 30)}" overlaps "${b.value.slice(0, 30)}"`);
    }));
  });
}

const cases = {
  'longest answers': full(),
  'longest answers, no pictures': full((f, v) => (f.type === 'image' ? '' : v)),
  'one unbroken word': full((f, v) => (f.type === 'image' ? '' : 'W'.repeat(f.max))),
  'name only': { ...blank(), name: 'Contoh' },
  nothing: blank(),
  'English example': normalise(sample.en),
  'Malay example': normalise(sample.ms),
};
for (const [label, data] of Object.entries(cases)) {
  for (const heading of ['sans', 'serif']) {
    test(`everything stays on the page: ${label}, ${heading}`, () => {
      const d = { ...data, look: { ...data.look, heading } };
      check(profile(d, measure), 'profile');
      check(deck(d, measure), 'deck');
    });
  }
}

test('empty answers add no pages', () => {
  assert.equal(profile({ ...blank(), name: 'Contoh' }, measure).pages.length, 1);
  assert.equal(deck({ ...blank(), name: 'Contoh' }, measure).pages.length, 1);
});

test('both languages have a label for every question', () => {
  const keys = sections.flatMap((s) => s.fields.flatMap((f) => [f.key, ...(f.fields || []).map((g) => `${f.key}.${g.key}`)]));
  for (const lang of ['en', 'ms']) for (const k of keys) assert.ok(ui[lang].fields[k]?.[0], `${lang}: ${k}`);
  assert.deepEqual(Object.keys(ui.en).sort(), Object.keys(ui.ms).sort());
});

test('the examples fit the form’s own limits', () => {
  for (const lang of ['en', 'ms']) {
    const clean = normalise(sample[lang]);
    for (const [k, v] of Object.entries(sample[lang])) assert.deepEqual(clean[k], v, `${lang}: ${k}`);
  }
});

test('a saved copy can’t bring in anything but words and pictures', () => {
  const d = normalise({ name: { a: 1 }, logo: 'https://example.com/x.png', cover: 'data:image/svg+xml;base64,AAAA', services: 'no', team: [null, { name: 'A', extra: 1 }], look: { colour: 'red;}', heading: 'x' }, other: 1 });
  assert.equal(d.name, '');
  assert.equal(d.logo, '');
  assert.equal(d.cover, '');
  assert.deepEqual(d.services, []);
  assert.deepEqual(d.team[1], { name: 'A', role: '', detail: '', photo: '' });
  assert.equal(d.look.colour, blank().look.colour);
  assert.equal('other' in d, false);
});

test('text is readable on any colour', () => {
  for (const colour of ['#ffffff', '#000000', '#ffff00', '#e8b321', '#808080', '#767676', '#ff0000', '#00ff88', '#1f3fbf']) {
    const p = palette(colour);
    assert.ok(contrast(p.on, colour) >= 4.5, `${colour} title`);
    assert.ok(contrast(p.onSoft, colour) >= 4.4, `${colour} small text`);
    assert.ok(contrast(p.strong, '#ffffff') >= 4.5, `${colour} on white`);
  }
});
