// Шаги, тренировки, кольца и награды: только расчёты, без экрана.
import { add, monday, isDate, iso } from './plan.js';

export const SPORT = { walk: 'Ходьба', run: 'Бег', swim: 'Плавание', box: 'Бокс', bike: 'Велосипед', other: 'Другое' };
export const sportOf = k => SPORT[k] || SPORT.other;
export const trMin = r => (r.tr || []).reduce((a, x) => a + (+x.m || 0), 0);
export const moved = r => (+r.walk || 0) + trMin(r); // минуты за день: прогулки и тренировки

/* ── Шаги ── */
export const clean = s => ({ d: s?.d || {}, m: s?.m || {}, ...(s?.goal ? { goal: s.goal } : {}) });
// Текст из команды «Шаги»: по числу на день, старые сверху, последнее число за сегодня. Формат «5432 count», «5 432» или «5,432».
export function parseSteps(text, today = iso(new Date())) {
  const L = String(text ?? '').split(/[\n;]+/).map(s => s.trim()).filter(Boolean);
  if (!L.length || L.length > 40) return null;
  const v = [];
  for (const s of L) {
    const m = s.match(/^(\d[\d\s\u00a0\u202f.,]*)\s*[^\d]{0,14}$/); if (!m) return null;
    let n = m[1].replace(/[\s\u00a0\u202f]/g, '').replace(/[.,]+$/, '');
    n = /^\d{1,3}([.,]\d{3})+$/.test(n) ? n.replace(/[.,]/g, '') : n.replace(',', '.');
    const x = Math.round(Number(n)); if (!Number.isFinite(x) || x < 0 || x > 100000) return null;
    v.push(x);
  }
  // Первый из восьми дней неполный: команда берёт последние 7 суток от текущего часа.
  const t = v.slice(-7), out = {}; t.forEach((n, i) => { if (n) out[add(today, i - t.length + 1)] = n; });
  return Object.keys(out).length ? out : null;
}
// Здоровье главнее записанного руками. Самый ранний день в отчёте может быть неполным: он не уменьшает уже полученное.
export function mergeSteps(s, days) {
  const o = clean(s), d = { ...o.d }, m = { ...o.m }, first = Object.keys(days).sort()[0];
  for (const [k, n] of Object.entries(days)) { d[k] = k === first && !m[k] ? Math.max(d[k] || 0, n) : n; delete m[k]; }
  return { ...o, d, m };
}
// Ответ почтового ящика ntfy: последнее сообщение новее уже прочитанного.
export function mail(text, after = 0) {
  let out = null;
  for (const l of String(text ?? '').split('\n')) { let j = null; try { j = JSON.parse(l); } catch { continue; } if (j?.event === 'message' && j.time > after && typeof j.message === 'string') out = { t: j.time, text: j.message }; }
  return out;
}
// После полуночи сегодняшнего числа в отчёте может ещё не быть: сверяем с тем, что уже знаем о прошлых днях.
export function receive(s, text, today) {
  const a = parseSteps(text, today), b = parseSteps(text, add(today, -1)); if (!a) return null;
  const o = clean(s), hit = x => Object.entries(x).filter(([k, n]) => k < add(today, -1) && !o.m[k] && o.d[k] === n).length;
  return mergeSteps(s, hit(b) > hit(a) ? b : a);
}
export const avg = a => (a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : 0);
export const span = (s, from, n) => Array.from({ length: n }, (_, i) => clean(s).d[add(from, i)] || 0);
// Цель растёт от твоей прошлой недели на 500 шагов, ориентир 7 000.
export function stepGoal(s, d) {
  if (s?.goal) return s.goal;
  const v = span(s, add(monday(d), -7), 7).filter(Boolean); if (v.length < 3) return 5000;
  const a = avg(v); return a >= 7000 ? Math.min(10000, Math.floor(a / 500) * 500) : Math.max(3000, Math.min(7000, Math.round(a / 500) * 500 + 500));
}
// Сравнение: последние 7 полных дней и 7 дней до них.
export function trend(s, d) {
  const a = span(s, add(d, -7), 7).filter(Boolean), b = span(s, add(d, -14), 7).filter(Boolean);
  return { a: avg(a), by: a.length >= 3 && b.length >= 3 ? avg(a) - avg(b) : null };
}
export const weeks = (s, d, n = 5) => Array.from({ length: n }, (_, i) => { const m = add(monday(d), (i - n + 1) * 7); return { m, v: avg(span(s, m, 7).filter((x, k) => x && (add(m, k) !== d || i === n - 1))) }; });

/* ── Награды ── */
export function awards(days, s) { // days: [[дата, запись дня]]
  let tr = 0, str = 0, act = 0, min = 0; const wk = {};
  for (const [d, r] of days) { const m = moved(r); tr += (r.tr || []).length + (r.done?.f ? 1 : 0); str += r.done?.f ? 1 : 0; act += m >= 10 || r.done?.f ? 1 : 0; min += m; wk[monday(d)] = (wk[monday(d)] || 0) + m; }
  const top = Math.max(0, ...Object.values(clean(s).d)), week = Math.max(0, ...Object.values(wk));
  return [['1', 'Первая тренировка', tr, 1], ['7к', 'Шагов за день', top, 7000], ['150', 'Минут за неделю', week, 150], ['10', 'Силовых', str, 10], ['30', 'Дней в движении', act, 30], ['50', 'Часов в движении', Math.floor(min / 60), 50]].map(x => ({ big: x[0], n: x[1], have: x[2], need: x[3], on: x[2] >= x[3] }));
}

export function checkSteps(s) { // из файла копии
  const o = clean(s), d = {}, m = {};
  for (const [k, n] of Object.entries(o.d)) if (isDate(k) && +n > 0 && +n <= 100000) { d[k] = Math.round(+n); if (o.m[k]) m[k] = 1; }
  return { d, m, ...(o.goal >= 1000 && o.goal <= 50000 ? { goal: Math.round(+o.goal) } : {}) };
}
