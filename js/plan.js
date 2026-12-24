// Все расчёты плана: без экрана и без хранения, поэтому их легко проверять тестами.
import { ING, R, DEPT } from './data.js';

const p2 = n => String(n).padStart(2, '0');
export const iso = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
export const toD = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const add = (s, n) => { const d = toD(s); d.setDate(d.getDate() + n); return iso(d); };
export const diff = (a, b) => Math.round((toD(b) - toD(a)) / 864e5);
export const dow = s => (toD(s).getDay() + 6) % 7; // 0 = понедельник
export const monday = s => add(s, -dow(s));
export const isDate = s => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && iso(toD(s)) === s;
// День заканчивается в 4 утра: стакан воды в 00:30 относится ещё к прошедшему дню.
export const logicalToday = (now = new Date()) => iso(new Date(now.getTime() - 4 * 36e5));
export const mins = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
export const hhmm = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; return p2(Math.floor(m / 60)) + ':' + p2(m % 60); };
export const ru = (v, k = 1) => v.toLocaleString('ru-RU', { maximumFractionDigits: k });
export const pl = (n, a, b, c) => { const m = Math.abs(n) % 100, k = m % 10; return m > 10 && m < 20 ? c : k === 1 ? a : k > 1 && k < 5 ? b : c; };

export const DEFAULT = {
  v: 1, height: null, weight: null, age: null, goal: null, energy: 0, soda: 0, volE: 500, volS: 500,
  days: [0, 1, 2, 3, 4], from: '09:00', to: '18:00', wake: '07:30', bed: '23:00', flex: false, train: [1, 5],
  ill: [], meds: false, medsText: '', pain: [], avoid: [], avoidText: '', cook: 45, oven: true,
  water: 2000, waterAsk: false, glass: 250, start: null
};
export const ILL = { bp: 'Давление', heart: 'Сердце', kid: 'Почки', edema: 'Отёки', dia: 'Диабет', gut: 'Желудок', joint: 'Суставы', other: 'Другое' };
export const PAIN = { knee: 'Колени', back: 'Спина', neck: 'Шея', sh: 'Плечи', foot: 'Стопы' };

export const needWaterDoctor = p => p.ill.some(x => ['heart', 'kid', 'edema'].includes(x));
export const needDoctor = p => p.ill.length > 0 || p.meds;
export const noCoffee = p => p.ill.some(x => ['bp', 'heart'].includes(x));
// Норма воды: при сердце, почках и отёках число появляется только после ответа врача.
export const waterGoal = p => (needWaterDoctor(p) && !p.waterAsk ? null : p.water);

/* ── Недели и банки: считаем в миллилитрах, потому что банки бывают разные ── */
export const week = (p, d) => { const n = diff(monday(p.start || d), monday(d)) / 7; return n < 0 || d < (p.start || d) ? 0 : n + 1; };
export const upgrade = p => { const v = p.vol || 500, q = { ...DEFAULT, ...p }; if (p.volE === undefined) q.volE = v; if (p.volS === undefined) q.volS = v; delete q.vol; return q; };
export const baseMl = p => (p.energy || 0) * p.volE + (p.soda || 0) * p.volS; // сколько выпивает в день сейчас
const r50 = x => Math.round(x / 50) * 50;
// Каждую неделю на одну «дневную норму» меньше, к седьмой неделе ноль.
export const weekMl = (p, w) => (w < 1 ? null : r50(Math.max(0, baseMl(p) * (7 - Math.min(w, 7)))));
export const drunk = (r, p) => (r.cans || []).reduce((a, c) => a + (c.v || (c.k === 's' ? p.volS : p.volE)), 0);
export const energyMl = (r, p) => (r.cans || []).filter(c => c.k !== 's').reduce((a, c) => a + (c.v || p.volE), 0);
// Обычный энергетик: 80 мг кофеина на банку 250 мл (EFSA). Значит, 400 мг набирается за 1,25 л.
export const CAFF = 0.32, CAFF_ML = 1250;
// План на календарную неделю: если старт не в понедельник, берём только оставшиеся дни.
export function planMl(p, m) { const w = week(p, add(m, 6)); if (!w) return null; const first = Math.max(0, Math.min(6, diff(m, p.start))); return r50(weekMl(p, w) * (7 - first) / 7); }
// Сколько можно сегодня: остаток недели делится на оставшиеся дни. Перебор просто уменьшает остаток.
export function todayMl(p, d, mlOf) {
  const w = week(p, d);
  if (!w || !baseMl(p)) return null;
  let used = 0; const m = monday(d), i = dow(d), first = Math.max(0, Math.min(6, diff(m, p.start)));
  for (let k = first; k < i; k++) used += mlOf(add(m, k));
  return Math.max(0, Math.ceil((planMl(p, m) - used) / (7 - i) / 50) * 50);
}
export const walkGoal = (p, d) => { const w = week(p, d); return w < 2 ? 10 : Math.min(45, 10 + (w - 1) * 5); };

