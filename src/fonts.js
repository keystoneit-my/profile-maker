import { families } from './render/svg.js';

export const fontUrls = {
  sans: new URL('./fonts/InstrumentSans-Regular.ttf', import.meta.url).href,
  bold: new URL('./fonts/InstrumentSans-Bold.ttf', import.meta.url).href,
  serif: new URL('./fonts/InstrumentSerif-Regular.ttf', import.meta.url).href,
};

let ready;
export function loadFonts() {
  ready ??= Promise.all(Object.entries(fontUrls).map(async ([key, url]) => {
    const face = await new FontFace(families[key], `url("${url}")`).load();
    document.fonts.add(face);
  })).then(() => {
    const ctx = document.createElement('canvas').getContext('2d');
    ctx.fontKerning = 'none';
    return (value, font = 'sans', size = 10) => { ctx.font = `100px "${families[font]}"`; return (ctx.measureText(value).width * size) / 100; };
  });
  return ready;
}

// The bundled fonts cover Latin letters only (English and Malay).
export const UNPRINTABLE = /[^\u0000-\u024f\u2010-\u2027\u2030-\u203a\u20ac\u2122\u2212\s]/u;
const STRIP = new RegExp(UNPRINTABLE.source, 'gu');
export function printable(data) {
  if (typeof data === 'string') return data.startsWith('data:image/') ? data : data.replace(STRIP, '');
  if (Array.isArray(data)) return data.map(printable);
  if (data && typeof data === 'object') return Object.fromEntries(Object.entries(data).map(([k, v]) => [k, printable(v)]));
  return data;
}
