// Рисунки блюд: собираются из продуктов рецепта, поэтому у каждого блюда свой и он работает без интернета.
import { R } from './data.js';

let seed = 1;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const at = (x, y, s, body, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">${body}</g>`;

const V = {
  tom: () => `<circle r="22" fill="#d9331f"/><circle r="17.5" fill="#ff6a4d"/>${many(3, i => `<ellipse rx="4.500" ry="7.500" cy="-9" fill="#ffb08f" transform="rotate(${i * 120 + 20})"/>`)}`,
  cuc: () => `<circle r="20" fill="#2f7a34"/><circle r="16.800" fill="#cfe99a"/>${many(6, i => `<ellipse rx="1.800" ry="4" cy="-8.500" fill="#8fbf5a" transform="rotate(${i * 60})"/>`)}`,
  zuc: () => `<circle r="21" fill="#7fae3c"/><circle r="18" fill="#f1efc0"/>${many(5, i => `<ellipse rx="2" ry="4" cy="-9" fill="#d3cd85" transform="rotate(${i * 72})"/>`)}`,
  bro: () => `<path d="M-6 4h12l4 22h-20z" fill="#a5cf72"/><circle cx="-14" r="13" fill="#2f8a3d"/><circle cx="14" r="13" fill="#2a7d37"/><circle cy="-11" r="16" fill="#3a9c48"/><circle cx="-6" cy="-17" r="5" fill="#66c06c"/>`,
  car: () => `<circle r="16" fill="#d9650f"/><circle r="13.500" fill="#ff9130"/><circle r="5" fill="#ffb765"/>`,
  pep: () => `<path d="M-20 8C-18-14 14-18 20 2" stroke="#c92a1c" stroke-width="11" fill="none" stroke-linecap="round"/><path d="M-18 6C-16-12 12-15 17 1" stroke="#ff5a43" stroke-width="4" fill="none" stroke-linecap="round"/>`,
  cab: () => many(4, i => `<path d="M${-20 + i * 11} 14q8-14 2-28" stroke="${i % 2 ? '#e6f2b8' : '#c4dd84'}" stroke-width="7" fill="none" stroke-linecap="round"/>`),
  bean: () => many(3, i => `<path d="M-22 ${-9 + i * 9}q22-9 44 0" stroke="${i % 2 ? '#57a845' : '#3b8a35'}" stroke-width="7" fill="none" stroke-linecap="round"/>`),
  peas: () => many(7, i => `<circle cx="${[-14, 0, 14, -7, 7, -14, 12][i]}" cy="${[-8, -11, -7, 2, 3, 11, 12][i]}" r="6.500" fill="${i % 2 ? '#7cc24f' : '#5aa638'}"/>`),
  mush: () => `<path d="M-6 2h12v16h-12z" fill="#eadfcd"/><path d="M-20 4C-20-20 20-20 20 4z" fill="#c9a987"/><path d="M-15 0C-12-14 6-16 12-8" stroke="#e6cdb0" stroke-width="4" fill="none" stroke-linecap="round"/>`,
  pump: () => `<rect x="-14" y="-14" width="28" height="28" rx="6" fill="#d97a12"/><rect x="-14" y="-14" width="24" height="23" rx="5" fill="#ffb03b"/>`,
  corn: () => many(6, i => `<rect x="${[-15, -4, 7, -10, 1, 11][i]}" y="${[-10, -13, -8, 2, 1, 5][i]}" width="9" height="9" rx="3" fill="#ffd23f" stroke="#d9a413" stroke-width="1"/>`),
  gr: () => `<path d="M0 16C0 2-2-4-2-14M-1 2l-10-8M-1-2l9-9M0 8l9-6" stroke="#3f9d3a" stroke-width="4" fill="none" stroke-linecap="round"/>`,
  pot: () => `<ellipse cy="3" rx="17" ry="13" fill="#c98a1e"/><ellipse rx="17" ry="13" fill="#ffd061"/><ellipse cx="-5" cy="-4" rx="6" ry="3.500" fill="#ffe8a6"/>`,
  apple: () => `<path d="M-17 6A18 18 0 0 1 17 6Q0 16-17 6z" fill="#d8402c"/><path d="M-14 5A15 15 0 0 1 14 5Q0 12-14 5z" fill="#fff3cf"/><ellipse cy="1" rx="2" ry="3.500" fill="#7a4a22"/>`,
  ban: () => `<circle r="14" fill="#e9c94a"/><circle r="12" fill="#fff0b3"/><circle cx="-2" cy="-1" r="1.600" fill="#8d6a22"/><circle cx="3" cy="2" r="1.600" fill="#8d6a22"/>`,
  berry: () => `<circle cx="-7" cy="2" r="9" fill="#4a3aa8"/><circle cx="8" cy="-4" r="9" fill="#c8264c"/><circle cx="6" cy="10" r="8" fill="#5b49c4"/><circle cx="-10" cy="-1" r="2.500" fill="#8f83e6"/><circle cx="5" cy="-7" r="2.500" fill="#ff8ba4"/>`,
  nut: () => `<path d="M-13 0C-13-14 13-14 13 0S-13 14-13 0z" fill="#a56b35"/><path d="M-9-2q4-7 9 0t9 0M-8 5q8-6 16 0" stroke="#6f431c" stroke-width="2.500" fill="none"/>`,
  cheese: () => `<path d="M-16 10L16 10 10-10z" fill="#ffcf4a"/><circle cx="4" cy="3" r="3.500" fill="#e0a51f"/>`,
  balls: () => `<circle cy="2" r="15" fill="#6b3517"/><circle r="14.500" fill="#a45a2c"/><circle cx="-5" cy="-5" r="4" fill="#c98250"/>`,
  egg: () => `<path d="M-24 2C-26-18-6-24 6-20S28-4 22 10 0 24-10 19-23 12-24 2z" fill="#fff"/><circle r="10" fill="#ffb21e"/><circle cx="-3" cy="-3" r="3" fill="#ffe08a"/>`,
  strips: () => `<rect x="-20" y="-6" width="40" height="13" rx="6.500" fill="#b87334"/><rect x="-20" y="-7" width="39" height="11" rx="5.500" fill="#f0bd80"/>`
};
const grain = (cols, rx, ry) => many(120, () => `<ellipse cx="${(160 + rnd() * 90).toFixed(1)}" cy="${(114 + rnd() * 90).toFixed(1)}" rx="${rx}" ry="${ry}" fill="${cols[Math.floor(rnd() * cols.length)]}"/>`);
const G = {
  buck: () => `<path d="M150 104h110v110H150z" fill="#5a3218"/>` + grain(['#8a5630', '#a86d40', '#754423', '#c08a58'], 4.2, 3),
  rice: () => `<path d="M150 104h110v110H150z" fill="#dcd6c4"/>` + grain(['#fff', '#f6f1e2', '#ebe4cf'], 5, 2.2),
  bul: () => `<path d="M150 104h110v110H150z" fill="#b07a2c"/>` + grain(['#e3b25c', '#f0c878', '#cf9940'], 3.4, 2.8),
  mil: () => `<path d="M150 104h110v110H150z" fill="#c99216"/>` + grain(['#ffd658', '#ffe48a', '#eab92f'], 3, 3),
  chick: () => `<path d="M150 104h110v110H150z" fill="#b8843a"/>` + many(16, i => `<circle cx="${172 + (i % 4) * 20 + (i >> 2) % 2 * 8}" cy="${126 + (i >> 2) * 18}" r="9" fill="${i % 2 ? '#edc98c' : '#dcb06a'}"/>`),
  pot: () => `<path d="M150 104h110v110H150z" fill="#e9e4d2"/>` + [[182, 136], [214, 132], [192, 160], [222, 156], [176, 178]].map(q => at(q[0], q[1], 1, V.pot())).join(''),
  mash: () => `<path d="M150 104h110v110H150z" fill="#f2d98a"/><path d="M160 134q20-14 40 0t44 0M160 156q20-14 40 0t44 0M160 178q20-14 40 0t44 0" stroke="#fff0b8" stroke-width="7" fill="none" stroke-linecap="round"/>`,
  pasta: () => `<path d="M150 104h110v110H150z" fill="#d9a63f"/>` + many(16, i => at(168 + (i % 4) * 22, 126 + (i >> 2) * 20, 1, '<path d="M-10-4q5 6 10 0t10 0" stroke="#ffe19a" stroke-width="7" fill="none" stroke-linecap="round"/>', (i * 47) % 90 - 45))
};
const P = {
  strips: () => `<path d="M150 20h110v100H150z" fill="#efe6d4"/>` + many(5, i => at(186 + (i % 2) * 24, 50 + i * 12, 1, V.strips(), -18 + i * 7)),
  cubes: () => `<path d="M150 20h110v100H150z" fill="#6e3818"/>` + many(9, i => at(178 + (i % 3) * 24, 48 + Math.floor(i / 3) * 24, 1, '<rect x="-11" y="-10" width="22" height="22" rx="5" fill="#5a2a10"/><rect x="-11" y="-11" width="20" height="19" rx="5" fill="#a55e31"/><rect x="-8" y="-8" width="8" height="5" rx="2.500" fill="#cd8a58"/>', (i * 31) % 40 - 20)),
  balls: () => `<path d="M150 20h110v100H150z" fill="#c23a1e"/>` + [[182, 56], [212, 62], [186, 88], [218, 92]].map(q => at(q[0], q[1], 1, V.balls())).join(''),
  cutlet: () => `<path d="M150 20h110v100H150z" fill="#efe6d4"/>` + [[196, 60, -14], [204, 92, -8]].map(q => at(q[0], q[1], 1, '<ellipse cy="4" rx="32" ry="17" fill="#7a4015"/><ellipse rx="32" ry="16" fill="#c97a35"/><path d="M-18-4l10 8M-4-8l12 10M12-7l8 7" stroke="#8d4d1c" stroke-width="4" stroke-linecap="round"/>', q[2])).join(''),
  liver: () => `<path d="M150 20h110v100H150z" fill="#e8cfa6"/>` + [[184, 58, 10], [214, 74, -20], [186, 94, 4]].map(q => at(q[0], q[1], 1, '<path d="M-22 2C-20-16 8-18 20-6S8 18-6 14-23 12-22 2z" fill="#6b2f1c"/><path d="M-12-4q10-8 22-1" stroke="#a25a3c" stroke-width="4" fill="none" stroke-linecap="round"/>', q[2])).join(''),
  tuna: () => `<path d="M150 20h110v100H150z" fill="#f0dcc6"/>` + many(8, i => at(180 + (i % 3) * 22, 52 + Math.floor(i / 3) * 24, 1, '<path d="M-13 5L-6-10 12-6 9 9z" fill="#c98d74"/><path d="M-6 3l12-2" stroke="#f3cdbb" stroke-width="3"/>', (i * 53) % 70 - 35)),
  chili: () => `<path d="M150 20h110v100H150z" fill="#9c2e17"/>` + many(26, () => `<circle cx="${(162 + rnd() * 84).toFixed(0)}" cy="${(34 + rnd() * 80).toFixed(0)}" r="6" fill="${['#7a3418', '#8d4422', '#c2502b'][Math.floor(rnd() * 3)]}"/>`),
  eggs: () => `<path d="M150 20h110v100H150z" fill="#f4e3c0"/>` + at(192, 66, 1.15, V.egg()) + at(212, 98, 0.9, V.egg()),
  fish: () => fish('#d98f52', '#ffdcb4', '#e2a76c'), salmon: () => fish('#c9502f', '#ff9470', '#ffc2ab')
};
const fish = (a, b, c) => `<path d="M150 20h110v100H150z" fill="#e6ecf7"/>` + at(204, 78, 1.1, `<path d="M-36 6C-26-22 22-26 42-2 26 24-20 28-36 6z" fill="${a}"/><path d="M-34 0C-24-24 22-28 40-6 24 14-20 18-34 0z" fill="${b}"/><path d="M-14-12c4 6 4 14 0 20M4-15c5 7 5 15 0 22M20-13c4 5 4 12 1 17" stroke="${c}" stroke-width="3" fill="none" stroke-linecap="round"/>`, -18);
const spots = [[104, 62], [138, 58], [88, 96], [122, 92], [146, 118], [92, 132], [124, 144], [106, 172], [142, 172], [140, 90]];
const DISH = '<circle cx="170" cy="126" r="104" fill="#000" opacity=".22"/><circle cx="160" cy="116" r="108" fill="#d3d9ea"/><circle cx="160" cy="114" r="106" fill="#f7f8fd"/>';
const KIND = {
  own: () => DISH + '<circle cx="160" cy="114" r="78" fill="#e3e8f5"/><path d="M138 72v26a12 12 0 0 1-24 0V72M126 72v88M200 72c-14 8-18 24-18 40 0 10 8 14 18 14zM200 72v88" stroke="#8d9ac6" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
  plate(a) {
    const [v, p, g] = a.split('|'), vs = v.split(',');
    const base = { tom: '#7d1f14', cuc: '#1f5a2a', car: '#a1500f', cab: '#7f9c3f', pep: '#7d1f14', pump: '#a35c10' }[vs[0]] || '#1f5a2a';
    return DISH + `<circle cx="160" cy="114" r="84" fill="#e3e8f5"/><clipPath id="v"><path d="M157 32a82 82 0 0 0 0 164z"/></clipPath><clipPath id="p"><path d="M163 32a82 82 0 0 1 79 79h-79z"/></clipPath><clipPath id="g"><path d="M163 196a82 82 0 0 0 79-79h-79z"/></clipPath>
<g clip-path="url(#v)"><path d="M60 20h110v190H60z" fill="${base}"/>${spots.map((q, i) => at(q[0], q[1], 0.98, V[vs[i % vs.length]](), (i * 37) % 50 - 25)).join('')}</g><g clip-path="url(#p)">${P[p]()}</g><g clip-path="url(#g)">${G[g]()}</g>`;
  },
  bowl(a) {
    const [c, b] = a.split(':'), bs = b.split(',');
    return `<ellipse cx="168" cy="132" rx="112" ry="100" fill="#000" opacity=".22"/><circle cx="160" cy="116" r="110" fill="#22336b"/><circle cx="160" cy="113" r="108" fill="#3c54a4"/><circle cx="160" cy="116" r="90" fill="#1a2750"/><circle cx="160" cy="118" r="88" fill="${c}"/><path d="M92 82a80 80 0 0 1 60-44" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none" opacity=".35"/>` +
      [[120, 90], [164, 74], [204, 98], [142, 122], [186, 132], [112, 142], [154, 164], [202, 168], [160, 100]].map((q, i) => at(q[0], q[1], 1.05, V[bs[i % bs.length]](), (i * 53) % 80 - 40)).join('');
  },
  pan(a) {
    const [k, b] = a.split(':'), bs = b.split(',');
    return `<ellipse cx="156" cy="134" rx="108" ry="98" fill="#000" opacity=".22"/><rect x="232" y="100" width="92" height="28" rx="14" fill="#1b2445"/><circle cx="146" cy="116" r="104" fill="#1b2445"/><circle cx="146" cy="116" r="92" fill="#0e1530"/><circle cx="146" cy="116" r="84" fill="${k === 'egg' ? '#ffd25a' : '#c63a1c'}"/>${k === 'egg' ? '<path d="M84 90a70 70 0 0 1 60-44" stroke="#fff0b5" stroke-width="8" stroke-linecap="round" fill="none"/>' : ''}` +
      [[112, 86], [166, 76], [190, 116], [128, 130], [164, 156], [102, 154], [150, 108]].map((q, i) => at(q[0], q[1], bs[i % bs.length] === 'egg' ? 1.25 : 1, V[bs[i % bs.length]](), (i * 53) % 70 - 35)).join('');
  },
  toast(a) {
    return DISH + [[118, 112, -8], [206, 116, 8]].map((q, i) => at(q[0], q[1], 1, `<path d="M-40-34q40-26 80 0 6 6 0 14v54q0 10-10 10h-60q-10 0-10-10v-54q-6-8 0-14z" fill="#8d5524"/><path d="M-34-28q34-22 68 0 4 4-2 12v46q0 8-8 8h-48q-8 0-8-8v-46q-6-8-2-12z" fill="#e7bb7c"/>` + (i ? many(3, j => at(-14 + j * 14, -10 + j * 16, 0.95, V.cuc())) : at(0, 4, 1.3, V.egg())), q[2])).join('');
  },
  cakes(a) {
    return DISH + [[124, 96], [186, 86], [156, 142]].map(q => at(q[0], q[1], 1, '<ellipse cy="8" rx="38" ry="28" fill="#a4611f"/><ellipse rx="38" ry="28" fill="#e9b25f"/><ellipse cx="-4" cy="-3" rx="26" ry="17" fill="#c98534"/>')).join('') + [[214, 140], [98, 148], [156, 60], [120, 176], [204, 172]].map((q, i) => at(q[0], q[1], 0.95, V[a](), i * 40)).join('');
  },
  wrap(a) {
    const bs = a.split(',');
    return DISH + at(160, 116, 1, `<g><path d="M-84 6q0-32 32-32H60q26 0 26 32T60 38H-52q-32 0-32-32z" fill="#b98647"/><path d="M-84 0q0-32 32-32H60q26 0 26 32T60 32H-52q-32 0-32-32z" fill="#f3d7a4"/><path d="M-50-22l12 14M-20-26l14 18M14-24l12 16M-34 12l12 14M0 8l14 18M32 8l10 14" stroke="#cf9a55" stroke-width="6" stroke-linecap="round"/><ellipse cx="72" rx="17" ry="31" fill="#d9ab68"/><clipPath id="w"><ellipse cx="72" rx="13" ry="26"/></clipPath><g clip-path="url(#w)"><path d="M50-40h50v80H50z" fill="#fff6e0"/>${many(6, i => at(66 + (i % 2) * 14, -20 + i * 9, 0.6, V[bs[i % bs.length]](), i * 30))}</g></g>`, -16);
  }
};
const cache = new Map();
export function art(id) {
  if (R[id].ph) return R[id].ph;
  if (!cache.has(id)) {
    const s = R[id].art, k = s.slice(0, s.indexOf(':'));
    seed = [...id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 99991 + 1;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="36 0 252 236">${KIND[k](s.slice(k.length + 1))}</svg>`;
    cache.set(id, 'data:image/svg+xml,' + encodeURIComponent(svg));
  }
  return cache.get(id);
}