/* ── Меню ── */
const stem = w => w.slice(0, Math.max(3, w.length - 2));
export function blockedBy(p, id) {
  const r = R[id], words = (p.avoidText || '').toLowerCase().split(/[,;\n]+/).map(x => x.trim()).filter(x => x.length > 2).map(stem);
  for (const k of Object.keys(r.i)) {
    const g = ING[k];
    if ([...g[3]].some(t => p.avoid.includes(t))) return g[0];
    if (words.some(w => g[0].toLowerCase().includes(w))) return g[0];
  }
  if (words.some(w => (r.sp || '').includes(w))) return r.sp;
  if (r.o && !p.oven) return 'духовка';
  return '';
}
// Время готовки ограничивает меню, но в выходные можно готовить дольше.
const limit = (p, d) => (dow(d) > 4 ? Math.max(p.cook, 90) : p.cook);
const poolCache = new Map();
function pool(p, kind, set, lim) {
  const key = [kind, set, lim, p.avoid.join(''), p.avoidText, p.oven].join('|');
  if (poolCache.has(key)) return poolCache.get(key);
  const ok = Object.keys(R).filter(id => R[id].k === kind && !R[id].mine && !blockedBy(p, id));
  // Если быстрых блюд мало, берём десять самых быстрых: неделя всё равно без повторов.
  const fit = ok.filter(id => R[id].t <= lim), base = fit.length >= 7 ? fit : [...ok].sort((x, y) => R[x].t - R[y].t).slice(0, 10);
  let own = base.filter(id => R[id].s === set);
  if (own.length < 7) own = own.concat(base.filter(id => R[id].s !== set));
  poolCache.set(key, own);
  return own;
}
export const setOf = d => (toD(d).getMonth() % 2 ? 'b' : 'a'); // январь А, февраль Б, март А …
const EPOCH = '2026-01-05';
// Блюда идут по кругу; если в будни выпало долгое, берём следующее, которого не было на этой неделе.
const weekCache = new Map();
function weekMenu(p, m) {
  const key = m + JSON.stringify([p.avoid, p.avoidText, p.oven, p.cook]);
  if (weekCache.has(key)) return weekCache.get(key);
  const out = [], n = diff(EPOCH, m) / 7;
  for (const kind of ['b', 'm']) {
    const used = new Set();
    const order = [5, 6, 0, 1, 2, 3, 4]; // выходные первыми: им достаются долгие блюда
    for (const i of order) {
      const d = add(m, i), set = setOf(d), list = pool(p, kind, set, kind === 'b' ? (i > 4 ? 60 : Math.min(30, p.cook)) : limit(p, d));
      let pick = null;
      if (list.length) {
        const from = (n * 7 + i) % list.length;
        for (let k = 0; k < list.length && !pick; k++) { const id = list[(from + k) % list.length]; if (!used.has(id)) pick = id; }
        pick = pick || list[from];
      }
      if (pick) used.add(pick);
      (out[i] = out[i] || {})[kind] = pick;
    }
  }
  weekCache.set(key, out);
  return out;
}
export function dish(p, d, slot, swaps = {}) {
  const own = swaps[d + '-' + slot];
  if (own && R[own]) return own;
  if (slot === 'b') return weekMenu(p, monday(d))[dow(d)].b;
  if (slot === 'd') return weekMenu(p, monday(d))[dow(d)].m;
  return dish(p, add(d, -1), 'd', swaps); // обед в контейнере = вчерашний ужин
}
export const lunchFromDinner = (d, swaps = {}) => !swaps[d + '-l'];
// В день старта вчерашнего ужина ещё нет: первый обед готовим отдельно.
export const boxed = (p, d, swaps = {}) => lunchFromDinner(d, swaps) && d !== p.start;
export const portions = (d, slot, swaps = {}) => (slot === 'd' && lunchFromDinner(add(d, 1), swaps) ? 2 : 1);
export function options(p, kind) { return Object.keys(R).filter(id => R[id].k === kind && !blockedBy(p, id)); }

