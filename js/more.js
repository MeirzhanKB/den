// Движение, прогресс, вес, сон, итоги недели, свои блюда, напоминания.
import * as P from './plan.js';
import * as T from './train.js';
import * as B from './body.js';
import * as X from './activity.js';
import { R, GEAR } from './data.js';
import { men } from './men.js';
import { I, esc, map } from './ui.js';

const { ru, pl, add } = P;
const DS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'], DL = ['понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота', 'воскресенье'];
export const clean = s => String(s ?? '').replace(/[<>&"]/g, '').trim();
const num = v => { const x = parseFloat(String(v).replace(',', '.')); return Number.isFinite(x) ? x : null; };
const clock = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
const nowT = () => { const n = new Date(); return P.hhmm(n.getHours() * 60 + n.getMinutes()); };
const mn = n => `${n} ${pl(n, 'минута', 'минуты', 'минут')}`;
export const still = id => `img/ex/${id}.webp`, moving = id => `img/ex/${id}-a.webp`;

export function more(C) {
  const { app, q, S, prof, rec, store, change, sheet, close, say, draw, dm, opt, litres } = C;
  const weights = () => store.get('weights', { l: [] }).l, mine = () => store.get('mine', { l: [] }).l;
  const sleep = d => B.sleepOf(rec(d), rec(add(d, -1)));

  // Чего ждать от конкретного дня: взвешивание раз в неделю, силовая по дням, итоги в воскресенье.
  function extras(d) {
    const p = prof(), last = B.kgList(weights()).at(-1), on = P.week(p, d) > 0;
    return { weighed: weights().some(x => x.d === d), weigh: weights().some(x => x.d === d) || (d === S.today && (!last || P.diff(last.d, d) >= 7)), train: on && (T.isTrain(p, d) || rec(d).done?.f) ? T.minutes(T.session(p, d)) : 0, sum: on && P.dow(d) === 6 };
  }

  /* ── Движение ── */
  const ringDays = p => T.trainDays(p).map(i => DS[i]).join(' и ');
  const steps = () => X.clean(store.get('steps', {}));
  const real = () => P.iso(new Date()); // шаги в «Здоровье» идут по календарным суткам
  function rings(L) { // как в «Фитнесе»: снаружи шаги, внутри минуты и вода
    return `<svg class="rings" viewBox="0 0 160 160" role="img" aria-label="${map(L, x => `${x.n}: ${Math.round(x.v * 100)}%. `)}">${map(L, (x, i) => { const R0 = 70 - i * 21, c = 2 * Math.PI * R0, v = Math.min(1, x.v); return `<g fill="none" stroke-width="17" stroke="var(${x.c})" transform="rotate(-90 80 80)"><circle cx="80" cy="80" r="${R0}" opacity=".2"/>${v > 0 ? `<circle class="arc" cx="80" cy="80" r="${R0}" stroke-linecap="round" stroke-dasharray="${(c * v).toFixed(1)} ${(c * 2).toFixed(1)}" style="--c:${(c * v).toFixed(1)}"/>` : ''}</g>`; })}</svg>`;
  }
  const allDays = () => Object.entries(store.dump()).filter(([k]) => k.startsWith('day-')).map(([k, r]) => [k.slice(4), r]);
  function drawMove(v, fresh) {
    const p = prof(), d = S.today, g = P.walkGoal(p, d), r = rec(d), mv = X.moved(r), w = r.walk || 0, tw = store.get('walk', {}), on = tw.start, m = P.monday(d);
    const wk = [0, 1, 2, 3, 4, 5, 6].map(i => rec(add(m, i))), sum = wk.reduce((a, x) => a + X.moved(x), 0), str = wk.filter(x => x.done?.f).length;
    const L = T.session(p, d), y = q('.view', v)?.scrollTop || 0, first = T.moves(p, d)[0], s = steps(), t = real(), n = s.d[t] || 0, sg = X.stepGoal(s, t), wg = P.waterGoal(p), y1 = sync().t, old = y1 && Date.now() / 1000 - y1 > 86400;
    const R3 = [{ n: 'Шаги', v: n / sg, c: '--or', t: `${ru(n)} <small>из ${ru(sg)}</small>` }, { n: 'Минуты', v: mv / g, c: '--mn', t: `${mv} <small>из ${g}</small>` }, wg && { n: 'Вода', v: (r.ml || 0) / wg, c: '--wa', t: `${litres(r.ml || 0)} <small>из ${litres(wg)} л</small>` }].filter(Boolean);
    v.innerHTML = `<div class="view${fresh ? ' fresh' : ''}"><header class="head"><div class="t"><h1>Движение</h1></div></header><div class="wrap">
<section class="card num"><div class="act">${rings(R3)}<dl>${map(R3, x => `<div><dt style="--k:var(${x.c})">${x.n}</dt><dd>${x.t}</dd></div>`)}</dl></div>${!y1 ? `<div class="row wd" style="margin-top:16px"><button class="btn go" id="sset" data-a="stepset">Подключить шаги</button><button class="btn" id="sman" data-a="stepman">Вписать</button></div>` : old ? `<p>Последние шаги пришли: ${when(y1)}</p><button class="btn wide" id="sset" data-a="stepset" style="margin-top:12px">Проверить подключение</button>` : `<small id="syn">Шаги из «Здоровья», ${when(y1)}</small>`}</section>
<section class="card num"><h2>${on ? X.sportOf(tw.k || 'walk') : 'Прогулка'}</h2><p class="big" style="margin-top:12px">${on ? `<span id="wt">${C.walkClock(on)}</span>` : `${w} <small>из ${g} минут</small>`}</p><div class="row" style="margin-top:16px"><button class="btn go" id="wgo" data-a="${on ? 'walkstop' : 'walkstart'}">${on ? 'Закончить' : 'Начать'}</button>${on ? '' : `<button class="btn" id="w10" data-a="walk" data-n="10">+10 минут</button>`}</div>${on ? '' : `<button class="btn wide" id="sport" data-a="sport" style="margin-top:10px">Другая тренировка</button>`}${on || !w ? '' : `<button class="link" id="wm" data-a="walk" data-n="-10">Убрать 10 минут</button>`}<small>За неделю ${sum} ${pl(sum, 'минута', 'минуты', 'минут')}, ориентир ВОЗ 150</small></section>
${stepCard(s, t, sg)}
<section class="card duo"><div><h2>Силовая</h2><p>${T.isTrain(p, d) ? 'Сегодня' : ringDays(p)}, ${mn(T.minutes(L))}</p><p>На неделе: ${str}</p><button class="btn go" id="tgo" data-a="train">Начать</button></div><img src="${still(first)}" alt=""></section>
<section class="card duo"><div><h2>Разминка</h2><p>У стола, 3 минуты</p><button class="btn go" id="ogo" data-a="office">Начать</button></div><img src="${still('twist')}" alt=""></section>
<section class="card num"><h2>Награды</h2><ul class="meds">${map(X.awards(allDays(), s), a => `<li class="${a.on ? 'on' : ''}"><i>${a.big}</i><b>${a.n}</b>${a.on ? '' : `<small>${a.need === 1 ? 'впереди' : `${ru(a.have)} из ${ru(a.need)}`}</small>`}</li>`)}</ul><button class="btn wide" id="hist" data-a="hist" style="margin-top:16px">Все тренировки</button></section>
<h2 class="sec">Упражнения</h2><div class="grid">${map(Object.keys(T.EX), id => `<button class="exb" id="x-${id}" data-a="ex" data-id="${id}"><img src="${still(id)}" alt="" loading="lazy"><b>${T.EX[id].n}</b></button>`)}</div>
<section class="card warn"><h2>Стоп и 112</h2><p>Боль в груди, одышка в покое, темнеет в глазах.</p></section></div></div>`;
    q('.view', v).scrollTop = y;
  }
  function stepCard(s, t, sg) {
    if (!Object.keys(s.d).length) return '';
    const mon = S.sv === 'm', k = x => (x ? ru(x / 1000) : ''), tr = X.trend(s, t), ds = [6, 5, 4, 3, 2, 1, 0].map(i => add(t, -i)), B0 = mon ? X.weeks(s, t).map((x, i, a) => ({ v: x.v, on: i === a.length - 1, l: P.toD(x.m).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' }) })) : ds.map(x => ({ v: s.d[x] || 0, on: x === t, l: DS[P.dow(x)] })), top = Math.max(sg, ...B0.map(x => x.v));
    return `<section class="card num"><h2>Шаги</h2><div class="seg" style="background:var(--card2)">${map([['w', 'Неделя'], ['m', 'Месяц']], x => `<button id="sv-${x[0]}" data-a="stepview" data-v="${x[0]}" aria-pressed="${(mon ? 'm' : 'w') === x[0]}">${x[1]}</button>`)}</div><ol class="bars st">${map(B0, x => `<li class="${x.on ? 'on' : ''}"><b>${k(x.v)}</b><i ${x.v ? '' : 'class="z"'} style="height:${x.v / top * 84}px"></i>${x.l}</li>`)}</ol><small>${mon ? 'Тысяч шагов в день, в среднем за неделю' : 'Тысяч шагов в день'}</small>${tr.a ? `<p>В среднем ${ru(tr.a)}${tr.by ? `, на ${ru(Math.abs(tr.by))} ${tr.by > 0 ? 'больше' : 'меньше'}, чем неделей раньше` : ''}</p>` : ''}${sync().t ? '<button class="link" id="sman" data-a="stepman">Вписать или сменить цель</button>' : ''}</section>`;
  }

  /* ── Шаги из «Здоровья»: айфон сам отправляет числа, приложение забирает их при открытии ── */
  const BOX = 'https://ntfy.sh/', sync = () => store.get('sync', {}), addr = () => { let y = sync(); if (!y.id) { y = { id: 'den-' + [...crypto.getRandomValues(new Uint8Array(12))].map(x => x.toString(16).padStart(2, '0')).join('') }; store.set('sync', y); } return BOX + y.id; };
  const when = t => { const n = new Date(t * 1000), d = P.iso(n), h = P.hhmm(n.getHours() * 60 + n.getMinutes()); return d === real() ? h : d === add(real(), -1) ? 'вчера в ' + h : dm(d); };
  const HOW = [['Команда', [
    'Нажми «Создать команду». Добавь <b>Найти образцы здоровья</b>: тип <b>Шаги</b>, дата начала <b>за последние 7 дней</b>, сортировка по дате начала, <b>сначала старые</b>, группировать по <b>дням</b>, <b>заполнить пропуски</b>',
    'Добавь <b>Объединить текст</b>',
    'Добавь <b>Получить содержимое URL</b>. Вставь адрес, он уже скопирован. Раскрой настройки: метод <b>POST</b>, тело запроса <b>Файл</b>, файл <b>Объединённый текст</b>',
    'Назови команду <b>Шаги</b> и запусти. На все вопросы: <b>разрешать всегда</b>']], ['Автозапуск', [
    'Открой вкладку <b>Автоматизация</b>, создай новую: <b>Приложение</b>. Выбери 2–3, которые открываешь каждый день, и <b>Открыто</b>',
    'Включи запуск <b>без вопроса</b> и выбери команду <b>Шаги</b>']]];
  function stepSet() {
    addr(); let n = 0; const y = sync();
    sheet('Автоматические шаги', 'Настроишь один раз, дальше они приходят сами.', `${map(HOW, h => `<div class="card"><h3>${h[0]}</h3><ol class="how st">${map(h[1], x => `<li><b>${++n}</b><span>${x}</span></li>`)}</ol>${n === 4 ? `<a class="btn wide" id="mk" href="shortcuts://create-shortcut" data-a="stepcopy" style="margin-top:8px">Создать команду</a><button class="link" id="cp" data-a="stepcopy" data-say="1">Скопировать адрес</button><small>Команда «Шаги» уже есть? Замени в ней «Скопировать в буфер обмена» на пункт 3.</small>` : ''}</div>`)}<p><small>Число шагов идёт через бесплатный сервис ntfy.sh под случайным именем и хранится там 12 часов. Вес и всё остальное остаётся на телефоне.</small></p>${y.t ? '<button class="link bad" data-a="stepoff">Отключить</button>' : ''}<p class="err" id="y-e" role="alert"></p>`, `<button class="btn go wide" id="chk" data-a="stepcheck">Проверить</button>`);
  }
  let last = 0, busy = null;
  async function load(ask) { // 'ok' есть новые, 'same' ничего нового, 'bad' пришло не то, 'net' нет связи
    const y = sync(); if (!y.id) return 'same';
    if (!ask && Date.now() - last < 15e3) return 'same'; last = Date.now();
    let got = null; // отправленное число видно в ящике через 1–2 секунды, поэтому спрашиваем не один раз
    for (let i = 0; !got && i < (ask ? 4 : 2); i++) {
      if (i) await new Promise(r => setTimeout(r, ask ? 1500 : 3000));
      try { const r = await fetch(`${BOX}${y.id}/json?poll=1&since=latest`, { cache: 'no-store', signal: AbortSignal.timeout?.(9000) }); if (!r.ok) return 'net'; got = X.mail(await r.text(), y.t); } catch { return 'net'; }
    }
    if (!got || sync().id !== y.id) return 'same';
    const s = X.receive(store.get('steps', {}), got.text, P.iso(new Date(got.t * 1000))); if (!s) return 'bad';
    store.set('steps', s); store.set('sync', { id: y.id, t: got.t });
    if (!y.t) { const n = s.d[real()]; if (q('#chk')) close(); say(n ? `Подключено. Сегодня ${ru(n)} ${pl(n, 'шаг', 'шага', 'шагов')}` : 'Шаги подключены'); }
    if (S.tab === 'move' && q('#v') && !q('.start')) draw();
    return 'ok';
  }
  const pull = ask => (busy = busy || load(ask).finally(() => { busy = null; }));
  async function stepCheck() {
    const e = q('#y-e'); e.textContent = 'Проверяю…'; const r = await pull(true), el = q('#y-e'); if (!el) return;
    if (r === 'ok') { close(); return say('Шаги приходят'); }
    el.textContent = r === 'net' ? 'Нет связи. Проверь интернет' : r === 'bad' ? 'Пришло не то. Проверь пункты 1 и 2' : sync().t ? `Нового пока нет. Последние шаги: ${when(sync().t)}` : 'Пока пусто. Запусти команду «Шаги» и вернись сюда';
    el.scrollIntoView({ block: 'end' });
  }
  const stepMan = () => { const s = steps(), t = real(); sheet('Шаги', '', `<div class="g2">${fld('t-n', 'Шагов', s.d[t] || '', 'inputmode="numeric"')}${fld('t-d', 'Дата', t, `type="date" max="${t}"`)}</div>${fld('t-g', 'Цель в день', X.stepGoal(s, t), 'inputmode="numeric"')}<p class="err" id="t-e" role="alert"></p>${sync().t ? '<button class="link" data-a="stepset">Автоматические шаги</button>' : ''}`, `<button class="btn go wide" data-a="stepsave">Записать</button>`); };
  function stepSave() {
    const whole = id => { const x = q(id).value.replace(/[\s\u00a0.,]/g, ''); return x === '' ? null : /^\d+$/.test(x) ? +x : NaN; }, n = whole('#t-n'), g = whole('#t-g'), d = q('#t-d').value, e = t => { q('#t-e').textContent = t; };
    if (n !== null && !(n >= 0 && n <= 100000)) return e('Проверь число шагов'); if (g !== null && !(g >= 1000 && g <= 50000)) return e('Цель: от 1 000 до 50 000'); if (!P.isDate(d) || d > real()) return e('Проверь дату');
    const auto = X.stepGoal({ ...steps(), goal: 0 }, real());
    close(); change('steps', o => { Object.assign(o, X.clean(o)); o.d = { ...o.d }; o.m = { ...o.m }; if (n) { if (o.d[d] !== n) o.m[d] = 1; o.d[d] = n; } else if (n === 0) { delete o.d[d]; delete o.m[d]; } if (g && g !== auto) o.goal = g; else delete o.goal; }, n ? `Записал: ${ru(n)} ${pl(n, 'шаг', 'шага', 'шагов')}` : 'Записал');
  }

  /* ── Тренировки по видам ── */
  function sportSheet() {
    const p = prof(); S.sp = S.sp || 'swim';
    sheet('Тренировка', '', `${P.needDoctor(p) ? '<div class="card warn"><p>Сначала покажи план врачу.</p></div>' : ''}<div class="f"><span>Вид</span><div class="chips" id="sk">${kinds()}</div></div><button class="btn wide" data-a="sportgo">${I.play}Начать сейчас</button>${fld('t-m', 'Или уже сделал, минут', '', 'inputmode="numeric"')}<p class="err" id="t-e" role="alert"></p>`, `<button class="btn go wide" data-a="sportsave">Записать</button>`);
  }
  const kinds = () => map(Object.entries(X.SPORT), ([k, n]) => `<button data-a="sportk" data-k="${k}" aria-pressed="${S.sp === k}">${n}</button>`);
  function sportSave() {
    const n = Math.round(num(q('#t-m').value) || 0), k = S.sp; if (!(n >= 1 && n <= 600)) { q('#t-e').textContent = 'Впиши минуты, от 1 до 600'; return q('#t-m').focus(); }
    close(); change('day-' + (S.tab === 'day' ? S.d : S.today), r => { if (k === 'walk') r.walk = Math.min(600, (r.walk || 0) + n); else r.tr = [...(r.tr || []), { k, m: n }]; }, `${X.sportOf(k)}: ${mn(n)}`);
  }
  function histSheet() {
    const L = allDays().sort((a, b) => (a[0] < b[0] ? 1 : -1)).flatMap(([d, r]) => [...(r.walk ? [{ d, k: 'walk', n: X.SPORT.walk, m: r.walk }] : []), ...(r.tr || []).map((x, i) => ({ d, i, n: X.sportOf(x.k), m: +x.m || 0 })), ...(r.done?.f ? [{ d, k: 'f', n: 'Силовая', m: 0 }] : [])]).slice(0, 120);
    sheet('Все тренировки', '', L.length ? `<div class="card">${map(L, x => `<div class="dish num"><span><b>${x.n}${x.m ? ', ' + mn(x.m) : ''}</b><small>${dm(x.d)}</small></span><button class="x" data-a="histdel" data-d="${x.d}" ${x.k ? `data-k="${x.k}"` : `data-i="${x.i}"`} aria-label="Удалить: ${x.n}, ${dm(x.d)}">${I.trash}</button></div>`)}</div>` : '<p>Пока пусто</p>');
  }
  const dose = x => (x.reps ? `${x.reps} раз${T.EX[x.id].both ? ' на каждую сторону' : ''}` : `${x.sec} секунд`);
  const video = (u, t = 'Видео с техникой') => `<a class="btn wide" href="${u}" target="_blank" rel="noopener noreferrer">${I.play}${t}</a>`;
  function exSheet(id) {
    const e = T.EX[id];
    sheet(e.n, '', `<div class="show"><img src="${moving(id)}" alt="Анимация: ${e.n}"></div><ul class="cue">${map(e.a, s => `<li>${s}</li>`)}</ul>${e.x ? `<p class="no">${e.x}</p>` : ''}${e.v ? video(e.v) : ''}`);
  }
  function trainSheet() {
    const p = prof(), L = T.session(p, S.today), one = L.filter(x => x.round === 1), n = L.at(-1).round, days = T.trainDays(p);
    sheet('Силовая', `${mn(T.minutes(L))}, ${n} ${pl(n, 'круг', 'круга', 'кругов')}`, `${P.needDoctor(p) ? '<div class="card warn"><p>Сначала покажи план врачу.</p></div>' : ''}<div class="card">${map(one, x => `<button class="dish" data-a="ex" data-id="${x.id}"><img src="${still(x.id)}" alt=""><span><b>${T.EX[x.id].n}</b><small>${dose(x)}</small></span>${I.right}</button>`)}</div><div class="f"><span>Дни силовых</span><div class="days">${map(DS, (t, i) => `<button data-a="tday" data-v="${i}" aria-pressed="${days.includes(i)}">${t}</button>`)}</div></div>`, `<button class="btn go wide" data-a="play" data-k="f">Начать</button>`);
  }
  function officeSheet() {
    sheet('Разминка', '6 упражнений по 30 секунд', `<div class="card">${map(T.OFFICE, x => `<button class="dish" data-a="ex" data-id="${x.id}"><img src="${still(x.id)}" alt=""><span><b>${T.EX[x.id].n}</b></span>${I.right}</button>`)}</div>${video(T.OFFICE_VIDEO, 'Видео разминки')}`, `<button class="btn go wide" data-a="play" data-k="s">Начать</button>`);
  }

  /* Тренировка на весь экран: показ, счёт, отдых */
  let pl8 = null, tm = null;
  function play(kind) {
    const L = kind === 'f' ? T.session(prof(), S.today) : T.OFFICE.map(x => ({ ...x, rest: 0 }));
    close(); C.wake(true); C.sound(); pl8 = { kind, L, i: 0, mode: 'do', left: null, end: 0 }; S.play = true; if (kind === 's') startClock(L[0].sec); player(); clearInterval(tm); tm = setInterval(beat, 250);
  }
  const startClock = s => { pl8.end = Date.now() + s * 1000; pl8.left = null; };
  const left = () => (pl8.left ?? Math.max(0, Math.ceil((pl8.end - Date.now()) / 1000)));
  function player() {
    const f = q('#full'), o = pl8; app.classList.toggle('cooking', !!o); q('#page').inert = !!o || app.classList.contains('open');
    if (!o) { f.innerHTML = ''; return; }
    const x = o.L[o.i], e = T.EX[x.id], nx = o.L[o.i + 1], run = o.end || o.left !== null, rounds = o.L.at(-1).round;
    const top = `<div class="tp"><b>${o.kind === 'f' ? `Силовая${rounds > 1 ? `, круг ${x.round} из ${rounds}` : ''}` : 'Разминка'}</b><button class="x" data-a="playx" aria-label="Закрыть тренировку">${I.x}</button></div><div class="prog">${map(o.L, (_, i) => `<i class="${i < o.i || (i === o.i && o.mode === 'rest') ? 'd' : ''}"></i>`)}</div>`;
    f.innerHTML = o.mode === 'rest' ? `<section class="cook play" role="dialog" aria-modal="true" aria-label="Отдых">${top}<div class="mid"><h1>Отдых</h1><p class="cnt num" id="pc">${clock(left())}</p><p class="nx">Дальше: ${T.EX[nx.id].n}</p><div class="show s"><img src="${moving(nx.id)}" alt=""></div></div><div class="row"><button class="btn" data-a="plus15">+15 секунд</button><button class="btn go" id="pn" data-a="pnext">Дальше</button></div></section>`
      : `<section class="cook play" role="dialog" aria-modal="true" aria-label="${e.n}">${top}<div class="mid"><div class="show"><img src="${moving(x.id)}" alt="Анимация: ${e.n}"></div><h1>${e.n}</h1><p class="cnt num" id="pc">${x.reps ? `${x.reps} <small>раз${e.both ? ' на сторону' : ''}</small>` : clock(run ? left() : x.sec)}</p><ul class="cue">${map(e.a, s => `<li>${s}</li>`)}</ul></div><div class="row">${e.v && o.kind === 'f' ? `<a class="btn sq" href="${e.v}" target="_blank" rel="noopener noreferrer" aria-label="Видео с техникой">${I.play}</a>` : ''}${o.kind === 's' ? `<button class="btn" id="pp2" data-a="pause">${o.left === null ? 'Пауза' : 'Продолжить'}</button><button class="btn go" id="pn" data-a="pnext">Дальше</button>` : x.sec && !run ? `<button class="btn go" id="pn" data-a="pgo">Старт</button>` : `<button class="btn go" id="pn" data-a="pnext">${o.i === o.L.length - 1 ? 'Закончить' : 'Сделал'}</button>`}</div></section>`;
    q('#pn').focus({ preventScroll: true });
  }
  function beat() {
    if (!pl8) return clearInterval(tm);
    const timed = pl8.mode === 'rest' || pl8.end; if (!timed || pl8.left !== null) return;
    const s = left(), c = q('#pc'); if (c && (pl8.mode === 'rest' || pl8.L[pl8.i].sec)) c.textContent = clock(s);
    if (s <= 0) { C.beep(); next(); }
  }
  function next() {
    const o = pl8, x = o.L[o.i], last = o.i === o.L.length - 1;
    if (o.mode === 'do' && last) { stop(); C.beep(); return change('day-' + S.today, r => { r.done = { ...r.done, [o.kind]: true }; }, o.kind === 'f' ? 'Силовая сделана' : 'Разминка сделана'); }
    o.end = 0; o.left = null;
    if (o.mode === 'do' && x.rest) { o.mode = 'rest'; startClock(x.rest); } else { o.mode = 'do'; o.i++; if (o.kind === 's') startClock(o.L[o.i].sec); }
    player();
  }
  function stop() { pl8 = null; S.play = false; clearInterval(tm); C.wake(false); player(); draw(); }

  /* ── Прогресс ── */
  const W = 326, H = 158;
  function line(pts, goals, unit) {
    const vs = pts.map(x => x.v), near = goals.filter(g => g >= Math.min(...vs) - 7).slice(0, 4);
    let lo = Math.min(...vs, ...near), hi = Math.max(...vs); if (hi - lo < 4) { hi += 2; lo -= 2; } const pad = (hi - lo) * .1; lo -= pad; hi += pad;
    const t0 = pts[0].d, span = Math.max(7, P.diff(t0, pts.at(-1).d)), X = d => 8 + P.diff(t0, d) / span * (W - 62), Y = v => 18 + (hi - v) / (hi - lo) * (H - 46), sel = Math.min(S.pt ?? pts.length - 1, pts.length - 1), c = pts[sel];
    return `<svg class="chart num" viewBox="0 0 ${W} ${H}" role="img" aria-label="График: с ${ru(vs[0])} до ${ru(vs.at(-1))} ${unit}">${map(near, g => `<path d="M8 ${Y(g).toFixed(1)}H${W - 44}" class="gl"/><text x="${W}" y="${(Y(g) + 5).toFixed(1)}" text-anchor="end">${ru(g)}</text>`)}<path d="M${pts.map(x => X(x.d).toFixed(1) + ' ' + Y(x.v).toFixed(1)).join('L')}" class="ln"/>${map(pts, (x, i) => `<g data-a="pt" data-i="${i}"><circle cx="${X(x.d).toFixed(1)}" cy="${Y(x.v).toFixed(1)}" r="16" fill="transparent"/><circle cx="${X(x.d).toFixed(1)}" cy="${Y(x.v).toFixed(1)}" r="${i === sel ? 7 : 4.5}" class="pt${i === sel ? ' on' : ''}"/></g>`)}<text x="8" y="${(Y(vs[0]) - 13).toFixed(1)}" class="v0">${ru(vs[0])}</text><text x="8" y="${H - 4}">${dm(t0)}</text>${pts.length > 1 ? `<text x="${Math.min(W - 44, X(pts.at(-1).d) + 8).toFixed(0)}" y="${H - 4}" text-anchor="end">${dm(pts.at(-1).d)}</text>` : ''}</svg><p class="sel num">${dm(c.d)}: <b>${ru(c.v)} ${unit}</b></p>`;
  }
  function weightCard(p) {
    const l = weights(), K = B.kgList(l), kg = K.at(-1)?.kg || p.weight, d0 = p.weight ? kg - p.weight : 0, nx = B.nextStep(p, kg), Ws = B.sorted(l).filter(x => x.w > 0), waist = S.ch === 'w' && Ws.length, pts = waist ? Ws.map(x => ({ d: x.d, v: x.w })) : K.map(x => ({ d: x.d, v: x.kg }));
    return `${B.tooFast(l) ? `<section class="card warn"><h2>Слишком быстро</h2><p>Три недели подряд уходит больше 1,5 кг. Ешь больше и покажись врачу: быстрый сброс повышает риск камней в желчном пузыре (NIDDK).</p></section>` : ''}
<section class="card num"><div class="me"><div><h2>Вес</h2><p class="big">${kg ? ru(kg) : '–'} <small>кг</small></p>${d0 ? `<p>${d0 < 0 ? '−' : '+'}${ru(Math.abs(d0))} кг со старта</p>` : ''}${nx ? `<p>Ближайшая цель ${ru(nx)}</p>` : kg && p.goal && kg <= p.goal ? '<p>Цель достигнута</p>' : ''}${Ws.length ? `<p>Талия ${ru(Ws.at(-1).w)} см</p>` : ''}</div><img src="img/body/${B.stage(p, kg)}.webp" alt="Фигура: ступень ${B.stage(p, kg)} из 5"></div>
${Ws.length ? `<div class="seg" style="background:var(--card2);margin:0 0 10px">${map([['k', 'Вес'], ['w', 'Талия']], x => `<button id="ch-${x[0]}w" data-a="ch" data-v="${x[0]}" aria-pressed="${(waist ? 'w' : 'k') === x[0]}">${x[1]}</button>`)}</div>` : ''}${pts.length > 1 ? line(pts, waist ? [102, 94] : B.steps(p), waist ? 'см' : 'кг') : ''}<div class="row"><button class="btn go" id="wadd" data-a="weigh">Записать</button>${l.length > 1 ? `<button class="btn" id="wall" data-a="wlist">Все записи</button>` : ''}</div></section>`;
  }
  function drawProg(v) {
    const p = prof(), d = S.today, g = P.waterGoal(p), days = [6, 5, 4, 3, 2, 1, 0].map(i => add(d, -i)), ml = days.map(x => rec(x).ml || 0), top = Math.max(g || 0, ...ml, 1000);
    const w = P.week(p, d), m = P.monday(d), used = [0, 1, 2, 3, 4, 5, 6].reduce((a, i) => a + (add(m, i) >= (p.start || m) ? P.drunk(rec(add(m, i)), p) : 0), 0), bud = P.planMl(p, m), y = q('.view', v)?.scrollTop || 0;
    const hs = days.map(x => sleep(x).h), md = days.map(x => rec(x).mood).filter(Boolean), stp = store.get('step-' + m), okN = Array.from({ length: 30 }, (_, i) => rec(add(d, -i)).urge?.ok || 0).reduce((a, b) => a + b, 0);
    const lastM = P.dow(d) === 6 ? m : add(m, -7), sm = B.summary(p, lastM, rec);
    v.innerHTML = `<div class="view"><header class="head"><div class="t"><h1>Прогресс</h1><button class="x" id="gear" data-a="set" aria-label="Настройки" style="background:rgba(6,10,32,.42)">${I.gear}</button></div></header><div class="wrap">
${P.needDoctor(p) ? `<section class="card warn"><h2>Сначала к врачу</h2><p>Покажи ему план до старта: дозы лекарств при похудении иногда меняют.</p></section>` : ''}
${weightCard(p)}
${stp || sm.any ? `<section class="card"><h2>${stp ? 'Шаг недели' : lastM === m ? 'Итоги недели' : 'Итоги прошлой недели'}</h2>${stp ? `<p class="stp">${esc(stp.t)}</p>` : ''}${sm.any ? `<button class="btn wide" id="wsum" data-a="sum" data-m="${lastM}" style="margin-top:14px">${stp && lastM !== m ? 'Итоги прошлой недели' : 'Посмотреть'}</button>` : ''}</section>` : ''}
${P.baseMl(p) ? `<section class="card num"><h2>${w ? `Банки: ${litres(used)} из ${litres(bud)} л` : `Банки: план с ${dm(p.start)}`}</h2><ol class="bars c">${map([1, 2, 3, 4, 5, 6, 7], i => `<li class="${Math.min(w, 7) === i ? 'on' : ''}"><b>${litres(P.weekMl(p, i))}</b><i style="height:${P.weekMl(p, i) / P.weekMl(p, 1) * 84}px"></i>${i}</li>`)}</ol><small>Литров в неделю, по неделям плана</small>${okN ? `<p>Тянуло, но обошёлся: ${okN} ${pl(okN, 'раз', 'раза', 'раз')} за 30 дней</p>` : ''}</section>` : ''}
<section class="card num"><h2>Сон</h2>${hs.some(Boolean) ? `<ol class="bars s">${map(days, (x, i) => `<li class="${x === d ? 'on' : ''}"><b>${hs[i] ? ru(hs[i]) : ''}</b><i ${hs[i] ? '' : 'class="z"'} style="height:${(hs[i] || 0) / 10 * 84}px"></i>${DS[P.dow(x)]}</li>`)}</ol><small>Часов за ночь. Норма от 7 (CDC)</small>` : ''}${md.length ? `<p>Настроение: ${B.MOOD[Math.round(md.reduce((a, b) => a + b, 0) / md.length) - 1].toLowerCase()}</p>` : ''}<button class="btn wide" id="sadd" data-a="sleep" style="margin-top:14px">Записать сон и настроение</button></section>
<section class="card num"><h2>Вода</h2>${g ? '' : '<p>Норму назовёт врач</p>'}<ol class="bars">${map(days, (x, i) => `<li class="${x === d ? 'on' : ''}"><b>${ml[i] ? litres(ml[i]) : ''}</b><i ${ml[i] ? '' : 'class="z"'} style="height:${ml[i] / top * 84}px"></i>${DS[P.dow(x)]}</li>`)}</ol>${g ? `<small>Литров в день, цель ${litres(g)}</small>` : ''}</section>
${opt('men', 'doc', 'Мужское здоровье', '')}</div></div>`;
    q('.view', v).scrollTop = y;
  }

  /* ── Вес и талия ── */
  const fld = (id, label, v, x = 'inputmode="decimal"') => `<div class="f"><label for="${id}">${label}</label><input id="${id}" ${x} autocomplete="off" value="${esc(v ?? '')}"></div>`;
  function weigh(day) {
    const d = day || (S.tab === 'day' ? S.d : S.today), e = weights().find(x => x.d === d) || {}, s = v => (v ? String(v).replace('.', ',') : '');
    sheet('Вес и талия', '', `<div class="g2">${fld('w-kg', 'Вес, кг', s(e.kg))}${fld('w-cm', 'Талия, см', s(e.w))}</div>${fld('w-d', 'Дата', d, `type="date" max="${S.today}"`)}<p><small>Лента посередине между нижним ребром и верхом тазовой кости, на выдохе.</small></p><p class="err" id="w-e" role="alert"></p>`, `<button class="btn go wide" data-a="wsave">Записать</button>`);
  }
  function wsave() {
    const kg = num(q('#w-kg').value), w = num(q('#w-cm').value), d = q('#w-d').value, e = t => { q('#w-e').textContent = t; };
    if (!P.isDate(d) || d > S.today) return e('Проверь дату');
    if (!kg && !w) return e('Впиши вес или талию');
    if (kg && !(kg >= 40 && kg <= 300)) return e('Проверь вес'); if (w && !(w >= 50 && w <= 220)) return e('Проверь талию');
    const prev = B.kgList(weights()).filter(x => x.d < d).at(-1);
    close(); change('weights', o => { const old = (o.l || []).find(x => x.d === d) || {}; o.l = B.sorted([...(o.l || []).filter(x => x.d !== d), { ...old, d, ...(kg ? { kg } : {}), ...(w ? { w } : {}) }]); }, prev && kg ? `Записал: ${ru(kg)} кг, ${kg <= prev.kg ? '−' : '+'}${ru(Math.abs(kg - prev.kg))}` : 'Записал');
    S.pt = null; draw();
  }
  const wlist = () => sheet('Все записи', '', `<div class="card">${map(B.sorted(weights()).reverse(), x => `<div class="dish num"><span><b>${x.kg ? ru(x.kg) + ' кг' : ''}${x.kg && x.w ? ', ' : ''}${x.w ? 'талия ' + ru(x.w) + ' см' : ''}</b><small>${dm(x.d)}</small></span><button class="x" data-a="wedit" data-d="${x.d}" aria-label="Изменить ${dm(x.d)}">${I.form}</button><button class="x" data-a="wdel" data-d="${x.d}" aria-label="Удалить ${dm(x.d)}">${I.trash}</button></div>`)}</div>`);

  /* ── Сон ── */
  function sleepSheet(day) {
    const d = day || (S.tab === 'day' ? S.d : S.today), s = sleep(d), r = rec(d), p = prof(); S.sd = d; S.md = r.mood || 0;
    sheet('Сон и настроение', d === S.today ? '' : dm(d), `<div class="g2">${fld('s-a', 'Лёг в', s.a || p.bed, 'type="time"')}${fld('s-b', 'Встал в', s.b || (d === S.today && new Date().getHours() < 16 && new Date().getHours() > 3 ? nowT() : p.wake), 'type="time"')}</div><div class="f"><span>Настроение</span><div class="chips" id="md">${moods()}</div></div>`, `<button class="btn go wide" data-a="ssave">Записать</button>`);
  }
  const moods = () => map(B.MOOD, (t, i) => `<button data-a="mood" data-v="${i + 1}" aria-pressed="${S.md === i + 1}">${t}</button>`);
  function ssave() {
    const a = q('#s-a').value, b = q('#s-b').value, d = S.sd, md = S.md, h = B.sleepOf({ sl: { a, b } }).h;
    close(); change('day-' + d, r => { if (a && b) r.sl = { a, b }; if (md) r.mood = md; }, h ? `Сон ${ru(h)} ч` : 'Записал');
  }

  /* ── Итоги недели ── */
  function sum(m) {
    const p = prof(), s = B.summary(p, m, rec), to = add(m, 7); S.sm = { m, to, step: s.step };
    sheet('Итоги недели', C.span(m), `<div class="card"><h3>Получилось</h3>${s.good.length ? `<ul class="cue">${map(s.good, t => `<li>${t}</li>`)}</ul>` : '<p>Записей мало. Начнём с одного дела.</p>'}</div><div class="card now"><small>Один шаг на неделю</small><h2>${s.step.t}</h2></div>`, `<button class="btn go wide" data-a="stake">Беру</button>`);
  }

  /* ── Свои блюда ── */
  function ownSheet(id) {
    const x = mine().find(o => o.id === id) || { k: 'm', p: 1 }; S.own = { id: x.id, k: x.k, ph: x.ph || '' };
    sheet(x.id ? 'Изменить блюдо' : 'Своё блюдо', '', `${fld('o-n', 'Название', x.n, 'maxlength="60" enterkeyhint="next"')}<div class="f"><span>Когда</span><div class="chips" id="ok">${okind()}</div></div><div class="g2">${fld('o-t', 'Минут', x.t, 'inputmode="numeric"')}${fld('o-p', 'Порций', x.p, 'inputmode="numeric"')}</div><div class="f"><label for="o-i">Продукты, каждый с новой строки</label><textarea id="o-i" rows="5" placeholder="Курица 300 г&#10;Рис 120 г&#10;Соль">${esc(x.i)}</textarea></div><div class="f"><label for="o-d">Шаги, каждый с новой строки</label><textarea id="o-d" rows="4">${esc(x.d)}</textarea></div><div id="oph">${photo()}</div><p class="err" id="o-e" role="alert"></p>${x.id ? `<button class="link bad" data-a="odel" data-id="${x.id}">Удалить блюдо</button>` : ''}`, `<button class="btn go wide" data-a="osave">Сохранить</button>`);
  }
  const okind = () => map([['b', 'Завтрак'], ['m', 'Обед или ужин']], x => `<button data-a="okind" data-v="${x[0]}" aria-pressed="${S.own.k === x[0]}">${x[1]}</button>`);
  const photo = () => `${S.own.ph ? `<img class="ph" src="${esc(S.own.ph)}" alt="Фото блюда">` : ''}<button class="btn wide" data-a="ophoto">${S.own.ph ? 'Другое фото' : 'Добавить фото'}</button>`;
  function osave() {
    const n = clean(q('#o-n').value), i = q('#o-i').value.trim(), d = q('#o-d').value.trim(), t = num(q('#o-t').value) || 20, p = Math.max(1, Math.min(12, num(q('#o-p').value) || 1)), o = S.own;
    if (!n) { q('#o-e').textContent = 'Впиши название'; return q('#o-n').focus(); }
    const x = { id: o.id || 'my' + Date.now(), n, k: o.k, t: Math.min(600, Math.round(t)), p, i: i.slice(0, 3000), d: d.slice(0, 5000), ph: o.ph };
    change('mine', m => { m.l = [...(m.l || []).filter(y => y.id !== x.id), x]; }); P.syncMine(mine()); draw(); C.recipe(x.id); say('Блюдо сохранено');
  }
  function ophoto() { // сжимаем до 640 пикселей, чтобы копия не разрасталась
    const f = document.createElement('input'); f.type = 'file'; f.accept = 'image/*'; f.hidden = true; document.body.append(f); f.oncancel = () => f.remove();
    f.onchange = () => {
      const u = URL.createObjectURL(f.files[0]), im = new Image(); f.remove();
      im.onload = () => { const s = 640, c = document.createElement('canvas'), k = Math.min(im.naturalWidth, im.naturalHeight); c.width = c.height = s; c.getContext('2d').drawImage(im, (im.naturalWidth - k) / 2, (im.naturalHeight - k) / 2, k, k, 0, 0, s, s); S.own.ph = c.toDataURL('image/jpeg', .78); URL.revokeObjectURL(u); const el = q('#oph'); if (el) el.innerHTML = photo(); };
      im.onerror = () => { URL.revokeObjectURL(u); say('Это фото не открылось'); }; im.src = u;
    }; f.click();
  }

  /* ── Поел не по меню ── */
  const PLACES = ['Столовая', 'Шаурма', 'Плов', 'Пицца', 'Бургер', 'Суши'];
  function outSheet() {
    const { d, slot } = S.ctx, o = rec(d).out?.[slot] || {}; S.out = { d, slot };
    sheet('Что съел', '', `${fld('u-n', 'Блюдо', o.n, 'maxlength="60"')}<div class="chips">${map(PLACES, t => `<button data-a="oput" data-v="${t}">${t}</button>`)}</div>${o.n ? `<button class="link" data-a="outdel">Вернуть блюдо из меню</button>` : ''}`, `<button class="btn go wide" data-a="outsave">Записать</button>`);
  }

  /* ── Напоминания, покупки для дома ── */
  function remind() {
    const p = prof(), wd = P.monday(S.today), it = P.dayItems({ ...p, days: p.days.length ? [0] : [] }, wd, {}, {}, { train: 1 }), at = k => it.find(x => x.k === k)?.t;
    return [[p.wake, 'Стакан воды', 'каждый день'], [P.hhmm(P.mins(p.wake) + 10), 'Взвеситься', DL[P.dow(p.start || S.today)]], at('s') && [at('s'), 'Разминка 3 минуты', 'по рабочим дням'], [at('g'), 'Прогулка', 'каждый день'], [at('f'), 'Силовая', T.trainDays(p).map(i => DL[i]).join(', ')], [at('d'), 'Ужин на две порции', 'каждый день'], [P.hhmm(P.mins(p.bed) - 30), 'Готовиться ко сну', 'каждый день']].filter(Boolean);
  }
  const remSheet = () => sheet('Напоминания', 'Звонит приложение «Напоминания» на айфоне. Заведи один раз, с повтором.', `<div class="card">${map(remind(), x => `<div class="dish num"><time>${x[0]}</time><span><b>${x[1]}</b><small>${x[2]}</small></span></div>`)}</div>`, `<button class="btn go wide" data-a="remcopy">${I.copy}Скопировать</button>`);
  const gearCard = () => { const t = store.get('gear', {}); return `<section class="card buy gear"><h3>Один раз для дома</h3>${map(GEAR, x => `<label><input type="checkbox" id="g-${x[0]}" data-gear="${x[0]}" ${t[x[0]] ? 'checked' : ''}><span>${x[1]}<br><small>${x[2]}</small></span></label>`)}</section>`; };

  const actions = {
    ex: x => exSheet(x.id), train: trainSheet, office: officeSheet, play: x => play(x.k), playx: stop, pnext: next, pgo: () => { C.sound(); startClock(pl8.L[pl8.i].sec); player(); }, plus15: () => { pl8.end += 15000; beat(); },
    pause: () => { if (pl8.left === null) pl8.left = left(); else startClock(pl8.left); player(); },
    tday: x => { const i = +x.v, p = prof(); let t = T.trainDays(p); t = t.includes(i) ? t.filter(y => y !== i) : [...t, i].sort(); if (!t.length || t.length > 4) return say(t.length ? 'Мышцам нужен отдых: хватит четырёх дней' : 'Оставь хотя бы один день'); store.set('profile', { ...p, train: t }); draw(); trainSheet(); },
    pt: x => { S.pt = +x.i; draw(); }, ch: x => { S.ch = x.v; S.pt = null; draw(); }, weigh: () => weigh(), wsave, wlist, wedit: x => weigh(x.d),
    wdel: x => { change('weights', o => { o.l = o.l.filter(y => y.d !== x.d); }, 'Удалил запись за ' + dm(x.d)); S.pt = null; draw(); weights().length ? wlist() : close(); },
    sleep: () => sleepSheet(), mood: x => { S.md = +x.v; q('#md').innerHTML = moods(); }, ssave,
    sum: x => sum(x.m), stake: () => { const s = S.sm, e = add(s.m, 6); store.set('step-' + s.to, s.step); if (e <= S.today) store.set('day-' + e, { ...rec(e), done: { ...rec(e).done, q: true } }); close(); draw(); say('Шаг недели: ' + s.step.t); },
    own: x => ownSheet(x.id), okind: x => { S.own.k = x.v; q('#ok').innerHTML = okind(); }, osave, ophoto,
    odel: x => { const sw = store.get('swaps', {}); store.set('swaps', Object.fromEntries(Object.entries(sw).filter(([, v]) => v !== x.id))); change('mine', m => { m.l = m.l.filter(y => y.id !== x.id); }); P.syncMine(mine()); close(); draw(); say('Блюдо удалено'); },
    out: outSheet, oput: x => { q('#u-n').value = x.v; }, outsave: () => { const n = clean(q('#u-n').value) || 'Не из меню', { d, slot } = S.out; close(); change('day-' + d, r => { r.out = { ...r.out, [slot]: { n } }; r.done = { ...r.done, [slot]: true }; }, 'Записал: ' + n); },
    outdel: () => { const { d, slot } = S.ctx; close(); change('day-' + d, r => { delete r.out[slot]; r.done = { ...r.done, [slot]: false }; }, 'Вернул блюдо из меню'); },
    men: x => { const [t, s, b] = men(x.v || 'fat'); if (x.v) { q('.sheet .body').innerHTML = b; q('.sheet .body').scrollTop = 0; } else sheet(t, s, b); },
    stepset: stepSet, stepman: stepMan, stepsave: stepSave, stepcheck: stepCheck, stepoff: () => { store.set('sync', {}); close(); draw(); say('Автоматические шаги отключены'); }, stepcopy: x => navigator.clipboard.writeText(addr()).then(() => { if (x.say) say('Адрес скопирован'); }, () => say('Не получилось скопировать')), stepview: x => { S.sv = x.v; draw(); },
    sport: sportSheet, sportk: x => { S.sp = x.k; q('#sk').innerHTML = kinds(); }, sportsave: sportSave, sportgo: () => C.act('walkstart', { k: S.sp }), hist: histSheet,
    histdel: x => { change('day-' + x.d, r => { if (x.k === 'walk') r.walk = 0; else if (x.k === 'f') r.done = { ...r.done, f: false }; else r.tr = r.tr.filter((_, i) => i !== +x.i); }, 'Удалил запись'); histSheet(); say('Удалил запись', true); },
    rem: remSheet, remcopy: () => navigator.clipboard.writeText(remind().map(x => `${x[0]} ${x[1]} (${x[2]})`).join('\n')).then(() => { close(); say('Список скопирован'); }, () => say('Не получилось скопировать'))
  };
  return { actions, pull, synced: () => !!sync().t, drawMove, drawProg, extras, gearCard, sleep, mine, weights, playing: () => !!pl8, stop };
}
