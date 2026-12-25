import test from 'node:test';
import assert from 'node:assert/strict';
import { sections, blank, normalise } from '../src/schema.js';
import { ui } from '../src/words.js';
import { sample } from '../src/sample.js';
import { profile } from '../src/layout/profile.js';
import { deck } from '../src/layout/deck.js';
import { contrast, palette } from '../src/colour.js';

// Close to the real fonts, erring wide.
const measure = (s, font, size) => [...String(s)].reduce((w, c) => w + (/[ilj.,'’ ]/.test(c) ? 0.3 : /[mwMW@]/.test(c) ? 0.9 : /[A-Z0-9]/.test(c) ? 0.68 : 0.56), 0) * size * (font === 'serif' ? 0.85 : 1);

const words = 'building kitchens that last twenty years for every home ';
const PNG = 'data:image/png;base64,iVBORw0KGgo=';
const fill = (f) => (f.type === 'image' ? PNG : f.key === 'clients' ? 'Example Electronics Sdn. Bhd.\n'.repeat(20) : words.repeat(20)).slice(0, f.type === 'image' ? undefined : f.max);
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
  'name only': { ...blank(), name: 'Example' },
  nothing: blank(),
  'the example': normalise(sample),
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
  assert.equal(profile({ ...blank(), name: 'Example' }, measure).pages.length, 1);
  assert.equal(deck({ ...blank(), name: 'Example' }, measure).pages.length, 1);
});

test('there is a label for every question', () => {
  const keys = sections.flatMap((s) => s.fields.flatMap((f) => [f.key, ...(f.fields || []).map((g) => `${f.key}.${g.key}`)]));
  for (const k of keys) assert.ok(ui.fields[k]?.[0], k);
});

test('every typed question has a faded example that fits it', () => {
  const typed = sections.flatMap((s) => s.fields.flatMap((f) => (f.fields ? f.fields.map((g) => [`${f.key}.${g.key}`, g]) : [[f.key, f]]))).filter(([, f]) => f.type !== 'image');
  for (const [k, f] of typed) assert.ok(ui.examples[k] && ui.examples[k].length <= f.max, k);
  assert.equal(Object.keys(ui.examples).length, typed.length);
});

test('the example fits the form’s own limits', () => {
  const clean = normalise(sample);
  for (const [k, v] of Object.entries(sample)) assert.deepEqual(clean[k], v, k);
});

test('work saved by an older version, with a language choice in it, still opens', () => {
  const d = normalise({ ...sample, look: { ...sample.look, lang: 'ms' } });
  assert.deepEqual(d, normalise(sample));
  assert.ok(profile(d, measure).pages.flatMap((p) => p.items).some((it) => it.value === 'About us'));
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
