import * as P from './plan.js';
import * as store from './store.js';
import { R, ING, AVOID, URGE, SOURCES } from './data.js';
import { art } from './art.js';
import { I, esc, map, sky, sunAt } from './ui.js';
import { checkSteps, sportOf } from './activity.js';
import { startForm, formClick, formInput, notHome } from './form.js';
import { more } from './more.js';
import * as T from './train.js';

const app = document.getElementById('app');
const q = (s, r = app) => r.querySelector(s);
const { ru, pl, add } = P;
const DN = ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье'], DS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const dm = d => P.toD(d).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
const SLOT = { b: 'Завтрак', l: 'Обед', d: 'Ужин' };
const S = { tab: 'day', d: P.logicalToday(), today: P.logicalToday(), wk: P.monday(P.logicalToday()), food: 'menu', find: '', chip: 'all', ctx: null, cook: null };

const prof = () => P.upgrade(store.get('profile', {}));
const rec = d => store.get('day-' + d, {});
const swaps = () => store.get('swaps', {});
const drunk = d => P.drunk(rec(d), prof());
const list = d => P.dayItems(prof(), d, rec(d), swaps(), M.extras(d));
const litres = ml => ru(ml / 1000, 2);

/* ── Изменения с кнопкой «Вернуть» ── */
let undo = null, toastT;
function say(text, withUndo) {
  const t = q('.toast');
  t.firstElementChild.textContent = text; t.lastElementChild.hidden = !withUndo;
  t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 3600);
}
function change(key, fn, text) {
  const old = store.get(key), next = structuredClone(old ?? {});
  fn(next);
  undo = { key, old: old ?? {} };
  store.set(key, next); draw();
  if (text) say(text, true);
}

/* ── Каркас ── */
const TABS = [['day', 'day', 'Сегодня'], ['food', 'food', 'Еда'], ['move', 'move', 'Движение'], ['prog', 'chart', 'Прогресс']];
function shell() {
  app.innerHTML = `<div id="page"><main id="v"></main><div id="dk"></div>
<div class="bar"><nav class="glass" aria-label="Разделы">${map(TABS, t => `<button id="t-${t[0]}" data-a="tab" data-v="${t[0]}">${I[t[1]]}${t[2]}</button>`)}</nav><button class="plus glass" id="plus" data-a="plus" aria-label="Записать">${I.plus}</button></div></div>
<div class="scrim" data-a="close"></div><section class="sheet" role="dialog" aria-modal="true" aria-labelledby="sh"></section>
<div id="full"></div><div class="timers"></div>
<div class="toast" role="status"><span></span><button data-a="undo">Вернуть</button></div>`;
}
function put(el, html) { // перерисовка без потери фокуса и прокрутки
  const id = el.contains(document.activeElement) ? document.activeElement.id : '', y = el.scrollTop;
  el.innerHTML = html; el.scrollTop = y;
  if (id) document.getElementById(id)?.focus({ preventScroll: true });
}
let drawn = '';
function draw() {
  const key = S.tab + (S.tab === 'day' ? S.d : S.tab === 'food' ? S.food + S.wk : ''), fresh = key !== drawn, v = q('#v');
  if (fresh) { v.innerHTML = ''; drawn = key; }
  for (const t of TABS) q('#t-' + t[0]).setAttribute('aria-current', t[0] === S.tab ? 'page' : 'false');
  ({ day: drawDay, food: drawFood, move: M.drawMove, prog: M.drawProg })[S.tab](v, fresh);
  if (S.tab !== 'day') q('#dk').innerHTML = '';
}

