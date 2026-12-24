// Cuts a picture to the shape of its box, because PDF and PowerPoint place whole pictures only.
const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

export async function placed(item) {
  const img = await load(item.src);
  const { naturalWidth: iw, naturalHeight: ih } = img;
  if (item.fit === 'contain') {
    const k = Math.min(item.w / iw, item.h / ih);
    return { src: item.src, x: item.x, y: item.y + (item.h - ih * k) / 2, w: iw * k, h: ih * k };
  }
  const k = Math.max(item.w / iw, item.h / ih);
  const sw = item.w / k, sh = item.h / k;
  const canvas = document.createElement('canvas');
  const scale = Math.min(1, 1600 / sw);
  canvas.width = Math.max(1, Math.round(sw * scale));
  canvas.height = Math.max(1, Math.round(sh * scale));
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, 0, 0, canvas.width, canvas.height);
  return { src: canvas.toDataURL('image/jpeg', 0.86), x: item.x, y: item.y, w: item.w, h: item.h };
}