export function shopping(p, m, swaps = {}) {
  const sum = {};
  const put = (id, q) => { if (id) for (const [k, v] of Object.entries(R[id].i)) sum[k] = (sum[k] || 0) + v * q; };
  for (let i = 0; i < 7; i++) {
    const d = add(m, i);
    if (p.start && d < p.start && monday(p.start) === m) continue; // до старта продукты не нужны
    put(dish(p, d, 'b', swaps), 1);
    put(dish(p, d, 'd', swaps), portions(d, 'd', swaps));
    if (!boxed(p, d, swaps)) put(dish(p, d, 'l', swaps), 1);
  }
  return DEPT.map((name, i) => ({ name, items: Object.keys(ING).filter(k => sum[k] && ING[k][2] === i && k !== 'salt').map(k => ({ k, name: ING[k][0], amount: shopAmount(k, sum[k]) })) })).filter(g => g.items.length);
}

/* ── Граммы ── */
const FR = ['', '¼', '½', '¾'];
const frac = q => { const w = Math.floor(q + 1e-6), f = Math.round((q - w) * 4); return f === 4 ? String(w + 1) : (w || (f ? '' : '0')) + FR[f]; };
export function amount(k, q) {
  const u = ING[k][1];
  if (u === 'г') return q >= 1000 ? ru(q / 1000, 2) + ' кг' : ru(q, q < 10 ? 1 : 0) + ' г';
  if (u === 'мл') return q >= 1000 ? ru(q / 1000, 2) + ' л' : ru(q, 0) + ' мл';
  return frac(q) + ' ' + u;
}
export function hint(k, q) { // сколько это «на глаз»
  if (k === 'oil' || k === 'soy') return q < 15 ? ru(Math.round(q / 5 * 2) / 2) + ' ч. л.' : ru(Math.round(q / 15 * 2) / 2) + ' ст. л.';
  if (k === 'salt') { const f = Math.round(q / 6 * 4) / 4; return f < 0.25 ? 'щепотка' : frac(f) + ' ч. л.'; }
  if (k === 'bread') { const n = Math.round(q / 30); return n + ' ' + pl(n, 'ломтик', 'ломтика', 'ломтиков'); }
  const w = ING[k][4];
  if (w) { const n = Math.max(0.5, Math.round(q / w * 2) / 2); return '≈ ' + frac(n) + ' шт.'; }
  return '';
}
export function shopAmount(k, q) {
  const u = ING[k][1];
  if (u === 'г') { const r = Math.ceil(q / 10) * 10; return r >= 1000 ? ru(Math.ceil(r / 50) / 20, 2) + ' кг' : r + ' г'; }
  if (u === 'мл') { const r = Math.ceil(q / 10) * 10; return r >= 1000 ? ru(Math.ceil(r / 100) / 10) + ' л' : r + ' мл'; }
  return Math.ceil(q - 1e-6) + ' ' + u;
}
export function stepText(id, i, n) { // [кусок, это граммы?]
  const r = R[id], s = Array.isArray(r.d[i]) ? r.d[i][0] : r.d[i], out = [];
  let at = 0;
  for (const m of s.matchAll(/\{(w:)?(\w+)\}/g)) {
    out.push([s.slice(at, m.index), false]);
    out.push([m[1] ? ru(+m[2] * n, 0) + ' мл' : amount(m[2], r.i[m[2]] * n), true]);
    at = m.index + m[0].length;
  }
  out.push([s.slice(at), false]);
  return out;
}
export const stepMin = (id, i) => (Array.isArray(R[id].d[i]) ? R[id].d[i][1] : 0);