/* ── День ── */
function drawDay(v, fresh) {
  const p = prof(), d = S.d, r = rec(d), items = list(d), n = items.filter(x => x.done).length;
  const cur = d === S.today ? P.current(items, P.awake(p, r)) : -1, ago = P.diff(d, S.today), left = P.diff(d, p.start || d);
  if (fresh) v.innerHTML = `<div class="sky">${sky(n / items.length)}<div class="tt"><div><h1></h1><p></p></div><div class="chev"><button id="prev" data-a="date" data-n="-1" aria-label="Предыдущий день">${I.left}</button><button id="next" data-a="date" data-n="1" aria-label="Следующий день">${I.right}</button></div></div></div><div class="day"></div><div class="fade"></div>`;
  q('h1', v).textContent = ago === 0 ? 'Сегодня' : ago === 1 ? 'Вчера' : DN[P.dow(d)];
  q('.sky p', v).textContent = `${dm(d)}, ${left > 0 && !ago ? `до старта ${left} ${pl(left, 'день', 'дня', 'дней')}` : n === items.length ? 'всё сделано' : `${n} из ${items.length} дел`}`;
  q('.sun', v).style.transform = sunAt(n / items.length);
  q('#next', v).disabled = ago <= 0;
  const work = P.isWork(p, d, r.work);
  const end = cur < 0 && d === S.today ? `<li class="now"><div class="up"><span><small>На сегодня всё</small><h2>День закрыт</h2></span></div></li>` : '';
  put(q('.day', v), `<ol>${end}${map(items, (x, i) => (i === cur ? nowCard(x) : row(x)))}</ol><button class="link" id="work" data-a="work">${work ? 'Сегодня не работаю' : 'Сегодня работаю'}</button>`);
  if (fresh) { const c = q('.now', v), box = q('.day', v), pr = c && c.previousElementSibling; if (c) box.scrollTop = c.offsetTop - (pr ? pr.offsetHeight + 12 : 12); }
  else { const c = q('.now', v), box = q('.day', v); if (c && nowKey !== cur && (c.offsetTop < box.scrollTop || c.offsetTop + c.offsetHeight > box.scrollTop + box.clientHeight - 190)) box.scrollTo({ top: c.offsetTop - 12, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }
  nowKey = cur; dock(p, d, r);
}
let nowKey = -1;
const OPEN = { v: 'data-a="weigh"', f: 'data-a="train"', s: 'data-a="office"', g: 'data-a="tab" data-v="move"', q: 'data-a="tick" data-k="q"' }; // куда ведёт строка
const row = x => `<li class="it${x.done ? ' d' : ''}"><button class="m" id="m-${x.k}" ${OPEN[x.k] || (x.meal ? `data-a="recipe" data-slot="${x.meal}"` : `data-a="tick" data-k="${x.k}"`)}><time>${x.t}</time><span><b>${esc(x.n)}</b>${x.s ? `<small>${x.s}</small>` : ''}</span></button><button class="tick" id="k-${x.k}" data-a="tick" data-k="${x.k}" aria-pressed="${x.done}" aria-label="${esc(x.n)}: отметить"><i>${I.check}</i></button></li>`;
function nowCard(x) {
  const id = x.meal && !rec(S.d).out?.[x.meal] && P.dish(prof(), S.d, x.meal, swaps()), box = x.meal === 'l' && P.boxed(prof(), S.d, swaps()), n = new Date(), later = P.mins(x.t) > n.getHours() * 60 + n.getMinutes() + 5;
  const text = !id ? x.s : box ? 'Готов со вчера, осталось разогреть' : `${R[id].t} минут` + (x.meal === 'd' && P.portions(S.d, 'd', swaps()) === 2 ? ', сразу и на завтра' : '');
  const side = id ? `<button class="btn" id="m-${x.k}" data-a="recipe" data-slot="${x.meal}">${I.book}Рецепт</button>` : x.k === 's' ? `<button class="btn" id="m-s" data-a="office">${I.play}Показать</button>` : x.k === 'f' ? `<button class="btn" id="m-f" data-a="train">${I.play}Начать</button>` : x.k === 'g' ? `<button class="btn" id="m-g" data-a="tab" data-v="move">${I.move}Начать</button>` : '';
  const pic = x.k === 's' ? 'img/ex/twist.webp' : x.k === 'f' ? `img/ex/${T.moves(prof(), S.d)[0]}.webp` : '', main = x.k === 'v' ? 'Записать' : x.k === 'q' ? 'Посмотреть' : 'Готово';
  return `<li class="now"><${id ? `button data-a="recipe" data-slot="${x.meal}" tabindex="-1"` : 'div'} class="up"><span><small>${later ? 'Дальше' : 'Сейчас'}, ${x.t}${id ? '. ' + SLOT[x.meal] : ''}</small><h2>${esc(x.n)}</h2>${text ? `<p>${text}</p>` : ''}</span>${id ? `<img src="${art(id)}" alt="">` : pic ? `<img class="man" src="${pic}" alt="">` : ''}</${id ? 'button' : 'div'}><div class="row">${side}<button class="btn go" id="k-${x.k}" data-a="tick" data-k="${x.k}">${I.check}${main}</button></div></li>`;
}
function dock(p, d, r) {
  const lim = P.todayMl(p, d, drunk), n = drunk(d);
  put(q('#dk'), `<div class="dock glass num"><button id="dw" data-a="water" data-ml="${p.glass}" aria-label="Добавить ${p.glass} мл воды, сейчас ${litres(r.ml || 0)} литра">${I.drop}${litres(r.ml || 0)} л</button><button id="dc" data-a="cans" aria-label="Записать банку, сегодня ${litres(n)} литра">${I.can}${lim === null ? litres(n) + ' л' : `${litres(n)} из ${litres(lim)} л`}</button><button id="du" data-a="urge">${I.bolt}Тянет</button></div>`);
}
function tick(k) {
  const p = prof(), d = S.d, x = list(d).find(i => i.k === k), on = !x.done, n = new Date(), h = n.getHours(), t = P.hhmm(h * 60 + n.getMinutes());
  if (k === 'v') return A.weigh();
  if (k === 'q') return A.sum({ m: P.monday(d) });
  change('day-' + d, r => {
    if (k === 'g') r.walk = on ? Math.max(r.walk || 0, P.walkGoal(p, d)) : 0;
    else { r.done = { ...r.done, [k]: on }; if (k === 'w') r.ml = Math.max(0, (r.ml || 0) + (on ? p.glass : -p.glass)); }
    if (d !== S.today) return;
    // Утренний стакан = подъём, «Лечь спать» = отбой: сон считается сам.
    if (k === 'w' && on && !r.sl?.b && h >= 4 && h < 16) r.sl = { ...r.sl, b: t, auto: 1 };
    if (k === 'w' && !on && r.sl?.auto) delete r.sl;
    if (k === 'z') { if (on && (h >= 19 || h < 4)) r.bed = t; else delete r.bed; }
  }, (on ? 'Готово: ' : 'Отметка снята: ') + x.n);
}
function water(ml) {
  const g = P.waterGoal(prof()), was = rec(S.d).ml || 0, now = Math.max(0, Math.min(9000, was + ml));
  change('day-' + S.d, r => { r.ml = now; }, g && was < g && now >= g ? 'Цель по воде есть. Дальше пей по жажде' : ml > 0 ? `+${ml} мл, всего ${litres(now)} л` : `Убрал, осталось ${litres(now)} л`);
}
const VOL = [250, 330, 450, 500, 1000, 1500, 2000];
const lastKind = () => { const p = prof(), a = rec(S.d).cans || []; return a.length ? a.at(-1).k : p.energy || !p.soda ? 'e' : 's'; };
function canSheet(kind) {
  const p = prof(), k = S.ck = kind || lastKind(), own = k === 's' ? p.volS : p.volE, n = drunk(S.d), lim = P.todayMl(p, S.d, drunk);
  sheet('Банка', S.d === S.today ? '' : 'За ' + dm(S.d), `<div class="seg" style="background:var(--card);margin:0">${map([['e', 'Энергетик'], ['s', 'Газировка']], x => `<button id="ck-${x[0]}" data-a="cans" data-k="${x[0]}" aria-pressed="${k === x[0]}">${x[1]}</button>`)}</div><div class="pour num">${map(VOL, v => `<button class="btn${v === own ? ' go' : ''}" id="v-${v}" data-a="can" data-v="${v}">${litres(v)}<small>л</small></button>`)}</div><p class="num">Сегодня ${litres(n)}${lim === null ? '' : ' из ' + litres(lim)} л</p>${n ? '<button class="link" data-a="uncan">Убрать последнюю</button>' : ''}`);
}
function can(v) {
  const d = S.d, p = prof(), k = S.ck || lastKind(), lim = P.todayMl(p, d, drunk), now = new Date();
  const e = P.energyMl(rec(d), p) + (k === 'e' ? v : 0);
  change('day-' + d, r => { r.cans = [...(r.cans || []), { k, v, t: P.hhmm(now.getHours() * 60 + now.getMinutes()) }]; },
    k === 'e' && e > P.CAFF_ML ? `Около ${Math.round(e * P.CAFF / 10) * 10} мг кофеина за день. Предел 400 (FDA)` : lim !== null && drunk(d) + v > lim ? 'Записал. Больше плана, но план цел' : `${k === 's' ? 'Газировка' : 'Энергетик'} ${litres(v)} л`);
}

/* ── Листы снизу ── */
let back = null;
function sheet(title, sub, body, foot = '') {
  const el = q('.sheet'), was = app.classList.contains('open');
  if (!was) back = document.activeElement?.id;
  el.innerHTML = `<div class="grab"><div><h2 id="sh" tabindex="-1">${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div><button class="x" data-a="close" aria-label="Закрыть">${I.x}</button></div><div class="body">${body}</div>${foot ? `<div class="foot">${foot}</div>` : ''}`;
  el.style.transform = '';
  app.classList.add('open'); q('#page').inert = true; q('.toast').classList.remove('on');
  if (!was) q('#sh').focus({ preventScroll: true });
}
function close() {
  if (!app.classList.contains('open')) return;
  q('.sheet').style.transform = ''; app.classList.remove('open'); q('#page').inert = false; S.ctx = null;
  if (back) document.getElementById(back)?.focus({ preventScroll: true });
}
const opt = (a, ic, b, s, x = '') => `<button class="opt" data-a="${a}" ${x}>${I[ic]}<span><b>${b}</b>${s ? `<small>${s}</small>` : ''}</span></button>`;

function plusSheet() {
  const r = rec(S.d);
  sheet('Записать', S.d === S.today ? '' : 'За ' + dm(S.d), `<div class="card num"><h3>Вода, ${litres(r.ml || 0)} л</h3><div class="pour">${map([150, 250, 330, 500], m => `<button class="btn" data-a="water" data-ml="${m}">${m}<small>мл</small></button>`)}</div>${r.ml ? `<button class="link" data-a="water" data-ml="-250">Убрать 250 мл</button>` : ''}</div>
<div class="opts">${opt('cans', 'can', 'Энергетик или газировка', '')}${opt('weigh', 'scale', 'Вес и талия', '')}${opt('sleep', 'moon', 'Сон и настроение', '')}${opt('walk', 'move', 'Прогулка, +10 минут', '', 'data-n="10"')}${opt('sport', 'bolt', 'Тренировка', '')}</div>`);
}
function urgeSheet() {
  const p = prof(), nc = P.noCoffee(p);
  sheet('Тянет', 'Выбери одно, засеку 10 минут', `<div class="opts">${map(URGE, u => opt('swapcan', u[1], u[0] === 'ut' && nc ? 'Чай без кофеина' : u[2], u[0] === 'ut' && nc ? 'Кофеин обсуди с врачом' : u[3].replace('{ml}', p.glass).replace('{t}', P.hhmm(P.mins(p.bed) - 360)), `data-k="${u[0]}"`))}</div><button class="link" data-a="gave">Всё-таки выпил</button>`);
}

/* ── Рецепт ── */
function recipe(id, d, slot, n) {
  if (!R[id]) return;
  S.ctx = { id, d, slot, n: n || (slot && slot !== 'b' ? P.portions(d, slot, swaps()) : 1) };
  const c = S.ctx, r = R[id], from = slot === 'l' && P.boxed(prof(), d, swaps());
  const old = q('.sheet .body')?.dataset.id === id ? q('.sheet .body').scrollTop : 0;
  const when = slot ? `${SLOT[slot]}, ${d === S.today ? 'сегодня' : dm(d)}${from ? ', из контейнера' : ''}` : r.k === 'b' ? 'Завтрак' : 'Обед или ужин';
  sheet(r.n, when, `<div class="hero${r.ph ? ' pho' : ''}"><img src="${art(id)}" alt="Рисунок блюда: ${r.n}"><div><span class="big num">${r.t}</span><p>минут${r.o ? '<br>в духовке' : ''}</p></div></div>
<div class="por"><h3>Порций</h3><div class="step"><button id="pm" data-a="por" data-n="-1" aria-label="Меньше порций" ${c.n < 2 ? 'disabled' : ''}>${I.minus}</button><b class="num" aria-live="polite">${c.n}</b><button id="pp" data-a="por" data-n="1" aria-label="Больше порций" ${c.n > 7 ? 'disabled' : ''}>${I.plus}</button></div></div>
${Object.keys(r.i).length ? `<div class="card"><h3>Продукты</h3><ul class="ings num">${map(Object.entries(r.i), ([k, v]) => `<li><span>${ING[k][0]}</span><b>${P.amount(k, v * c.n)}</b>${P.hint(k, v * c.n) ? `<small>${P.hint(k, v * c.n)}</small>` : ''}</li>`)}</ul><small>${r.mine ? '' : 'Вес сырых продуктов.'}${r.sp ? ` ${r.mine ? 'Ещё' : 'Специи'}: ${r.sp}.` : ''}</small></div>` : ''}
${r.d.length ? `<div class="card"><h3>Как готовить</h3><ol class="how">${map(r.d, (_, i) => `<li><b class="num">${i + 1}</b><span>${step(id, i, c.n)}${P.stepMin(id, i) ? `<em>${P.stepMin(id, i)} ${pl(P.stepMin(id, i), 'минута', 'минуты', 'минут')}</em>` : ''}</span></li>`)}</ol></div>` : ''}
${slot === 'd' ? `<div class="card"><h3>На завтра с собой</h3><p>В холодильник в течение 2 часов, хранить до 3–4 дней (USDA).</p></div>` : ''}
${slot ? `<div class="row"><button class="btn" data-a="alt">${I.swap}Заменить</button>${d <= S.today ? `<button class="btn" data-a="out">${I.bag}Съел другое</button>` : ''}</div>` : ''}${r.mine ? `<button class="btn wide" data-a="own" data-id="${id}">${I.form}Изменить</button>` : ''}`, r.d.length ? `<button class="btn go wide" data-a="cook">${I.food}Готовить по шагам</button>` : '');
  const b = q('.sheet .body'); b.dataset.id = id; b.scrollTop = old;
}
const step = (id, i, n) => map(P.stepText(id, i, n), ([t, g]) => (g ? `<strong>${esc(t)}</strong>` : esc(t)));
const dishRow = (id, a, x, small) => `<button class="dish" data-a="${a}" ${x}><img src="${art(id)}" alt="" loading="lazy"><span>${small ? `<small>${small}</small>` : ''}<b>${R[id].n}</b>${small ? '' : `<small>${R[id].t} минут${R[id].o ? ', духовка' : ''}</small>`}</span>${I.right}</button>`;
function altSheet() {
  const { id, d, slot } = S.ctx, p = prof(), set = P.setOf(d), own = swaps()[d + '-' + slot];
  const L = P.options(p, slot === 'b' ? 'b' : 'm').filter(x => x !== id).sort((a, b) => !!R[b].mine - !!R[a].mine || (R[b].s === set) - (R[a].s === set) || R[a].t - R[b].t);
  sheet('Чем заменить', `${SLOT[slot]}, ${dm(d)}`, `${own ? `<button class="btn wide" data-a="unswap">Вернуть блюдо из меню</button>` : ''}<div class="card">${map(L, x => dishRow(x, 'swap', `data-id="${x}"`))}</div>`);
}

/* ── Готовка по шагам ── */
function cook() {
  const c = S.cook, f = q('#full');
  app.classList.toggle('cooking', !!c); q('#page').inert = !!c || app.classList.contains('open');
  if (!c) { f.innerHTML = ''; lock(false); return; }
  const r = R[c.id], last = c.i === r.d.length, m = c.i ? P.stepMin(c.id, c.i - 1) : 0;
  f.innerHTML = `<section class="cook" role="dialog" aria-modal="true" aria-label="Готовка"><div class="tp"><b>${r.n}, ${c.n} ${pl(c.n, 'порция', 'порции', 'порций')}</b><button class="x" data-a="cookx" aria-label="Закрыть готовку">${I.x}</button></div>
<div class="prog">${map(['', ...r.d], (_, i) => `<i class="${i <= c.i ? 'd' : ''}"></i>`)}</div>
<div class="mid"><small>${c.i ? `Шаг ${c.i} из ${r.d.length}` : 'Сначала достань и взвесь'}</small>${c.i ? `<p class="say">${step(c.id, c.i - 1, c.n)}</p>${m ? `<button class="btn tm" id="ctm" data-a="timer" data-min="${m}" data-l="Шаг ${c.i}">${I.clock}Засечь ${m} ${pl(m, 'минуту', 'минуты', 'минут')}</button>` : ''}` : `<ul class="ings num">${map(Object.entries(r.i), ([k, v]) => `<li><span>${ING[k][0]}</span><b>${P.amount(k, v * c.n)}</b>${P.hint(k, v * c.n) ? `<small>${P.hint(k, v * c.n)}</small>` : ''}</li>`)}</ul>${r.sp ? `<small>Специи по вкусу: ${r.sp}.</small>` : ''}`}</div>
<div class="row">${c.i ? `<button class="btn" id="cb" data-a="cookn" data-n="-1">Назад</button>` : ''}<button class="btn go" id="cn" data-a="cookn" data-n="1">${last ? 'Готово' : c.i ? 'Дальше' : 'Начать'}</button></div></section>`;
  q('#cn').focus({ preventScroll: true });
}
let wl = null; // экран не гаснет, пока готовишь
async function lock(on) {
  try { if (on) wl = wl && !wl.released ? wl : await navigator.wakeLock?.request('screen'); else { await wl?.release(); wl = null; } } catch { wl = null; }
}

/* ── Таймеры ── */
let audio = null, loop = null;
const timers = () => store.get('timers', { l: [] }).l;
const sound = () => { try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch { audio = null; } };
function addTimer(min, label) {
  sound();
  store.set('timers', { l: [...timers(), { id: Date.now(), label, end: Date.now() + min * 6e4 }].slice(-3) }); run();
}
function beep() {
  if (!audio) return;
  try { for (const t of [0, .35, .7]) { const o = audio.createOscillator(), g = audio.createGain(), a = audio.currentTime + t; o.frequency.value = 880; g.gain.setValueAtTime(.0001, a); g.gain.exponentialRampToValueAtTime(.5, a + .02); g.gain.exponentialRampToValueAtTime(.0001, a + .28); o.connect(g).connect(audio.destination); o.start(a); o.stop(a + .3); } } catch { /* звук необязателен */ }
}
function run() {
  const L = timers(), walk = store.get('walk', {}).start;
  const box = q('.timers'); if (!box) return;
  const html = map(L, t => { const s = Math.ceil((t.end - Date.now()) / 1000); return `<button class="num${s <= 0 ? ' end' : ''}" data-a="untimer" data-id="${t.id}" aria-label="${esc(t.label)}: убрать таймер"><span>${esc(t.label)}</span>${s <= 0 ? 'готово' : Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')}${I.x}</button>`; });
  if (box.innerHTML !== html) box.innerHTML = html;
  app.classList.toggle('ticking', !!L.length);
  const rang = L.filter(t => t.end <= Date.now() && !t.rang);
  if (rang.length) { store.set('timers', { l: L.map(t => (t.end <= Date.now() ? { ...t, rang: 1 } : t)) }); if (rang.some(t => Date.now() - t.end < 3e4)) beep(); }
  const w = q('#wt'); if (w && walk) w.textContent = walkClock(walk);
  if (!loop && (L.length || walk)) loop = setInterval(run, 500);
  if (loop && !L.length && !walk) { clearInterval(loop); loop = null; }
}

/* ── Еда ── */
const weekNav = () => `<div class="wk"><button id="wp" data-a="wk" data-n="-7" aria-label="Прошлая неделя">${I.left}</button><b>${span(S.wk)}</b><button id="wn" data-a="wk" data-n="7" aria-label="Следующая неделя">${I.right}</button></div>`;
const span = m => { const e = add(m, 6); return (m.slice(5, 7) === e.slice(5, 7) ? P.toD(m).getDate() + '–' : dm(m) + ' – ') + dm(e); };
function drawFood(v, fresh) {
  const p = prof(), sw = swaps();
  let h = '';
  if (S.food === 'menu') {
    h = weekNav() + map([0, 1, 2, 3, 4, 5, 6], i => {
      const d = add(S.wk, i);
      return `<section class="card dayc" ${d === S.today ? 'id="tdy"' : ''}><h3>${DN[i]}, ${P.toD(d).getDate()}${d === S.today ? '<span class="pill">сегодня</span>' : ''}</h3>${map(['b', 'l', 'd'], s => { const id = P.dish(p, d, s, sw); return id ? dishRow(id, 'open', `data-id="${id}" data-d="${d}" data-slot="${s}"`, s === 'l' && P.boxed(p, d, sw) ? 'Обед из контейнера' : `${SLOT[s]}, ${R[id].t} минут`) : `<p>${SLOT[s]}: под твои исключения блюд не осталось.</p>`; })}</section>`;
    });
  } else if (S.food === 'recs') {
    h = `<button class="btn wide" id="oadd" data-a="own">${I.plus}Своё блюдо</button><input class="find" id="find" type="search" placeholder="Блюдо или продукт" aria-label="Найти рецепт" value="${esc(S.find)}" autocomplete="off" enterkeyhint="search"><div class="chips">${map([['all', 'Все'], ['b', 'Завтраки'], ['m', 'Обеды и ужины'], ['q', 'До 30 минут'], ['no', 'Без духовки'], ['my', 'Мои']], c => `<button id="ch-${c[0]}" data-a="chip" data-v="${c[0]}" aria-pressed="${S.chip === c[0]}">${c[1]}</button>`)}</div><div id="found">${found()}</div>`;
  } else {
    const L = P.shopping(p, S.wk, sw), t = store.get('shop-' + S.wk, {}), all = L.flatMap(g => g.items), done = all.filter(x => t[x.k]).length;
    h = weekNav() + `<div class="row"><button class="btn" id="cpy" data-a="copy">${I.copy}Скопировать список</button></div><p class="num">Куплено ${done} из ${all.length}. Мясо на конец недели заморозь.</p>` + map(L, g => `<section class="card buy num"><h3>${g.name}</h3>${map(g.items, x => `<label><input type="checkbox" id="s-${x.k}" data-buy="${x.k}" ${t[x.k] ? 'checked' : ''}><span>${x.name}</span><b>${x.amount}</b></label>`)}</section>`) + M.gearCard();
  }
  const y = q('.view', v)?.scrollTop || 0, id = document.activeElement?.id;
  v.innerHTML = `<div class="view"><header class="head"><div class="t"><h1>Еда</h1></div><div class="seg">${map([['menu', 'Меню'], ['recs', 'Рецепты'], ['shop', 'Покупки']], s => `<button id="f-${s[0]}" data-a="food" data-v="${s[0]}" aria-pressed="${S.food === s[0]}">${s[1]}</button>`)}</div></header><div class="wrap">${h}</div></div>`;
  const t = q('#tdy', v); q('.view', v).scrollTop = fresh ? (t && P.dow(S.today) ? t.offsetTop - 70 : 0) : y;
  if (id) document.getElementById(id)?.focus({ preventScroll: true });
}
function found() {
  const p = prof(), w = S.find.trim().toLowerCase();
  const L = Object.keys(R).filter(id => { const r = R[id]; return !P.blockedBy(p, id) && (S.chip === 'all' || r.k === S.chip || (S.chip === 'q' && r.t <= 30) || (S.chip === 'no' && !r.o) || (S.chip === 'my' && r.mine)) && (!w || r.n.toLowerCase().includes(w) || Object.keys(r.i).some(k => ING[k][0].toLowerCase().includes(w))); });
  return L.length ? `<div class="card">${map(L, id => dishRow(id, 'open', `data-id="${id}"`))}</div>` : '<p>Ничего не нашлось</p>';
}

const walkClock = s => { const n = Math.max(0, Math.floor((Date.now() - s) / 1000)); return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0'); };

/* ── Настройки ── */
function setSheet() {
  const s = store.get('settings', {}), t = s.theme || 'dark';
  sheet('Настройки', '', `<div class="card"><h3>Тема</h3><div class="seg" style="background:var(--card2)">${map([['dark', 'Тёмная'], ['light', 'Светлая'], ['auto', 'Как в iOS']], x => `<button data-a="theme" data-v="${x[0]}" aria-pressed="${t === x[0]}">${x[1]}</button>`)}</div></div>
<div class="opts">${opt('form', 'form', 'Изменить анкету', '')}${opt('rem', 'bell', 'Напоминания', '')}${opt('export', 'save', 'Сохранить копию в файл', s.saved ? 'Последняя: ' + dm(s.saved) : 'Копии ещё нет')}${opt('import', 'load', 'Загрузить копию', '')}${opt('src', 'book', 'Источники цифр', '')}</div>
<p><small>${M.synced() ? 'Записи лежат на этом телефоне, через интернет идёт только число шагов.' : 'Записи лежат только на этом телефоне.'}<span id="off"></span></small></p><button class="link bad" data-a="wipe">Удалить все записи</button>`);
  offline();
}
async function saved() { const k = (await caches.keys()).find(x => x.startsWith('den-m-')); return !!k && !!await (await caches.open(k)).match('done'); }
const offline = () => saved().then(y => { const el = q('#off'); if (el) el.textContent = y ? ' Без интернета работает всё.' : ' Анимации ещё загружаются.'; }, () => {});
const dark = matchMedia('(prefers-color-scheme:dark)');
function theme() {
  const t = store.get('settings', {}).theme || 'dark', x = t === 'auto' ? (dark.matches ? 'dark' : 'light') : t;
  document.documentElement.dataset.theme = x;
  document.querySelector('meta[name=theme-color]').content = x === 'dark' ? '#0c1440' : '#234a9c';
}
dark.addEventListener('change', theme);
async function exportData() {
  const data = store.dump(); delete data.timers; delete data.walk; delete data.sync;
  const name = `den-kopiya-${P.iso(new Date())}.json`, file = new File([JSON.stringify({ app: 'den', v: 1, data })], name, { type: 'application/json' });
  try {
    if (navigator.maxTouchPoints > 0 && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] });
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); }
    store.set('settings', { ...store.get('settings', {}), saved: S.today }); close(); say('Копия готова: ' + name);
  } catch (e) { if (e.name !== 'AbortError') say('Не получилось сохранить файл'); }
}
let incoming = null;
export function pickFile() {
  const f = document.createElement('input'); f.type = 'file'; f.accept = '.json,application/json,text/plain'; f.hidden = true; document.body.append(f); f.oncancel = () => f.remove();
  f.onchange = async () => {
    f.remove();
    try { incoming = P.checkBackup(JSON.parse(await f.files[0].text())); if (incoming?.steps) incoming.steps = checkSteps(incoming.steps); } catch { incoming = null; }
    if (!incoming) return say('Это не копия приложения «День»');
    const n = Object.keys(incoming).filter(k => k.startsWith('day-')).length;
    if (!q('.start')) return sheet('Загрузить копию?', `В файле ${n} ${pl(n, 'день', 'дня', 'дней')} записей. Текущие записи заменятся, вернуть их будет нельзя.`, `<button class="btn go wide" data-a="importok">Заменить записи</button><button class="link" data-a="close">Отмена</button>`);
    importOk();
  };
  f.click();
}
async function importOk() {
  if (store.get('sync')) incoming.sync = store.get('sync'); // подключение шагов живёт на телефоне, не в копии
  try { await store.replaceAll(incoming); } catch { return say('Не получилось записать копию'); }
  incoming = null; close(); boot(); say('Копия загружена');
}

