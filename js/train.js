// Упражнения: подписи, видео с техникой и подбор нагрузки по неделям. Без экрана, поэтому легко проверять.
import { week, dow } from './plan.js';
const yt = id => 'https://www.youtube.com/watch?v=' + id;
// n название, a что сделать (коротко), x главная ошибка, m мера: r повторы, t секунды, v видео, both по очереди на обе стороны
export const EX = {
  squat: { n: 'Присед до стула', a: ['Таз назад, как будто садишься', 'Коснись стула и встань', 'Пятки не отрывай'], x: 'Колени не своди внутрь', m: 'r', v: yt('U6LL55tIeOM') },
  push: { n: 'Отжимания от стены', a: ['Ладони чуть шире плеч', 'Тело прямое от пяток до макушки', 'Грудь к стене, выдох и назад'], x: 'Не прогибай поясницу', m: 'r', v: yt('UcLTLVo6m78') },
  row: { n: 'Тяга рюкзака к поясу', a: ['Рукой держись за спинку стула', 'Спина ровная, взгляд в пол', 'Тяни локоть назад, к поясу'], x: 'Не дёргай и не скручивай спину', m: 'r', both: 1, v: yt('kaIJZbsykRU') },
  bridge: { n: 'Ягодичный мост', a: ['Стопы под коленями', 'Подними таз до прямой линии', 'Сожми ягодицы на секунду'], x: 'Не толкайся поясницей', m: 'r', v: yt('xlbSXrMB2uo') },
  bird: { n: 'Птица-собака', a: ['Ладони под плечами, колени под тазом', 'Вытяни руку и другую ногу', 'Замри на 2 секунды'], x: 'Таз не заваливай вбок', m: 'r', both: 1, v: yt('9VzecpaSUGU') },
  plank: { n: 'Планка с колен', a: ['Локти под плечами', 'Прямая линия от колен до головы', 'Дыши ровно'], x: 'Не проваливай поясницу', m: 't', v: yt('Wy48me_YaK8') },
  calf: { n: 'Подъём на носки', a: ['Держись за спинку стула', 'Поднимись высоко, замри', 'Опускайся медленно'], x: 'Не заваливай стопы наружу', m: 'r', v: yt('tRdWzfKPCeg') },
  box: { n: 'Бой с тенью', a: ['Джеб, кросс, руки назад к лицу', 'Поворачивай таз и заднюю стопу', 'Без прыжков, в своём темпе'], x: 'Не выпрямляй локоть до щелчка', m: 't', v: yt('iYoCuVoMl9A') },
  march: { n: 'Марш на месте', a: ['Колено до удобной высоты', 'Руки работают, спина прямая'], x: '', m: 't' },
  twist: { n: 'Повороты корпуса', a: ['Руки перед грудью', 'Поворачивай грудь, таз на месте'], x: '', m: 't' },
  blades: { n: 'Сведение лопаток', a: ['Локти назад и вниз', 'Сожми лопатки на 2 секунды'], x: '', m: 't' },
  bend: { n: 'Наклоны в стороны', a: ['Тянись рукой вверх и вбок', 'Не наклоняйся вперёд'], x: '', m: 't' }
};
export const OFFICE_VIDEO = yt('ZLz_pXC1Fs8');
export const OFFICE = ['march', 'twist', 'blades', 'bend', 'calf', 'squat'].map(id => ({ id, sec: 30 }));
export const trainDays = p => (p.train && p.train.length ? p.train : [1, 5]);
export const isTrain = (p, d) => trainDays(p).includes(dow(d));

// Что заменить, если болит: колени, спина, плечи, стопы.
const sore = p => { const s = new Set(p.pain || []); if ((p.ill || []).includes('joint')) s.add('knee'); return s; };
export function moves(p, d) {
  const s = sore(p), odd = trainDays(p).indexOf(dow(d)) % 2 === 1;
  let L = odd ? ['bridge', 'push', 'calf', 'row', 'plank', 'box'] : ['squat', 'push', 'row', 'bird', 'bridge', 'box'];
  const sw = (a, b) => { L = L.flatMap(x => (x !== a ? [x] : b && !L.includes(b) ? [b] : [])); };
  if (s.has('knee')) sw('squat', 'calf');
  if (s.has('back')) { sw('row', 'blades'); sw('plank', 'bird'); }
  if (s.has('sh')) { sw('push', 'blades'); sw('box', 'march'); }
  if (s.has('foot')) sw('calf', 'blades');
  return L;
}
export function load(p, d) { // круги, повторы и секунды растут постепенно
  const w = Math.max(1, week(p, d));
  return { rounds: w < 3 ? 1 : w < 7 ? 2 : 3, reps: Math.min(15, 8 + Math.floor((w - 1) / 2)), sec: Math.min(45, 20 + (w - 1) * 3), rest: 45 };
}
export function session(p, d) {
  const L = load(p, d), out = [];
  for (let r = 1; r <= L.rounds; r++) for (const id of moves(p, d)) out.push({ id, round: r, rest: L.rest, ...(EX[id].m === 'r' ? { reps: L.reps } : { sec: id === 'box' ? L.sec + 10 : L.sec }) });
  return out;
}
export const minutes = L => Math.max(1, Math.round(L.reduce((a, x) => a + (x.sec || x.reps * 4 * (EX[x.id].both ? 2 : 1)) + (x.rest || 0), 0) / 60));
