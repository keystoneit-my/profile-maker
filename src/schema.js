// Every question the form asks, in order. The form, the saved file and the two documents all
// follow this list, so adding a question starts here. Labels are in i18n.js under the same key.
export const text = (key, max, extra = {}) => ({ key, type: 'text', max, ...extra });
const long = (key, max, extra = {}) => ({ key, type: 'long', max, ...extra });
const image = (key, extra = {}) => ({ key, type: 'image', ...extra });
const list = (key, most, fields) => ({ key, type: 'list', most, fields });

// `in` says which document a section feeds: both, or only the deck.
export const sections = [
  { key: 'business', in: 'both', fields: [
    text('name', 70, { required: true }), text('tagline', 110), long('about', 700),
    text('founded', 4, { inputmode: 'numeric' }), text('area', 80), image('logo', { keepShape: true }), image('cover'),
  ] },
  { key: 'offer', in: 'both', fields: [list('services', 6, [text('name', 45), long('detail', 150)])] },
  { key: 'why', in: 'both', fields: [
    list('numbers', 4, [text('value', 12), text('label', 50)]),
    list('strengths', 4, [text('name', 50), long('detail', 180)]),
  ] },
  { key: 'work', in: 'both', fields: [
    list('projects', 6, [text('name', 60), text('client', 60), text('year', 9), long('detail', 220), image('photo')]),
    long('clients', 600),
  ] },
  { key: 'people', in: 'both', fields: [list('team', 6, [text('name', 50), text('role', 50), long('detail', 160), image('photo')])] },
  { key: 'official', in: 'profile', fields: [
    text('regname', 90), text('regno', 40), long('vision', 220), long('mission', 320),
    list('certs', 8, [text('name', 60, { suggest: 'certs' }), text('number', 40), text('until', 20)]),
  ] },
  { key: 'pitch', in: 'deck', fields: [
    text('problem', 100), long('problemDetail', 320), text('solution', 100), long('solutionDetail', 320),
    text('market', 100), long('marketDetail', 320), text('model', 100), long('modelDetail', 320),
    text('plan', 100), long('planDetail', 320), text('ask', 40), long('askDetail', 320),
  ] },
  { key: 'contact', in: 'both', fields: [
    text('person', 60), text('phone', 30, { inputmode: 'tel' }), text('email', 80, { inputmode: 'email' }),
    text('website', 80, { inputmode: 'url' }), long('address', 180),
  ] },
];

export const suggestions = {
  certs: ['SSM', 'MOF (ePerolehan)', 'CIDB', 'SST', 'Halal (JAKIM)', 'HRD Corp', 'SPKK', 'ISO 9001'],
};
export const looks = { heading: ['sans', 'serif'], lang: ['en', 'ms'] };
const DEFAULT_COLOUR = '#1d4a3a';

export const blankItem = (field) => Object.fromEntries(field.fields.map((f) => [f.key, '']));
export function blank() {
  const data = { look: { colour: DEFAULT_COLOUR, heading: 'sans', lang: 'en' } };
  for (const s of sections) for (const f of s.fields) data[f.key] = f.type === 'list' ? [] : '';
  return data;
}

const IMAGE = /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/;
const cleanValue = (f, v) => {
  if (typeof v !== 'string') return '';
  if (f.type === 'image') return IMAGE.test(v) ? v : '';
  return v.slice(0, f.max);
};
// Anything loaded from a file or from an older save goes through here: only known keys, only the
// right kinds of value, never longer than the form allows.
export function normalise(input) {
  const out = blank();
  const from = input && typeof input === 'object' ? input : {};
  for (const s of sections) for (const f of s.fields) {
    const v = from[f.key];
    out[f.key] = f.type === 'list'
      ? (Array.isArray(v) ? v : []).slice(0, f.most).map((item) => Object.fromEntries(f.fields.map((g) => [g.key, cleanValue(g, item?.[g.key])])))
      : cleanValue(f, v);
  }
  const look = from.look || {};
  if (/^#[0-9a-f]{6}$/i.test(look.colour)) out.look.colour = look.colour;
  for (const k of ['heading', 'lang']) if (looks[k].includes(look[k])) out.look[k] = look[k];
  return out;
}