/* ── Нажатия ── */
const A = {
  tab: x => { S.tab = x.v; app.dataset.tab = x.v; q('.toast').classList.remove('on'); if (x.v === 'day') S.d = S.today; if (x.v === 'food') S.wk = P.monday(S.today); draw(); if (x.v === 'move') M.pull(); },
  date: x => { const d = add(S.d, +x.n); if (d <= S.today) { S.d = d; draw(); } },
  work: () => { const w = P.isWork(prof(), S.d, rec(S.d).work); change('day-' + S.d, r => { r.work = !w; }, w ? 'День пересчитан как выходной' : 'День пересчитан как рабочий'); },
  tick: x => tick(x.k), water: x => { close(); water(+x.ml); }, can: x => { close(); can(+x.v); }, cans: x => canSheet(x.k),
  uncan: () => { close(); change('day-' + S.d, r => { r.cans = (r.cans || []).slice(0, -1); }, 'Убрал последнюю банку'); },
  plus: plusSheet, urge: urgeSheet, close, undo: () => { if (undo) { store.set(undo.key, undo.old); undo = null; draw(); q('.toast').classList.remove('on'); } },
  swapcan: x => {
    close(); const g = prof().glass;
    change('day-' + S.d, r => { r.urge = { ...r.urge, ok: (r.urge?.ok || 0) + 1 }; if (x.k === 'uw') r.ml = (r.ml || 0) + g; if (x.k === 'uf') r.walk = (r.walk || 0) + 5; }, 'Хороший выбор');
    addTimer(x.k === 'uf' ? 5 : 10, x.k === 'uf' ? 'Пройтись' : 'Подождать');
  },
  gave: () => canSheet(),
  recipe: x => { if (rec(S.d).out?.[x.slot]) { S.ctx = { d: S.d, slot: x.slot }; return A.out(); } const id = P.dish(prof(), S.d, x.slot, swaps()); id ? recipe(id, S.d, x.slot) : say('Под твои исключения блюд не осталось'); },
  open: x => recipe(x.id, x.d, x.slot), por: x => recipe(S.ctx.id, S.ctx.d, S.ctx.slot, Math.min(8, Math.max(1, S.ctx.n + +x.n))),
  alt: altSheet,
  swap: x => { const { d, slot } = S.ctx; change('swaps', s => { s[d + '-' + slot] = x.id; }); recipe(x.id, d, slot); },
  unswap: () => { const { d, slot } = S.ctx; change('swaps', s => { delete s[d + '-' + slot]; }); recipe(P.dish(prof(), d, slot, swaps()), d, slot); },
  cook: () => { S.cook = { ...S.ctx, i: 0 }; close(); cook(); lock(true); }, cookx: () => { S.cook = null; cook(); },
  cookn: x => { const c = S.cook, n = c.i + +x.n; if (n > R[c.id].d.length) { S.cook = null; cook(); say('Приятного аппетита'); } else { c.i = Math.max(0, n); cook(); } },
  timer: x => { addTimer(+x.min, x.l); say(`${x.l}: ${x.min} ${pl(+x.min, 'минута', 'минуты', 'минут')}. Не закрывай приложение`); },
  untimer: x => { store.set('timers', { l: timers().filter(t => t.id !== +x.id) }); run(); },
  food: x => { S.food = x.v; draw(); }, wk: x => { S.wk = add(S.wk, +x.n); draw(); }, chip: x => { S.chip = x.v; draw(); },
  copy: () => { const t = P.shopping(prof(), S.wk, swaps()).map(g => g.name + '\n' + g.items.map(i => `• ${i.name}: ${i.amount}`).join('\n')).join('\n\n'); navigator.clipboard.writeText(t).then(() => say('Список скопирован, вставь в «Заметки»'), () => say('Не получилось скопировать')); },
  walk: x => { close(); const d = S.tab === 'move' ? S.today : S.d; change('day-' + d, r => { r.walk = Math.max(0, Math.min(600, (r.walk || 0) + +x.n)); }, (+x.n > 0 ? '+' : '−') + Math.abs(x.n) + ' минут прогулки'); },
  walkstart: x => { close(); store.set('walk', { start: Date.now(), k: x.k || 'walk' }); if (S.tab !== 'move') A.tab({ v: 'move' }); else draw(); run(); const v = q('.view'); if (v) v.scrollTop = 0; },
  walkstop: () => { const w = store.get('walk', {}), n = Math.min(300, Math.round((Date.now() - w.start) / 6e4)), k = w.k || 'walk'; store.set('walk', {}); change('day-' + S.today, r => { if (!n) return; if (k === 'walk') r.walk = (r.walk || 0) + n; else r.tr = [...(r.tr || []), { k, m: n }]; }, n ? `${sportOf(k)}: ${n} ${pl(n, 'минута', 'минуты', 'минут')}` : 'Меньше минуты, не записал'); },
  set: setSheet, theme: x => { store.set('settings', { ...store.get('settings', {}), theme: x.v }); theme(); setSheet(); },
  form: () => { close(); startForm(app, prof(), done, true); }, export: exportData, import: pickFile, importok: importOk,
  src: () => sheet('Источники цифр', 'Приложение не заменяет врача.', `<div class="opts">${map(SOURCES, s => `<a class="opt" href="${s[2]}" target="_blank" rel="noopener noreferrer" style="color:inherit;text-decoration:none">${I.book}<span><b>${s[0]}</b><small>${s[1]}</small></span></a>`)}</div>`),
  wipe: () => sheet('Удалить всё?', 'Анкета и все записи пропадут навсегда. Сначала можно сохранить копию.', `<button class="btn wide" data-a="export">Сохранить копию</button><button class="link bad" data-a="wipeok">Удалить навсегда</button><button class="link" data-a="close">Отмена</button>`),
  wipeok: async () => { await store.replaceAll({}); close(); boot(); }
};
const M = more({ app, q, S, prof, rec, store, change, sheet, close, say, draw, dm, opt, litres, span, recipe, walkClock, wake: lock, sound, beep, act: (k, x) => A[k](x) });
Object.assign(A, M.actions);
app.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
  if (b.closest('.start')) return formClick(b);
  A[b.dataset.a]?.(b.dataset);
});
app.addEventListener('input', e => { if (e.target.closest('.start')) formInput(e.target); else if (/^[wotp]-/.test(e.target.id)) { const x = q('.sheet .err'); if (x) x.textContent = ''; } else if (e.target.id === 'find') { S.find = e.target.value; q('#found').innerHTML = found(); } });
app.addEventListener('change', e => { const g = e.target.dataset.gear; if (g) return store.set('gear', { ...store.get('gear', {}), [g]: e.target.checked ? 1 : 0 }); const k = e.target.dataset.buy; if (k) { store.set('shop-' + S.wk, { ...store.get('shop-' + S.wk, {}), [k]: e.target.checked ? 1 : 0 }); draw(); } });
addEventListener('keydown', e => { if (e.key === 'Escape') S.play ? A.playx() : S.cook ? A.cookx() : close(); });

