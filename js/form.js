// Анкета: один вопрос на экран, крупно, кнопка «Дальше» под большим пальцем.
import * as P from './plan.js';
import { AVOID } from './data.js';
import { I, esc, map } from './ui.js';
import { pickFile } from './app.js';

let host, el, D, at, fin, edit, err = '';
const { ru, pl } = P;
const chips = (k, obj, none) => `<div class="chips">${map(Object.entries(obj), ([v, n]) => `<button id="c-${k}${v}" data-a="multi" data-k="${k}" data-v="${v}" aria-pressed="${D[k].includes(v)}">${n}</button>`)}${none ? `<button id="c-${k}" data-a="none" data-k="${k}" aria-pressed="${!D[k].length}">${none}</button>` : ''}</div>`;
const pick = (k, L) => `<div class="chips">${map(L, ([v, n]) => `<button id="p-${k}${v}" data-a="pick" data-k="${k}" data-v="${v}" aria-pressed="${String(D[k]) === String(v)}">${n}</button>`)}</div>`;
const num = (k, label, ph, unit) => `<div class="f"><label for="i-${k}">${label}</label><input id="i-${k}" data-in="${k}" inputmode="decimal" autocomplete="off" placeholder="${ph}" value="${esc(String(D[k] ?? '').replace('.', ','))}" aria-label="${label}, ${unit}"></div>`;
const time = (k, label) => `<div class="f"><label for="i-${k}">${label}</label><input type="time" id="i-${k}" data-in="${k}" value="${esc(D[k])}"></div>`;

