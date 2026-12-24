// Иконки, небо и мелкие помощники для экрана.
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const map = (a, f) => a.map(f).join('');
const S = (d, w = 2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const I = {
  day: S('<circle cx="12" cy="12" r="4.200"/><path d="M12 3v1.600M12 19.400V21M3 12h1.600M19.400 12H21M5.600 5.600l1.200 1.200M17.200 17.200l1.200 1.200M18.400 5.600l-1.200 1.200M6.800 17.200l-1.200 1.200"/>'),
  food: S('<path d="M9 3v7a2.500 2.500 0 0 1-5 0V3M6.500 3v18M19 3c-2.500 1.500-3.500 4.500-3.500 7.500 0 2 1.500 3 3.500 3zM19 3v18"/>'),
  move: S('<circle cx="13.500" cy="4.200" r="1.900"/><path d="M12.500 9l-1.500 5 3.500 3 1 4.500M11 14l-1.500 4-3 3M12.500 9l-4 1.500-1 3.500M12.500 9l2.500 3 3.500 .500"/>'),
  chart: S('<path d="M3 17l5.500-6 4 3.500L21 6M21 6h-5M21 6v5"/>'),
  plus: S('<path d="M12 4v16M4 12h16"/>', 2.4), minus: S('<path d="M5 12h14"/>', 2.6), x: S('<path d="M5 5l14 14M19 5L5 19"/>', 2.6),
  drop: S('<path d="M12 3c4 4.800 6.200 8 6.200 11a6.200 6.200 0 0 1-12.400 0c0-3 2.200-6.200 6.200-11z"/>'),
  can: S('<path d="M8 3h8l1.500 3v12.500L16 21H8l-1.500-2.500V6zM6.500 6h11M12.800 9l-2.600 4h3.400L11 17"/>'),
  bolt: S('<path d="M13 2.500L5 13.500h6L10 21.500l9-12h-6.500z"/>'),
  cup: S('<path d="M4 9h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10.500h1.500a2.500 2.500 0 0 1 0 5H17M8 3v2.500M12.500 3v2.500"/>'),
  soda: S('<path d="M6 8h12l-1.500 13h-9zM5 8h14M12 8l2-6h3M8 13h8"/>'),
  check: S('<path d="M5 12.500l4.800 4.800L19.500 7"/>', 3.2), left: S('<path d="M15 4l-8 8 8 8"/>', 2.6), right: S('<path d="M9 4l8 8-8 8"/>', 2.6),
  swap: S('<path d="M4 8h15l-4-4M20 16H5l4 4"/>'), clock: S('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.500 2M9 2h6"/>'),
  gear: S('<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2.200"/><circle cx="8" cy="17" r="2.200"/>'),
  copy: S('<rect x="8" y="8" width="12" height="13" rx="3"/><path d="M16 8V6a3 3 0 0 0-3-3H7a3 3 0 0 0-3 3v7a3 3 0 0 0 3 3h1"/>'),
  save: S('<path d="M12 3v12M7.500 10.500L12 15l4.500-4.500M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>'), load: S('<path d="M12 15V3M7.500 7.500L12 3l4.500 4.500M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>'),
  form: S('<rect x="4" y="3" width="16" height="18" rx="4"/><path d="M8 8h8M8 12h8M8 16h5"/>'), book: S('<path d="M12 6c-2-2-5-2.500-8-2v14c3-.500 6 0 8 2 2-2 5-2.500 8-2V4c-3-.500-6 0-8 2zM12 6v14"/>'),
  doc: S('<path d="M12 21C6 16.500 3 13 3 9a4.800 4.800 0 0 1 9-2.300A4.800 4.800 0 0 1 21 9c0 4-3 7.500-9 12zM7 12h2.500l1.500-3 2 5 1.500-2H17"/>'), scale: S('<rect x="3" y="3" width="18" height="18" rx="5"/><path d="M7 10.500a7 7 0 0 1 10 0l-2.800 2.500H9.800zM12 9l1 2.500"/>'),
  play: S('<path d="M8 5.500v13l11-6.500z"/>'), bell: S('<path d="M6 10a6 6 0 0 1 12 0c0 6 2.500 7 2.500 7h-17S6 16 6 10zM10 20.500h4"/>'),
  moon: S('<path d="M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z"/>'), bag: S('<path d="M6 8h12l1.500 13h-15zM9 10V7a3 3 0 0 1 6 0v3"/>'),
  trash: S('<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6"/>')
};
// Солнце идёт по дуге: p от 0 (утро) до 1 (все дела сделаны)
export function sunAt(p) {
  p = 0.06 + 0.88 * Math.min(1, Math.max(0, p));
  const x = (1 - p) ** 2 * 34 + 2 * (1 - p) * p * 195 + p * p * 356, y = (1 - p) ** 2 * 262 + 2 * (1 - p) * p * 126 + p * p * 262;
  return `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
}
export const sky = p => `<svg viewBox="0 0 390 312" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="sg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--s0)"/><stop offset=".5" style="stop-color:var(--s1)"/><stop offset=".78" style="stop-color:var(--s2)"/><stop offset="1" style="stop-color:var(--s3)"/></linearGradient></defs><path d="M-200-300h800v612h-800z" fill="var(--s0)"/><path d="M-200 0h800v312h-800z" fill="url(#sg)"/><path d="M34 262Q195 126 356 262" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="2.500" stroke-dasharray="1 10" stroke-linecap="round"/><g class="sun" style="transform:${sunAt(p)}"><circle r="30" fill="#ffb35a" opacity=".35"/><circle r="20" fill="#ffd9a0"/></g><g transform="translate(0 44)"><path d="M-200 238h200l54-40 34 22 62-58 52 48 36-24 58 46 40-22 54 34h210v80h-800z" fill="var(--h1)"/><path d="M150 162l20 40-14-6-14 12-12-26zM54 198l12 22-14-4-12 8z" fill="#ff9a56" opacity=".55"/></g><path d="M-200 272h200l70-24 74 20 86-32 70 26 90-22h210v90h-800z" fill="var(--h2)"/><path d="M-200 288h200q100-32 200-10t190-8h210v50h-800z" fill="var(--h3)"/></svg>`;