/* ── День по времени ── */
export const isWork = (p, d, over) => (over === undefined || over === null ? p.days.includes(dow(d)) : over);
// Если отметил подъём, день сдвигается под реальное время.
export const awake = (p, rec = {}) => (p.flex && rec.sl?.b ? { ...p, wake: rec.sl.b } : p);
export function dayItems(p0, d, rec = {}, swaps = {}, x = {}) {
  const p = awake(p0, rec), work = isWork(p, d, rec.work), wake = mins(p.wake), off = t => (mins(t) - wake + 1440) % 1440;
  let bed = off(p.bed) || 960; if (bed < 300) bed = 300;
  let a = off(p.from); if (a > 900) a = 0; // встал уже после начала работы
  const z = off(p.to) <= a ? a + 480 : off(p.to);
  const lunch = Math.max(60, work ? Math.min(a + 240, bed - 360) : Math.min(330, bed - 360));
  const dinner = Math.max(lunch + 120, Math.min(work ? z + 90 : 690, bed - 150));
  const name = s => { if (rec.out?.[s]) return rec.out[s].n; const id = dish(p, d, s, swaps); return id ? R[id].n : 'Своё блюдо'; };
  const g = walkGoal(p, d), eat = (s, t) => (rec.out?.[s] ? 'Не из меню' : t);
  const L = [
    { k: 'w', o: 0, n: 'Проснулся, стакан воды', s: '' },
    x.weigh && { k: 'v', o: 10, n: 'Взвеситься', s: 'До еды' },
    { k: 'b', o: 30, n: name('b'), s: eat('b', 'Завтрак'), meal: 'b' },
    work && { k: 's', o: Math.round(a + (lunch - a) / 2), n: 'Разминка у стола', s: '3 минуты' },
    { k: 'l', o: lunch, n: name('l'), s: eat('l', boxed(p, d, swaps) ? 'Обед из контейнера' : 'Обед'), meal: 'l' },
    { k: 'g', o: lunch + (work ? 40 : 120), n: 'Прогулка', s: g + ' минут' },
    x.train && { k: 'f', o: work ? Math.min(z + 45, dinner - 30) : lunch + 210, n: 'Силовая', s: x.train + ' минут' },
    { k: 'd', o: dinner, n: name('d'), s: eat('d', 'Ужин'), meal: 'd' },
    lunchFromDinner(add(d, 1), swaps) && { k: 'c', o: dinner + 45, n: 'Собрать контейнер', s: 'Обед на завтра' },
    x.sum && { k: 'q', o: Math.max(dinner + 60, bed - 60), n: 'Итоги недели', s: '' },
    { k: 'z', o: bed, n: 'Лечь спать', s: '' }
  ].filter(Boolean).sort((m, n) => m.o - n.o);
  return L.map(i => ({ ...i, t: hhmm(wake + i.o), done: i.k === 'g' ? (rec.walk || 0) >= g : i.k === 'v' ? !!x.weighed : !!(rec.done || {})[i.k] }));
}
// Дело «сейчас»: последнее наступившее, а если оно сделано, то следующее. Пропущенное утром не висит долгом.
export function current(items, p, now = new Date()) {
  const wake = mins(p.wake), m = now.getHours() * 60 + now.getMinutes();
  if (m >= 240 && m < wake) return items.findIndex(x => !x.done);
  const o = (m - wake + 1440) % 1440;
  let i = -1;
  items.forEach((x, k) => { if (x.o <= o + 10) i = k; });
  if (i >= 0 && !items[i].done) return i;
  return items.findIndex((x, k) => k > i && !x.done);
}