export const notHome = () => 'standalone' in navigator && !navigator.standalone && navigator.maxTouchPoints > 1;
const starts = () => {
  const t = P.logicalToday(), L = [[t, 'Сегодня']]; let m = P.monday(P.add(t, 7));
  for (let i = 0; i < 3; i++, m = P.add(m, 7)) L.push([m, P.toD(m).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })]);
  if (D.start && !L.some(x => x[0] === D.start)) L.unshift([D.start, P.toD(D.start).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })]);
  return L;
};
const VOL = [250, 330, 450, 500, 1000, 1500, 2000].map(v => [v, ru(v / 1000, 2) + ' л']);
const drink = (k, vol, label) => `<div class="card"><div class="por"><h3>${label}<br><small>в день</small></h3><div class="step"><button id="m-${k}" data-a="cnt" data-k="${k}" data-n="-1" aria-label="${label}: меньше" ${D[k] ? '' : 'disabled'}>${I.minus}</button><b class="num">${D[k]}</b><button id="l-${k}" data-a="cnt" data-k="${k}" data-n="1" aria-label="${label}: больше" ${D[k] > 9 ? 'disabled' : ''}>${I.plus}</button></div></div>${D[k] ? `<div class="num" style="margin-top:14px">${pick(vol, VOL)}</div>` : ''}</div>`;
// Заставка: человек бежит и худеет. Сначала полный ролик, потом короткий круг уже стройного.
// Рисунок гор повторён дважды одной линией, поэтому шва при прокрутке нет.
const hill = (h, y, step) => `<svg viewBox="0 0 1600 100" preserveAspectRatio="none"><path d="M0 100V${y}${step}${step}V100z" fill="var(--${h})"/></svg>`;
const H1 = 'l70-26 60 30 80-44 90 50 70-22 90 34 80-52 100 40 80-34 80 24', H2 = 'q100-44 200 0t200 0t200 0t200 0';
const scene = () => `<div class="scene" aria-hidden="true"><div class="disc"></div><div class="hl a">${hill('h1', 46, H1)}</div><div class="hl b">${hill('h2', 44, H2)}</div><div class="road"><i></i></div><img id="rn" src="img/${matchMedia('(prefers-reduced-motion:reduce)').matches ? 'run-still' : 'run-0'}.webp" alt=""></div>`;
function runner() {
  const im = el.querySelector('#rn'); if (!im || im.src.includes('still')) return;
  // Сначала первый кадр, потом короткий лёгкий бег по кругу, а когда докачается большой ролик, человек худеет.
  const pic = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(src); i.onerror = no; i.src = src; });
  const show = src => { if (!im.isConnected) throw 0; im.src = src; }, wait = ms => new Promise(r => setTimeout(r, ms));
  (async () => {
    try {
      show(await pic('img/run-a.webp')); const t = performance.now();
      await pic('img/run.webp'); dispatchEvent(new Event('clip'));
      await wait(770 - (performance.now() - t) % 770); show('img/run.webp'); // меняем в начале шага, чтобы не было рывка
      await Promise.all([pic('img/run-loop.webp'), wait(4600)]); show('img/run-loop.webp');
    } catch { dispatchEvent(new Event('clip')); }
  })();
}
const PAGES = [
  { t: () => (notHome() ? 'Добавь на экран «Домой»' : 'День'),
    h: () => notHome() ? `<ol class="how"><li><b>1</b><span>«Поделиться» внизу Safari или в меню с тремя точками</span></li><li><b>2</b><span>«На экран „Домой“», потом «Добавить»</span></li><li><b>3</b><span>Открой «День» с нового значка</span></li></ol>` : '' },
  { t: () => 'Рост и вес', h: () => `<div class="g2">${num('height', 'Рост, см', '180', 'сантиметры')}${num('weight', edit ? 'Старт, кг' : 'Вес, кг', '110', 'килограммы')}</div><div class="g2">${num('age', 'Возраст', '30', 'лет')}${num('goal', 'Хочу, кг', '80', 'килограммы')}</div>`,
    ok: () => {
      for (const [k, a, b, n] of [['height', 120, 230, 'рост в сантиметрах'], ['weight', 40, 300, 'вес в килограммах'], ['age', 10, 100, 'возраст']]) if (!(D[k] >= a && D[k] <= b)) return [`Проверь ${n}`, k];
      if (D.age < 18) return ['План рассчитан на взрослых. До 18 лет снижать вес нужно вместе с врачом.', 'age'];
      if (D.goal) { if (D.goal >= D.weight) return ['Цель должна быть меньше, чем вес сейчас', 'goal']; if (D.goal / (D.height / 100) ** 2 < 18.5) return ['Эта цель ниже здорового веса для твоего роста (ИМТ 18,5, ВОЗ)', 'goal']; }
    } },
  { t: () => 'Энергетики и газировка', h: () => { const b = P.baseMl(D), mg = Math.round(D.energy * D.volE * P.CAFF / 10) * 10; return `${drink('energy', 'volE', 'Энергетики')}${drink('soda', 'volS', 'Газировка')}${b ? `<p class="tot num">В день <b>${ru(b / 1000, 2)} л</b></p>` : ''}${mg > 400 ? `<div class="card warn"><p>Около ${mg} мг кофеина в день, предел 400 (FDA). Резко не бросай, снизим за 7 недель.</p></div>` : ''}`; } },
  { t: () => 'Работа и сон', h: () => `<div class="f"><span>Рабочие дни</span><div class="days">${map(['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'], (n, i) => `<button id="d-${i}" data-a="wd" data-v="${i}" aria-pressed="${D.days.includes(i)}">${n}</button>`)}</div></div><div class="g2">${time('from', 'Работа с')}${time('to', 'Работа до')}</div><div class="f"><span>Сплю</span>${pick('flex', [[false, 'В одно время'], [true, 'По-разному']])}</div><div class="g2">${time('wake', D.flex ? 'Чаще встаю' : 'Встаю в')}${time('bed', D.flex ? 'Чаще ложусь' : 'Ложусь в')}</div>${D.flex ? '<p>Отметишь утром стакан воды, и день сдвинется под твой подъём.</p>' : ''}`,
    ok: () => { for (const k of ['from', 'to', 'wake', 'bed']) if (!/^\d\d:\d\d$/.test(D[k])) return ['Укажи время', k]; const s = (P.mins(D.bed) - P.mins(D.wake) + 1440) % 1440; if (s < 600) return ['Между подъёмом и сном должно быть хотя бы 10 часов. Проверь время.', 'bed']; } },
  { t: () => 'Здоровье', h: () => `<div class="f"><span>Есть болезни?</span>${chips('ill', P.ILL, 'Нет')}</div><div class="f"><span>Пьёшь лекарства постоянно?</span>${pick('meds', [[true, 'Да'], [false, 'Нет']])}${D.meds ? `<textarea id="i-medsText" data-in="medsText" aria-label="Какие лекарства" placeholder="Какие">${esc(D.medsText)}</textarea>` : ''}</div><div class="f"><span>Что болит?</span>${chips('pain', P.PAIN, 'Ничего')}</div>${P.needDoctor(D) ? `<div class="card warn"><h3>Сначала к врачу</h3><p>Покажи ему план до старта. Дозы лекарств при похудении иногда меняют.</p></div>` : ''}${P.needWaterDoctor(D) ? `<div class="f"><span>Норма воды от врача</span>${pick('waterAsk', [[true, 'Врач назвал'], [false, 'Ещё не спросил']])}${D.waterAsk ? `<input id="i-water" data-in="water" inputmode="numeric" aria-label="Норма воды, мл" value="${esc(D.water ?? '')}" placeholder="мл в день">` : ''}</div>` : ''}`,
    ok: () => { if (P.needWaterDoctor(D) && D.waterAsk && !(D.water >= 300 && D.water <= 5000)) return ['Впиши норму воды в миллилитрах, например 1500', 'water']; } },
  { t: () => 'Еда и готовка', h: () => `<div class="f"><span>Не ем или аллергия</span>${chips('avoid', AVOID, 'Ем всё')}</div><div class="f"><label for="i-avoidText">Что ещё убрать</label><textarea id="i-avoidText" data-in="avoidText" placeholder="Свёкла, тыква">${esc(D.avoidText)}</textarea><small>При аллергии всё равно читай состав.</small></div><div class="f"><span>Готовлю в будни</span>${pick('cook', [[30, 'До 30 минут'], [45, 'До 45 минут'], [60, 'До часа'], [90, 'Сколько нужно']])}</div><div class="f"><span>Духовка есть?</span>${pick('oven', [[true, 'Да'], [false, 'Нет']])}</div>` },
  { t: () => 'Твой план', h: () => {
    const b = P.baseMl(D), g = P.waterGoal(D), k = D.goal ? D.weight - D.goal : 0, a = Math.round(k / 4.35), z = Math.round(k / 2.17), li = (i, t, s = '') => `<li>${I[i]}<span><b>${t}</b>${s ? `<br><small>${s}</small>` : ''}</span></li>`;
    return `<div class="card"><ul class="sum num">${li('scale', `Первая цель ${ru(D.weight * .95)} кг`, k ? `${ru(D.goal)} кг через ${a}–${z} ${pl(z, 'месяц', 'месяца', 'месяцев')}: темп 0,5–1 кг в неделю (CDC)` : '')}${li('drop', g ? `Вода ${ru(g / 1000, 2)} л в день` : 'Вода: норму назовёт врач')}${b ? li('can', `Банки: с ${ru(b * 7 / 1000)} до 0 л в неделю`, 'За 7 недель') : ''}${li('food', 'Меню с граммами на каждый день')}${li('move', 'Прогулки и 2 силовые в неделю')}</ul></div><div class="f"><span>Когда начинаем?</span>${pick('start', starts())}</div>`; } }
];

