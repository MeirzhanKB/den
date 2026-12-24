// Хранение только на телефоне: IndexedDB. Всё читается в память при запуске и пишется сразу при изменении.
const NAME = 'den', ST = 'kv', mem = new Map();
let db = null, onFail = () => {};

const open = () => new Promise((ok, bad) => {
  const r = indexedDB.open(NAME, 1);
  r.onupgradeneeded = () => r.result.createObjectStore(ST);
  r.onsuccess = () => { db = r.result; db.onclose = () => { db = null; }; db.onversionchange = () => { db.close(); db = null; }; ok(db); };
  r.onerror = () => bad(r.error);
  r.onblocked = () => bad(new Error('blocked'));
});

// iOS может закрыть базу, пока приложение свёрнуто: одна повторная попытка на новом соединении.
async function tx(mode, fn) {
  for (let i = 0; ; i++) {
    try {
      if (!db) await open();
      return await new Promise((ok, bad) => {
        const t = db.transaction(ST, mode), out = fn(t.objectStore(ST));
        t.oncomplete = () => ok(out && 'result' in out ? out.result : undefined);
        t.onerror = t.onabort = () => bad(t.error);
      });
    } catch (e) {
      try { db && db.close(); } catch { /* уже закрыта */ }
      db = null;
      if (i) throw e;
    }
  }
}

export const failed = fn => { onFail = fn; };
export async function load() {
  const keys = await tx('readonly', s => s.getAllKeys());
  const vals = await tx('readonly', s => s.getAll());
  mem.clear();
  keys.forEach((k, i) => mem.set(k, vals[i]));
}
export const get = (k, d) => (mem.has(k) ? mem.get(k) : d);
export function set(k, v) {
  mem.set(k, v);
  return tx('readwrite', s => s.put(v, k)).catch(e => { onFail(e); });
}
export const dump = () => Object.fromEntries(mem);
export async function replaceAll(o) {
  await tx('readwrite', s => { s.clear(); for (const [k, v] of Object.entries(o)) s.put(v, k); });
  mem.clear();
  for (const [k, v] of Object.entries(o)) mem.set(k, v);
}
