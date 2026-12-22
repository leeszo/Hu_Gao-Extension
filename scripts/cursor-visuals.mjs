// Cursores do pack VThemes (24 links: 7 principais + 17 da loja).
// Cada item recebe um SVG próprio (data URI no app/extensão) e um hotspot,
// para o pack nunca cair em um único cursor genérico repetido.

const P = 'M4 2 L4 25 L10.4 19.6 L15.2 29.2 L19.2 27.3 L14.4 18 L22.6 18 Z';

function arrow({ d = P, fill = '#ffffff', stroke = '#111827', sw = 2, under = '', over = '', defs = '' } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">${defs}${under}<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>${over}</svg>`;
}

function raw(svg) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">${svg}</svg>`;
}

export const CURSOR_VISUALS = {
  'emotional-nikke-doro': {
    hx: 4, hy: 2,
    svg: arrow({
      fill: '#ffe4f1', stroke: '#a8326f', sw: 1.8,
      over: `<path d="M19.8 18.5 l2 -4.5 2.4 3.6 z M24.6 18.5 l2.2 -4.5 1.4 4.4 z" fill="#ffc2df" stroke="#a8326f" stroke-width="1" stroke-linejoin="round"/><circle cx="23.5" cy="23.5" r="5.2" fill="#ff9dc9" stroke="#a8326f" stroke-width="1"/><circle cx="21.7" cy="22.5" r=".9" fill="#3b0a24"/><circle cx="25.3" cy="22.5" r=".9" fill="#3b0a24"/><path d="M22 25 q1.5 1.5 3 0" fill="none" stroke="#7a1f4f" stroke-width="1" stroke-linecap="round"/>`,
    }),
  },
  'windows-11-cursors-concept-v2': {
    hx: 4, hy: 2,
    svg: arrow({
      fill: '#f8fafc', stroke: '#0f172a', sw: 1.8,
      under: `<path d="${P}" fill="#38bdf8" opacity=".55" transform="translate(1.8 1.8)"/>`,
      over: `<circle cx="24" cy="24" r="3.6" fill="#2563eb" stroke="#dbeafe" stroke-width="1.2"/><path d="M22.2 24 l1.3 1.3 2.4 -2.6" fill="none" stroke="#ffffff" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>`,
    }),
  },
  'the-elder-scrolls-5-skyrim': {
    hx: 4, hy: 2,
    svg: arrow({
      fill: 'url(#sky)', stroke: '#1e293b', sw: 1.8,
      defs: `<defs><linearGradient id="sky" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e2e8f0"/><stop offset="1" stop-color="#64748b"/></linearGradient></defs>`,
      over: `<path d="M23 17.5 l4 4 -4 4 -4 -4 z" fill="#cbd5e1" stroke="#1e293b" stroke-width="1.2" stroke-linejoin="round"/><path d="M23 19.6 l1.9 1.9 -1.9 1.9 -1.9 -1.9 z" fill="#94a3b8"/><circle cx="23" cy="21.5" r="1" fill="#fbbf24"/>`,
    }),
  },
  'anya-forger': {
    hx: 4, hy: 2,
    svg: arrow({
      fill: '#ffe4ef', stroke: '#b23a6b', sw: 1.8,
      over: `<path d="M21.5 18 l3.5 -5.5 1.4 6.6 z" fill="#fbbf24" stroke="#92400e" stroke-width="1" stroke-linejoin="round"/><circle cx="24" cy="24" r="3.6" fill="#bbf7d0" stroke="#166534" stroke-width="1.2"/><circle cx="24" cy="24" r="1.5" fill="#14532d"/>`,
    }),
  },
  'makima-chainsaw-man-upd': {
    hx: 4, hy: 2,
    svg: arrow({
      fill: '#fef3c7', stroke: '#7f1d1d', sw: 1.8,
      over: `<g stroke="#7f1d1d" stroke-width=".9"><circle cx="23" cy="20.5" r="2.8" fill="#ef4444"/><circle cx="25.8" cy="24.2" r="2.6" fill="#dc2626"/><circle cx="22.2" cy="27.4" r="2.4" fill="#b91c1c"/></g><circle cx="23.4" cy="20.3" r="1" fill="#fde047"/>`,
    }),
  },
  'minimalistic': {
    hx: 4, hy: 2,
    svg: arrow({
      d: 'M4 2 L4 26 L9.2 21 L13.6 30 L16.8 28.5 L12.4 19.6 L20.4 19.6 Z',
      fill: '#0b0b0c', stroke: '#f8fafc', sw: 1.5,
    }),
  },
  'cute-duckie': {
    hx: 4, hy: 2,
    svg: arrow({
      fill: '#fde047', stroke: '#a16207', sw: 1.8,
      over: `<circle cx="23" cy="23" r="5" fill="#facc15" stroke="#a16207" stroke-width="1.2"/><circle cx="21.6" cy="21.8" r=".9" fill="#3f2a06"/><path d="M26 22.2 l4 1.6 -4 1.8 z" fill="#fb923c" stroke="#9a3412" stroke-width=".9" stroke-linejoin="round"/>`,
    }),
  },
  'mavuika': {
    hx: 4, hy: 2,
    svg: arrow({
      fill: 'url(#mav)', stroke: '#7f1d1d', sw: 1.8,
      defs: `<defs><linearGradient id="mav" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fde047"/><stop offset=".55" stop-color="#fb923c"/><stop offset="1" stop-color="#ef4444"/></linearGradient></defs>`,
      over: `<path d="M23 28 c-3.4 -2.2 -2.4 -6.4 0 -8.8 c0 2.2 1.8 2.6 1.8 4.4 c1.8 -1 1.8 -3.6 .8 -5.6 c3.6 2.8 3.6 8 -2.6 10 z" fill="#fb923c" stroke="#dc2626" stroke-width="1" stroke-linejoin="round"/><path d="M23 26.6 c-1.4 -1 -1 -3 .2 -4.4 c.6 1.4 1.4 1.6 1.2 3 c-.2 1 -.8 1.2 -1.4 1.4 z" fill="#fde047"/>`,
    }),
  },
  'modest-light': {
    hx: 4, hy: 2,
    svg: arrow({
      fill: '#ffffff', stroke: '#94a3b8', sw: 1.5,
      over: `<path d="M6.2 6.2 L6.2 20.5" stroke="#e2e8f0" stroke-width="1" stroke-linecap="round"/>`,
    }),
  },
  'f2u-pink-paw': {
    hx: 16, hy: 21,
    svg: raw(`<g fill="#f472b6" stroke="#831843" stroke-width="1.4" stroke-linejoin="round"><ellipse cx="16" cy="21.5" rx="6.6" ry="5.6"/><ellipse cx="7.4" cy="14.4" rx="2.9" ry="3.8" transform="rotate(-22 7.4 14.4)"/><ellipse cx="12.4" cy="9.4" rx="2.9" ry="3.9" transform="rotate(-8 12.4 9.4)"/><ellipse cx="19.6" cy="9.4" rx="2.9" ry="3.9" transform="rotate(8 19.6 9.4)"/><ellipse cx="24.6" cy="14.4" rx="2.9" ry="3.8" transform="rotate(22 24.6 14.4)"/></g><path d="M16 18.4 c1.6 0 2.9 1.1 2.9 2.5 c0 1.8 -1.7 3.4 -2.9 4.1 c-1.2 -.7 -2.9 -2.3 -2.9 -4.1 c0 -1.4 1.3 -2.5 2.9 -2.5 z" fill="#fbcfe8" stroke="#831843" stroke-width=".9"/>`),
  },
  'columbina-genshin': {
    hx: 4, hy: 2,
    svg: arrow({
      fill: '#f5f3ff', stroke: '#6d28d9', sw: 1.7,
      over: `<circle cx="23.5" cy="20.5" r="5" fill="none" stroke="#c4b5fd" stroke-width="1.6"/><circle cx="23.5" cy="20.5" r="1.7" fill="#7c3aed"/><path d="M21.5 25.5 l7 3.5 -1.2 -4.2 4 1 -6.2 -4.4 z" fill="#ddd6fe" stroke="#7c3aed" stroke-width=".9" stroke-linejoin="round"/>`,
    }),
  },
  'elysia-honkai': {
    hx: 4, hy: 2,
    svg: arrow({
      fill: 'url(#ely)', stroke: '#9d174d', sw: 1.7,
      defs: `<defs><linearGradient id="ely" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fce7f3"/><stop offset="1" stop-color="#f472b6"/></linearGradient></defs>`,
      over: `<path d="M24 18.5 l3.4 4.2 -3.4 6.6 -3.4 -6.6 z" fill="#f9a8d4" stroke="#9d174d" stroke-width=".9" stroke-linejoin="round"/><path d="M24 20.5 l1.6 2.2 -1.6 3.6 -1.6 -3.6 z" fill="#fdf2f8" opacity=".85"/>`,
    }),
  },
  'glib-v3-rounded': {
    hx: 4, hy: 2,
    svg: arrow({
      fill: '#ffffff', stroke: '#111827', sw: 2.4,
      over: `<circle cx="20.8" cy="23" r="1" fill="#111827"/><circle cx="26.2" cy="23" r="1" fill="#111827"/><path d="M20.6 26 q3.2 2.4 6.4 0" fill="none" stroke="#111827" stroke-width="1.2" stroke-linecap="round"/>`,
    }),
  },
  'red-loto': {
    hx: 4, hy: 2,
    svg: arrow({
      fill: '#fee2e2', stroke: '#991b1b', sw: 1.7,
      over: `<g stroke="#7f1d1d" stroke-width=".8" stroke-linejoin="round"><path d="M23.5 17.5 c2.2 3 2.2 6.4 0 9.6 c-2.2 -3.2 -2.2 -6.6 0 -9.6 z" fill="#ef4444"/><path d="M23.5 27.1 c-4.4 -1 -6.6 -3.4 -6.6 -6.8 c3.2 1.2 5.6 2.8 6.6 4.8 z" fill="#f87171"/><path d="M23.5 27.1 c4.4 -1 6.6 -3.4 6.6 -6.8 c-3.2 1.2 -5.6 2.8 -6.6 4.8 z" fill="#f87171"/></g><circle cx="23.5" cy="24.4" r="1.5" fill="#fde047"/>`,
    }),
  },
  'outlier-lightsout': {
    hx: 4, hy: 2,
    svg: arrow({
      d: 'M4 2 L4 24 L11 20 L15 29 L19 27 L15 18 L24 16 Z',
      fill: '#050506', stroke: '#d4ff3f', sw: 1.8,
      over: `<rect x="20.5" y="20.5" width="5.5" height="5.5" fill="#d4ff3f" transform="rotate(45 23.25 23.25)"/><path d="M6.5 6.5 L6.5 16" stroke="#d4ff3f" stroke-width="1" opacity=".7"/>`,
    }),
  },
  'sigma-rgb': {
    hx: 4, hy: 2,
    svg: arrow({
      fill: '#fef08a', stroke: '#111827', sw: 1.4,
      under: `<path d="${P}" fill="#39f0ff" opacity=".8" transform="translate(-2.2 0)"/><path d="${P}" fill="#ff2d95" opacity=".8" transform="translate(2.2 0)"/>`,
    }),
  },
  'modest-dark': {
    hx: 4, hy: 2,
    svg: arrow({
      fill: '#111827', stroke: '#f8fafc', sw: 1.7,
      over: `<path d="M6 6 L6 18" stroke="#64748b" stroke-width="1" stroke-linecap="round"/>`,
    }),
  },
  'pando': {
    hx: 4, hy: 2,
    svg: arrow({
      fill: '#f8fafc', stroke: '#111827', sw: 1.8,
      over: `<g stroke="#111827" stroke-width="1"><circle cx="20.2" cy="19.8" r="2.2" fill="#111827"/><circle cx="27.6" cy="19.8" r="2.2" fill="#111827"/><circle cx="24" cy="24" r="5" fill="#ffffff"/><ellipse cx="22" cy="23.3" rx="1.5" ry="2" fill="#111827" transform="rotate(-18 22 23.3)"/><ellipse cx="26" cy="23.3" rx="1.5" ry="2" fill="#111827" transform="rotate(18 26 23.3)"/></g><ellipse cx="24" cy="26.3" rx="1.2" ry=".9" fill="#111827"/>`,
    }),
  },
  'hornet-hollow-knight': {
    hx: 4, hy: 2,
    svg: arrow({
      fill: '#f8fafc', stroke: '#111827', sw: 1.8,
      over: `<path d="M20.5 21.5 l-2.4 -5.6 3.6 3.2 z M27.5 21.5 l2.4 -5.6 -3.6 3.2 z" fill="#ffffff" stroke="#111827" stroke-width=".9" stroke-linejoin="round"/><path d="M20.5 23.5 l7 2.4 -2.8 4.8 z" fill="#dc2626" stroke="#7f1d1d" stroke-width=".9" stroke-linejoin="round"/><circle cx="22.2" cy="23" r=".8" fill="#111827"/><circle cx="25.8" cy="23" r=".8" fill="#111827"/>`,
    }),
  },
  'glass-plane': {
    hx: 4, hy: 2,
    svg: raw(`<path d="${P}" fill="#ffffff" fill-opacity=".22" stroke="#e2e8f0" stroke-width="1.5" stroke-linejoin="round"/><path d="M6 5 L6 17 L9.4 14 Z" fill="#ffffff" fill-opacity=".55"/><path d="M20 21 l5 5" stroke="#39f0ff" stroke-width="1.2" opacity=".8" stroke-linecap="round"/>`),
  },
  'kawaii-cute-hello-kitty': {
    hx: 4, hy: 2,
    svg: arrow({
      fill: '#ffffff', stroke: '#4a044e', sw: 1.8,
      over: `<g stroke="#9d174d" stroke-width=".8"><circle cx="20.6" cy="23" r="2.9" fill="#f472b6"/><circle cx="27" cy="23" r="2.9" fill="#f472b6"/></g><circle cx="23.8" cy="23" r="1.7" fill="#fbcfe8" stroke="#9d174d" stroke-width=".8"/><path d="M19 26.5 h-3 M19.5 28 h-3 M28.5 26.5 h3 M28 28 h3" stroke="#4a044e" stroke-width=".9" stroke-linecap="round"/>`,
    }),
  },
  'monolith': {
    hx: 5, hy: 2,
    svg: arrow({
      d: 'M5 2 L5 24 L11 19 L16 28 L20 26 L15 17 L23 15 Z',
      fill: '#0a0a0b', stroke: '#d4ff3f', sw: 1.6,
      over: `<rect x="19.5" y="19.5" width="8" height="8" fill="#050506" stroke="#d4ff3f" stroke-width="1"/><rect x="22.6" y="22.6" width="1.8" height="1.8" fill="#d4ff3f"/>`,
    }),
  },
  'synthwave': {
    hx: 4, hy: 2,
    svg: arrow({
      fill: 'url(#syn)', stroke: '#fdf4ff', sw: 1.4,
      defs: `<defs><linearGradient id="syn" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff2fd0"/><stop offset="1" stop-color="#39f0ff"/></linearGradient><linearGradient id="sun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fde047"/><stop offset="1" stop-color="#ff2d95"/></linearGradient></defs>`,
      over: `<circle cx="24" cy="23.5" r="4.4" fill="url(#sun)" stroke="#fdf4ff" stroke-width=".9"/><path d="M20.4 23.6 h7.2 M20.8 25.6 h6.4" stroke="#1b0b2e" stroke-width="1.1"/>`,
    }),
  },
  'minimalistic-v3-operagx': {
    hx: 4, hy: 2,
    svg: arrow({
      fill: '#ef4444', stroke: '#0c0a09', sw: 2,
      over: `<path d="M20 20.5 l6.5 6.5 M26.5 20.5 l-6.5 6.5" stroke="#0c0a09" stroke-width="2" stroke-linecap="square"/>`,
    }),
  },
};

export function cursorVisualFor(slug) {
  const visual = CURSOR_VISUALS[slug];
  if (!visual) throw new Error(`sem visual de cursor para o slug: ${slug}`);
  return { svg: visual.svg, hx: visual.hx, hy: visual.hy };
}