function show(top) {
  const y = top ? 0 : el.querySelector('.in')?.scrollTop || 0, id = document.activeElement?.id, pg = PAGES[at], last = at === PAGES.length - 1;
  el.innerHTML = `<div class="in">${at ? `<div class="prog" style="margin:0" role="img" aria-label="Шаг ${at} из ${PAGES.length - 1}">${map(PAGES.slice(1), (_, i) => `<i class="${i < at ? 'd' : ''}"></i>`)}</div>` : scene()}<h1>${pg.t()}</h1>${pg.h()}${err ? `<p class="err" role="alert">${err}</p>` : ''}</div>${!at && notHome() ? '<div class="foot"><button class="link" data-a="go">Продолжить здесь</button></div>' : `<div class="foot">${at ? '' : '<button class="link" data-a="file">У меня есть копия</button>'}<div class="row">${at || edit ? `<button class="btn" id="fb" data-a="back">${at > (edit ? 1 : 0) ? 'Назад' : 'Отмена'}</button>` : ''}<button class="btn go" id="fn" data-a="next">${last ? (edit ? 'Сохранить' : 'Поехали') : at ? 'Дальше' : 'Начать'}</button></div></div>`}`;
  el.classList.toggle('wel', !at); if (!at) { el.classList.toggle('sf', notHome()); runner(); }
  el.querySelector('.in').scrollTop = y;
  if (err) el.querySelector('.err').scrollIntoView({ block: 'nearest' });
  if (!top && id) document.getElementById(id)?.focus({ preventScroll: true });
}
export function startForm(app, profile, onDone, isEdit) {
  host = app; D = structuredClone(profile); fin = onDone; edit = isEdit; at = isEdit ? 1 : 0; err = '';
  if (!D.start) { const t = P.logicalToday(); D.start = t.slice(5, 7) === '12' ? P.monday(P.add(+t.slice(0, 4) + 1 + '-01-01', 6)) : t; }
  el = document.createElement('div'); el.className = 'start'; host.append(el); host.querySelector('#page').inert = true; show(true);
}
const val = v => (v === 'true' ? true : v === 'false' ? false : /^\d+$/.test(v) ? +v : v);
export function formClick(b) {
  const { a, k, v, n } = b.dataset; err = '';
  if (a === 'multi') { D[k] = D[k].includes(v) ? D[k].filter(x => x !== v) : [...D[k], v]; return show(); }
  if (a === 'none') { D[k] = []; return show(); }
  if (a === 'pick') { D[k] = val(v); if (k === 'waterAsk') D.water = v === 'true' ? null : P.DEFAULT.water; return show(); }
  if (a === 'cnt') { D[k] = Math.max(0, Math.min(10, D[k] + +n)); return show(); }
  if (a === 'wd') { const i = +v; D.days = D.days.includes(i) ? D.days.filter(x => x !== i) : [...D.days, i].sort(); return show(); }
  if (a === 'file') return pickFile();
  if (a === 'back') { if (at > (edit ? 1 : 0)) { at--; return show(true); } el.remove(); host.querySelector('#page').inert = false; return; }
  if (a === 'next' || a === 'go') {
    const bad = PAGES[at].ok?.();
    if (bad) { err = bad[0]; show(); return document.getElementById('i-' + bad[1])?.focus(); }
    if (at === PAGES.length - 1) { if (!P.needWaterDoctor(D)) { D.waterAsk = false; D.water = D.water || P.DEFAULT.water; } el.remove(); return fin(D); }
    at++; show(true);
  }
}
export function formInput(t) {
  const k = t.dataset.in; if (!k) return;
  err = ''; el.querySelector('.err')?.remove();
  if (['height', 'weight', 'age', 'goal', 'water'].includes(k)) { const x = parseFloat(t.value.replace(',', '.')); D[k] = Number.isFinite(x) ? x : null; } else D[k] = t.value;
}