/* ── Свои блюда: добавляем в общий список, и граммы, покупки и замены работают сами ── */
const UN = { 'кг': ['г', 1000], 'г': ['г', 1], 'гр': ['г', 1], 'л': ['мл', 1000], 'мл': ['мл', 1], 'шт': ['шт', 1] };
export function parseLine(s) {
  const m = s.trim().match(/^(.+?)[\s,:–-]+(\d+(?:[.,]\d+)?)\s*(кг|гр|г|мл|л|шт)?\.?$/i);
  if (!m) return s.trim() ? { n: s.trim(), q: 0, u: '' } : null;
  const [u, k] = UN[(m[3] || 'шт').toLowerCase()];
  return { n: m[1].trim(), q: parseFloat(m[2].replace(',', '.')) * k, u };
}
const isMine = k => /^my\d/.test(k);
const plain = s => String(s ?? '').replace(/[<>&"{}]/g, '');
export function syncMine(list) {
  for (const k of Object.keys(R)) if (isMine(k)) delete R[k];
  for (const k of Object.keys(ING)) if (isMine(k)) delete ING[k];
  for (const x of list || []) {
    if (!/^my\d+$/.test(x.id)) continue;
    const i = {}, sp = [], n = Math.max(1, +x.p || 1);
    plain(x.i).split('\n').map(parseLine).forEach((l, j) => {
      if (!l) return;
      if (!l.q) return sp.push(l.n.toLowerCase());
      // Знакомый продукт складывается в покупках с такими же из меню.
      const w = l.n.toLowerCase(), hit = Object.keys(ING).find(k => !isMine(k) && ING[k][1] === l.u && (ING[k][0].toLowerCase() === w || ING[k][0].toLowerCase().split(/[ ,]/)[0] === w));
      const k = hit || x.id + '_' + j; if (!hit) ING[k] = [l.n, l.u, 4, ''];
      i[k] = (i[k] || 0) + l.q / n;
    });
    R[x.id] = { n: plain(x.n) || 'Моё блюдо', t: +x.t || 20, s: 'my', k: x.k === 'b' ? 'b' : 'm', art: 'own:', i, d: plain(x.d).split('\n').map(s => s.trim()).filter(Boolean), sp: sp.join(', '), mine: 1, ph: /^data:image\/(jpeg|webp|png);base64,[\w+/=]+$/.test(x.ph || '') ? x.ph : '' };
  }
  poolCache.clear(); weekCache.clear();
}

/* ── Проверка копии из файла ── */
export function checkBackup(o) {
  if (!o || o.app !== 'den' || typeof o.data !== 'object' || !o.data || Array.isArray(o.data)) return null;
  const out = {};
  for (const [k, v] of Object.entries(o.data)) if (/^(profile|settings|swaps|weights|mine|gear|steps|day-\d{4}-\d\d-\d\d|shop-\d{4}-\d\d-\d\d|step-\d{4}-\d\d-\d\d)$/.test(k) && v && typeof v === 'object') out[k] = v;
  // Числа проверяем здесь, чтобы битый файл не сломал экраны.
  if (out.weights) out.weights = { l: (Array.isArray(out.weights.l) ? out.weights.l : []).filter(x => x && isDate(x.d)).map(x => ({ d: x.d, ...(x.kg >= 40 && x.kg <= 300 ? { kg: +x.kg } : {}), ...(x.w >= 50 && x.w <= 220 ? { w: +x.w } : {}) })).filter(x => x.kg || x.w) };
  if (out.mine) out.mine = { l: (Array.isArray(out.mine.l) ? out.mine.l : []).filter(x => x && /^my\d+$/.test(x.id)) };
  return out.profile ? out : null;
}
