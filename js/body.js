// Вес, талия, сон и итоги недели: только расчёты.
import { add, diff, mins, planMl, baseMl, walkGoal, waterGoal, ru, pl } from './plan.js';
import { trainDays } from './train.js';
import { moved } from './activity.js';

/* ── Вес ── */
export const sorted = l => [...(l || [])].sort((a, b) => (a.d < b.d ? -1 : 1));
export const kgList = l => sorted(l).filter(x => x.kg > 0);
// Ступени по 5% от стартового веса, последняя ступень: сама цель.
export function steps(p) {
  if (!p.weight) return [];
  const end = p.goal || p.weight * 0.8, out = [];
  for (let k = 1; k < 20; k++) { const v = Math.round(p.weight * (1 - 0.05 * k) * 10) / 10; if (v <= end + 0.5) break; out.push(v); }
  return [...out, Math.round(end * 10) / 10];
}
export const nextStep = (p, kg) => steps(p).find(x => x < kg) ?? null;
// 0 = как на старте, 5 = цель. По этому числу выбирается фигура.
export function stage(p, kg) {
  if (!p.weight || !kg) return 0;
  const end = p.goal || p.weight * 0.8;
  return Math.max(0, Math.min(5, Math.floor((p.weight - kg) / (p.weight - end) * 5 + 1e-6)));
}
// Три недели подряд быстрее 1,5 кг: пора есть больше и показаться врачу.
export function tooFast(l) {
  const L = kgList(l), w = [];
  for (const x of L) if (!w.length || diff(w.at(-1).d, x.d) >= 6) w.push(x);
  if (w.length < 4) return false;
  const t = w.slice(-4);
  return [1, 2, 3].every(i => diff(t[i - 1].d, t[i].d) <= 14 && (t[i - 1].kg - t[i].kg) / (diff(t[i - 1].d, t[i].d) / 7) > 1.5);
}

/* ── Сон ── */
// Время «лёг» приходит из вчерашней отметки, «встал» из утренней. Оба можно поправить руками.
export function sleepOf(cur = {}, prev = {}) {
  const a = cur.sl?.a || prev.bed || null, b = cur.sl?.b || null;
  if (!a || !b) return { a, b, h: null };
  const h = ((mins(b) - mins(a) + 1440) % 1440) / 60;
  return { a, b, h: h > 0 && h < 18 ? h : null };
}
export const MOOD = ['Плохо', 'Так себе', 'Нормально', 'Хорошо', 'Отлично'];

/* ── Итоги недели ── */
export function summary(p, m, rec) {
  const from = p.start && p.start > m && p.start <= add(m, 6) ? diff(m, p.start) : 0, ds = [0, 1, 2, 3, 4, 5, 6].slice(from).map(i => add(m, i)), rs = ds.map(rec), n = ds.length;
  const sum = f => rs.reduce((a, r) => a + f(r), 0), g = waterGoal(p);
  const o = {
    n, water: g ? sum(r => ((r.ml || 0) >= g ? 1 : 0)) : null, walk: sum(moved), walkPlan: ds.reduce((a, d) => a + walkGoal(p, d), 0),
    str: sum(r => (r.done?.f ? 1 : 0)), strPlan: ds.filter(d => trainDays(p).includes((diff(m, d)) % 7)).length,
    home: sum(r => ['b', 'l', 'd'].filter(k => r.done?.[k] && !r.out?.[k]).length), out: sum(r => Object.keys(r.out || {}).length),
    cans: sum(r => (r.cans || []).reduce((a, c) => a + (c.v || p.volE || 500), 0)), cansPlan: baseMl(p) ? planMl(p, m) ?? baseMl(p) * n : null,
    urge: sum(r => r.urge?.ok || 0), any: rs.some(r => Object.keys(r).length)
  };
  const hs = ds.map(d => sleepOf(rec(d), rec(add(d, -1))).h).filter(Boolean); o.sleep = hs.length ? hs.reduce((a, b) => a + b, 0) / hs.length : null; o.sleepN = hs.length;
  const good = [];
  const push = (ok, w, t) => ok && good.push([w, t]);
  push(o.cansPlan !== null && o.cans <= o.cansPlan, 5, o.cans ? `Банки в плане: ${ru(o.cans / 1000, 2)} из ${ru(o.cansPlan / 1000, 2)} л` : 'Неделя без энергетиков и газировки');
  push(o.str > 0, 4, `Силовых: ${o.str}`);
  push(o.walk > 0, o.walk >= o.walkPlan ? 4 : 1, `Движение: ${o.walk} ${pl(o.walk, 'минута', 'минуты', 'минут')}`);
  push(o.home > 0, o.home >= n * 2 ? 3 : 1, `Еда из дома: ${o.home} ${pl(o.home, 'раз', 'раза', 'раз')}`);
  push(o.water > 0, o.water >= n - 2 ? 3 : 1, `Вода в норме: ${o.water} ${pl(o.water, 'день', 'дня', 'дней')}`);
  push(o.sleep >= 7, 3, `Сон в среднем ${ru(o.sleep || 0)} ч`);
  push(o.urge > 0, 2, `Тянуло, но обошёлся: ${o.urge} ${pl(o.urge, 'раз', 'раза', 'раз')}`);
  o.good = good.sort((a, b) => b[0] - a[0]).slice(0, 3).map(x => x[1]);
  // Один шаг: берём самое слабое место.
  const c = [];
  if (o.cansPlan !== null && o.cans > o.cansPlan) c.push([(o.cans - o.cansPlan) / Math.max(500, o.cansPlan) + 0.6, 'cans', 'Покупать по одной банке, без запаса дома']);
  if (o.sleep && o.sleep < 7) c.push([(7 - o.sleep) / 2 + 0.3, 'sleep', 'Ложиться на 15 минут раньше']);
  if (o.water !== null) c.push([1 - o.water / n, 'water', 'Поставить бутылку воды на стол с утра']);
  c.push([1 - Math.min(1, o.walk / Math.max(1, o.walkPlan)), 'walk', 'Гулять 10 минут сразу после обеда']);
  c.push([1 - Math.min(1, o.home / (n * 2)), 'home', 'Готовить ужин на две порции']);
  if (o.strPlan) c.push([(1 - Math.min(1, o.str / o.strPlan)) * 0.8, 'str', 'Сделать одну силовую']);
  c.sort((a, b) => b[0] - a[0]);
  o.step = c[0][0] > 0.15 ? { k: c[0][1], t: c[0][2] } : { k: 'keep', t: 'Повторить эту неделю' };
  return o;
}
