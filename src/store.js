// Work in progress is kept in this browser only (IndexedDB, because photos outgrow localStorage).
const open = () => new Promise((ok, no) => {
  const r = indexedDB.open('profile-maker', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('drafts');
  r.onsuccess = () => ok(r.result);
  r.onerror = () => no(r.error);
});
const run = async (mode, act) => {
  const db = await open();
  try {
    return await new Promise((ok, no) => {
      const tx = db.transaction('drafts', mode);
      const r = act(tx.objectStore('drafts'));
      tx.oncomplete = () => ok(r.result);
      tx.onerror = () => no(tx.error);
      tx.onabort = () => no(tx.error);
    });
  } finally { db.close(); }
};
export const readDraft = () => run('readonly', (s) => s.get('current')).catch(() => null);
export const saveDraft = (data) => run('readwrite', (s) => s.put(data, 'current')).then(() => true, () => false);
export const clearDraft = () => run('readwrite', (s) => s.delete('current')).catch(() => null);

// Shrinks a chosen photo before keeping it. A logo stays PNG so a clear background stays clear.
export async function readImage(file, { keepShape = false } = {}) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const most = keepShape ? 800 : 1600;
    const w = img.naturalWidth || 800, h = img.naturalHeight || 800;
    const k = Math.min(1, most / Math.max(w, h));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(w * k));
    canvas.height = Math.max(1, Math.round(h * k));
    const ctx = canvas.getContext('2d');
    if (!keepShape) { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height); }
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return keepShape ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.85);
  } finally { URL.revokeObjectURL(url); }
}