/* Лист можно стянуть вниз пальцем: движется вместе с пальцем, закрывается броском или за третью часть */
let drag = null;
app.addEventListener('pointerdown', e => { const g = e.target.closest('.grab'); if (g && !e.target.closest('button')) { drag = { y: e.clientY, dy: 0, t: e.timeStamp, v: 0, el: q('.sheet') }; g.setPointerCapture(e.pointerId); drag.el.classList.add('drag'); } });
app.addEventListener('pointermove', e => { if (!drag) return; const dy = e.clientY - drag.y, s = dy > 0 ? dy : dy / 6; drag.v = (dy - drag.dy) / Math.max(1, e.timeStamp - drag.t); drag.t = e.timeStamp; drag.dy = dy; drag.el.style.transform = `translateY(${s}px)`; });
const drop = () => { if (!drag) return; const { el, dy, v } = drag; drag = null; el.classList.remove('drag'); if (dy > el.offsetHeight / 3 || (dy > 20 && v > .5)) close(); else el.style.transform = ''; };
app.addEventListener('pointerup', drop); app.addEventListener('pointercancel', drop);

/* ── Запуск ── */
function done(p) { store.set('profile', p); if (!M.weights().length) store.set('weights', { l: [{ d: S.today, kg: p.weight }] }); S.tab = 'day'; app.dataset.tab = 'day'; S.d = S.today; drawn = ''; shell(); theme(); draw(); run(); navigator.storage?.persist?.().catch(() => {}); }
function boot() {
  drawn = ''; S.cook = null; P.syncMine(M.mine()); S.tab = 'day'; app.dataset.tab = 'day'; S.d = S.today; theme(); shell();
  if (!store.get('profile')) return startForm(app, { ...P.DEFAULT }, done, false);
  draw(); run(); M.pull();
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden || !q('#v')) return;
  const t = P.logicalToday(); if (t !== S.today) { if (S.d === S.today) S.d = t; S.today = t; S.wk = P.monday(t); }
  if (!q('.start')) { draw(); run(); M.pull(); } if (S.cook || S.play) lock(true);
});
setInterval(() => { if (!document.hidden && S.tab === 'day' && !q('.start') && !app.classList.contains('open')) { const t = P.logicalToday(); if (t !== S.today) { if (S.d === S.today) S.d = t; S.today = t; } draw(); } }, 6e4);
store.failed(() => say('Не сохранилось. Проверь свободное место и нажми ещё раз'));
try { await store.load(); boot(); navigator.storage?.persist?.().catch(() => {}); } catch { app.innerHTML = '<div class="start"><div class="in"><h1>Хранилище недоступно</h1><p>Открой приложение с экрана «Домой» или выключи частный доступ в Safari.</p></div></div>'; }
if ('serviceWorker' in navigator) {
  // В Safari до установки на экран «Домой» анимации впрок не качаем: у значка будет своё хранилище.
  // Пока на заставке грузится ролик, связь не занимаем.
  let clip = !q('#rn') || matchMedia('(prefers-reduced-motion: reduce)').matches; addEventListener('clip', () => { clip = true; fill(); });
  const fill = () => { if (!notHome() && (clip || !q('#rn'))) navigator.serviceWorker.ready.then(r => r.active.postMessage('fill')).catch(() => {}); };
  navigator.serviceWorker.register('sw.js').then(r => document.addEventListener('visibilitychange', () => { if (!document.hidden) { r.update().catch(() => {}); fill(); } })).catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', fill); addEventListener('online', fill); fill();
  const again = setInterval(() => saved().then(y => (y ? clearInterval(again) : fill()), () => {}), 15000); // iOS может усыпить загрузку
}
