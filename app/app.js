// Script clássico: funciona em file:// e dentro do .exe, sem servidor.
const { parseBlocks, compileForUrl, matchesUrl } = window.UserCSS || {};

const $ = (s) => document.querySelector(s);
const frame = $('#pageFrame');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* =====================================================================
   Dados locais
   ===================================================================== */

const WALLPAPER_ASSETS = [
  ['Images/Bloody Blade.webp', 'Bloody Blade'],
  ['Images/Cosmic Vortex.webp', 'Cosmic Vortex'],
  ['Images/Serene Sip.webp', 'Serene Sip'],
  ['Images/Silent Sky.webp', 'Silent Sky'],
  ['Images/Sunriot Soul.webp', 'Sunriot Soul'],
  ['Images/Vast Horizon.webp', 'Vast Horizon'],
  ['Images/White Eclipse.webp', 'White Eclipse'],
  ['Videos/Black Singularity.webp', 'Black Singularity'],
  ['Videos/Emberfall.webp', 'Emberfall'],
  ['Videos/Fallen_Angel_Girl.webp', 'Fallen Angel Girl'],
  ['Videos/Final Percent.webp', 'Final Percent'],
  ['Videos/Finding Warmth in Silence.webp', 'Finding Warmth in Silence'],
  ['Videos/High Heaven.webp', 'High Heaven'],
  ['Videos/Jinx_and_Silco_Arcane.webp', 'Jinx & Silco (Arcane)'],
  ['Videos/Love You.webp', 'Love You'],
  ['Videos/Neon Solitude.webp', 'Neon Solitude'],
  ['Videos/Sailing Through Starlit Dreams.webp', 'Sailing Through Starlit Dreams'],
  ['Videos/Shadow Serpent.webp', 'Shadow Serpent'],
  ['Videos/Stormbound.webp', 'Stormbound'],
  ['Videos/Waiting in the Rain.webp', 'Waiting in the Rain'],
  ['Videos/last_seraph.webp', 'Last Seraph'],
];

const wallpaperUrl = (rel) => new URL('../Backgrounds/' + rel.split('/').map(encodeURIComponent).join('/'), location.href).href;

function svgCursor(svg, hx, hy) {
  const uri = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  return { uri, hx, hy };
}

const CURSORS = [
  { id: 'default', name: 'Padrão do sistema', css: '' },
  { id: 'neon', name: 'Neon Pointer', ...svgCursor(`<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24'><path d='M3 2l7 19 3-8 8-3z' fill='#0f0f1a' stroke='#c084fc' stroke-width='2' stroke-linejoin='round'/></svg>`, 3, 2) },
  { id: 'dot', name: 'Cyan Dot', ...svgCursor(`<svg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 20 20'><circle cx='10' cy='10' r='4' fill='#22d3ee' stroke='#083344' stroke-width='2'/><circle cx='10' cy='10' r='8' fill='none' stroke='#22d3ee' stroke-opacity='.55' stroke-width='1'/></svg>`, 10, 10) },
  { id: 'paw', name: 'Pink Paw', ...svgCursor(`<svg xmlns='http://www.w3.org/2000/svg' width='26' height='26' viewBox='0 0 26 26'><g fill='#f472b6' stroke='#831843' stroke-width='1.2'><circle cx='13' cy='16' r='5'/><circle cx='6' cy='10' r='2.4'/><circle cx='10' cy='6' r='2.4'/><circle cx='16' cy='6' r='2.4'/><circle cx='20' cy='10' r='2.4'/></g></svg>`, 13, 13) },
  { id: 'pixel', name: 'CRT Pixel', ...svgCursor(`<svg xmlns='http://www.w3.org/2000/svg' width='22' height='22' viewBox='0 0 22 22' shape-rendering='crispEdges'><path d='M2 2h2v14h6v-2H6V2z' fill='#a3e635'/><path d='M4 4h2v10h6v-2H8V4z' fill='#84cc16' opacity='.9'/><path d='M2 2h2v2H2z' fill='#f0fdf4'/></svg>`, 2, 2) },
  { id: 'crt', name: 'Glass Arrow', ...svgCursor(`<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24'><path d='M3 2l7 19 3-8 8-3z' fill='#f8fafc' stroke='#0f172a' stroke-width='2' stroke-linejoin='round'/></svg>`, 3, 2) },
];

const SITES = [
  { host: 'discord.com', label: 'Orbit', icon: 'O', c1: '#5865f2', c2: '#8b5cf6' },
  { host: 'youtube.com', label: 'StreamTube', icon: 'S', c1: '#ef4444', c2: '#f97316' },
  { host: 'github.com', label: 'GitForge', icon: 'G', c1: '#334155', c2: '#64748b' },
  { host: 'chatgpt.com', label: 'Chat', icon: 'C', c1: '#10a37f', c2: '#22d3ee' },
  { host: 'pinterest.com', label: 'Pinboard', icon: 'P', c1: '#e11d48', c2: '#f472b6' },
  { host: 'instagram.com', label: 'Insta', icon: 'I', c1: '#f59e0b', c2: '#ec4899' },
  { host: 'chat.deepseek.com', label: 'DeepSeek', icon: 'D', c1: '#2563eb', c2: '#60a5fa' },
  { host: 'web.whatsapp.com', label: 'Zap', icon: 'Z', c1: '#16a34a', c2: '#4ade80' },
  { host: 'tiktok.com', label: 'TikTak', icon: 'T', c1: '#0f172a', c2: '#22d3ee' },
  { host: 'telegram.org', label: 'Tele', icon: 'T', c1: '#0284c7', c2: '#38bdf8' },
  { host: 'saladofuturo.educacao.sp.gov.br', label: 'Portal do Aluno', icon: 'A', c1: '#7c3aed', c2: '#22d3ee' },
  { host: 'exemplo.com', label: 'Portal', icon: 'E', c1: '#8b5cf6', c2: '#22d3ee' },
];

const QUICK = ['discord.com', 'youtube.com', 'github.com', 'chatgpt.com', 'pinterest.com', 'instagram.com'];

const SITE_ICON_FILES = {
  'discord.com': 'icons/sites/discord-com.png',
  'youtube.com': 'icons/sites/youtube-com.png',
  'github.com': 'icons/sites/github-com.png',
  'chatgpt.com': 'icons/sites/chatgpt-com.png',
  'pinterest.com': 'icons/sites/pinterest-com.png',
  'instagram.com': 'icons/sites/instagram-com.png',
  'chat.deepseek.com': 'icons/sites/chat-deepseek-com.png',
  'web.whatsapp.com': 'icons/sites/whatsapp-com.png',
  'whatsapp.com': 'icons/sites/whatsapp-com.png',
  'tiktok.com': 'icons/sites/tiktok-com.png',
  'telegram.org': 'icons/sites/telegram-org.png',
  'telegram.me': 'icons/sites/telegram-org.png',
  'saladofuturo.educacao.sp.gov.br': 'icons/sites/saladofuturo-educacao-sp-gov-br.png',
};

function normalizeHost(value) {
  const raw = String(value || '').trim();
  if (!raw) return '';
  try {
    const s = /^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : 'https://' + raw;
    return new URL(s).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return raw.toLowerCase().replace(/^www\./, '').replace(/[/?#].*$/, '');
  }
}

function siteIconSrc(host) {
  const clean = normalizeHost(host);
  if (!clean) return '';
  const local = SITE_ICON_FILES[clean];
  if (local) {
    try { return new URL(local, location.href).href; } catch { return local; }
  }
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(clean)}&sz=64`;
}

function siteIconDomElement(host) {
  const src = siteIconSrc(host);
  if (!src) return null;
  const img = document.createElement('img');
  img.src = src;
  img.alt = '';
  img.loading = 'lazy';
  img.decoding = 'async';
  img.referrerPolicy = 'no-referrer';
  img.addEventListener('error', () => img.remove());
  return img;
}

function themeHostFor(item) {
  if (!item || item.kind !== 'site-theme') return '';
  for (const raw of item.domains || []) {
    const d = String(raw || '').trim().toLowerCase()
      .replace(/^\*\./, '').replace(/^[a-z][a-z0-9+.-]*:\/\//, '')
      .replace(/^www\./, '').replace(/[/:?#].*$/, '');
    if (/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(d)) return d;
  }
  return '';
}

function makeIconEl(className, { host = '', letter = '', c1 = '#6366f1', c2 = '#a855f7' } = {}) {
  const el = document.createElement('span');
  el.className = className + ' site-ico';
  el.style.setProperty('--c1', c1);
  el.style.setProperty('--c2', c2);
  const b = document.createElement('b');
  b.textContent = String(letter || normalizeHost(host)[0] || '?').trim().slice(0, 1).toUpperCase() || '?';
  el.append(b);
  const src = siteIconSrc(host);
  if (src) {
    const img = document.createElement('img');
    img.src = src;
    img.alt = '';
    img.loading = 'lazy';
    img.decoding = 'async';
    img.referrerPolicy = 'no-referrer';
    img.addEventListener('load', () => { b.style.visibility = 'hidden'; });
    img.addEventListener('error', () => img.remove());
    el.append(img);
  }
  return el;
}

function iconMarkup(className, { host = '', letter = '', c1 = '#6366f1', c2 = '#a855f7' } = {}) {
  const src = siteIconSrc(host);
  const ch = esc(String(letter || normalizeHost(host)[0] || '?').trim().slice(0, 1).toUpperCase() || '?');
  const img = src ? `<img src="${esc(src)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onload="this.previousElementSibling&&(this.previousElementSibling.style.visibility='hidden')" onerror="this.remove()">` : '';
  return `<span class="${className} site-ico" style="--c1:${c1};--c2:${c2}" aria-hidden="true"><b>${ch}</b>${img}</span>`;
}

function themeIconMarkup(item, className) {
  const host = themeHostFor(item);
  return iconMarkup(className, {
    host,
    letter: item.name,
    c1: item.accents?.[0] || '#6366f1',
    c2: item.accents?.[1] || '#a855f7',
  });
}

function themeIconEl(item, className) {
  return makeIconEl(className, {
    host: themeHostFor(item),
    letter: item.name,
    c1: item.accents?.[0] || '#6366f1',
    c2: item.accents?.[1] || '#a855f7',
  });
}

const TAG_WALLPAPERS = {
  anime: ['Videos/Fallen_Angel_Girl.webp', 'Videos/Sailing Through Starlit Dreams.webp', 'Videos/High Heaven.webp', 'Videos/Shadow Serpent.webp'],
  space: ['Videos/Black Singularity.webp', 'Images/Cosmic Vortex.webp', 'Videos/Neon Solitude.webp'],
  nature: ['Videos/Finding Warmth in Silence.webp', 'Videos/Stormbound.webp', 'Videos/Waiting Under the Rain.webp', 'Images/Silent Sky.webp'],
  games: ['Videos/High Heaven.webp', 'Videos/last_seraph.webp', 'Videos/Final Percent.webp', 'Videos/Jinx_and_Silco_Arcane.webp'],
  computer: ['Videos/Neon Solitude.webp', 'Videos/Black Singularity.webp', 'Images/Cosmic Vortex.webp'],
  animals: ['Videos/Waiting in the Rain.webp', 'Videos/Finding Warmth in Silence.webp', 'Videos/Emberfall.webp'],
  minimal: ['Images/White Eclipse.webp', 'Images/Vast Horizon.webp', 'Images/Bloody Blade.webp'],
  memes: ['Videos/Emberfall.webp', 'Videos/Lost Girl in Quiet Time.webp', 'Images/Serene Sip.webp'],
  default: ['Videos/Sailing Through Starlit Dreams.webp', 'Videos/High Heaven.webp', 'Videos/Neon Solitude.webp'],
};

const NEWTAB = 'stylus://inicio';

const state = {
  catalog: null,
  url: NEWTAB,
  tabs: [{ id: 't1', url: NEWTAB, title: 'Nova guia', history: [NEWTAB], hIndex: 0 }],
  activeTabId: 't1',
  siteThemeId: 'auto',
  wallpaper: { asset: 'Videos/Fallen_Angel_Girl.webp', mode: 'kenburns', overlay: 42, blur: 0, simulated: null },
  cursor: 'default',
  customCursors: {},
  appearance: { accent: 'acid', reduceMotion: false, layout: 'deck' },
  favorites: { sites: [], themes: [] },
  customSites: [],
  focus: null,
  panel: 'loja',
  store: { kind: 'all', section: 'all', q: '' },
};

const STORAGE_KEY = 'stylus-themes-app-state-v5';

const ADD_SITE_COLORS = [
  ['#c8ff2e', '#3df5ff'],
  ['#8b5cf6', '#22d3ee'],
  ['#f472b6', '#8b5cf6'],
  ['#f59e0b', '#ef4444'],
  ['#22c55e', '#0ea5e9'],
  ['#3b82f6', '#a855f7'],
];

function allSites() {
  const extra = Array.isArray(state.customSites) ? state.customSites.filter((s) => s && s.host) : [];
  return [...SITES, ...extra];
}

function findSiteInfo(host) {
  const h = normalizeHost(host);
  if (!h) return null;
  return allSites().find((s) => s.host === h || h.endsWith('.' + s.host)) || null;
}

function addCustomSite(rawUrl, rawLabel = '') {
  const parsed = parseInputUrl(rawUrl);
  if (!parsed || !parsed.host || !parsed.host.includes('.')) return null;
  const host = normalizeHost(parsed.host);
  if (!host || !host.includes('.')) return null;
  const label = String(rawLabel || '').trim().slice(0, 40);
  const fixed = allSites().find((s) => s.host === host);
  if (fixed) {
    return { existed: true, isDefault: true, host, site: fixed, href: 'https://' + host + '/' };
  }
  const existing = state.customSites.find((s) => s.host === host);
  if (existing) {
    if (label) {
      existing.label = label;
      existing.icon = String(label).trim().slice(0, 1).toUpperCase() || existing.icon;
      saveState();
    }
    return { existed: true, isDefault: false, host, site: existing, href: 'https://' + host + '/' };
  }
  const [c1, c2] = ADD_SITE_COLORS[state.customSites.length % ADD_SITE_COLORS.length];
  const fallback = host.split('.').slice(0, -1).slice(-2).join('.').replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) || host;
  const site = {
    host,
    label: label || fallback || host,
    icon: String(label || fallback || host).trim().slice(0, 1).toUpperCase() || '?',
    c1, c2, custom: true, createdAt: Date.now(),
  };
  state.customSites.push(site);
  saveState();
  return { existed: false, isDefault: false, host, site, href: 'https://' + host + '/' };
}

function removeCustomSite(host) {
  const h = normalizeHost(host);
  state.customSites = (state.customSites || []).filter((s) => s.host !== h);
  saveState();
}

function themeMatchingUrl(href) {
  return (state.catalog?.items || []).find((i) => i.kind === 'site-theme' && !i.urlOnly && i.code && matchesUrl(i.code, href)) || null;
}

const ACCENTS = [
  ['acid', 'Ácido', '#c8ff2e', '#3df5ff'],
  ['mint', 'Menta', '#00ffa3', '#3df5ff'],
  ['magenta', 'Magenta', '#ff2e88', '#b18cff'],
  ['ice', 'Gelo', '#3df5ff', '#8b8cff'],
  ['amber', 'Âmbar', '#ffb020', '#ff4d6d'],
];
let tabSeq = 1;

function saveState() {
  try {
    const { catalog, ...rest } = state;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(rest));
  } catch {}
}

function loadState() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (raw) Object.assign(state, raw, { catalog: state.catalog });
  } catch {}
  state.appearance = { accent: 'acid', reduceMotion: false, layout: 'deck', ...(state.appearance || {}) };
  if (!ACCENTS.some(([id]) => id === state.appearance.accent)) state.appearance.accent = 'acid';
  if (!['deck', 'compact', 'focus'].includes(state.appearance.layout)) state.appearance.layout = 'deck';
  state.favorites = { sites: [], themes: [], ...(state.favorites || {}) };
  if (!Array.isArray(state.favorites.sites)) state.favorites.sites = [];
  if (!Array.isArray(state.favorites.themes)) state.favorites.themes = [];
  state.customSites = (Array.isArray(state.customSites) ? state.customSites : [])
    .filter((s) => s && typeof s.host === 'string' && s.host.includes('.'))
    .map((s, i) => {
      const host = normalizeHost(s.host);
      const label = String(s.label || host);
      const [d1, d2] = ADD_SITE_COLORS[i % ADD_SITE_COLORS.length];
      return { host, label, icon: String(s.icon || label || host).trim().slice(0, 1).toUpperCase() || '?', c1: s.c1 || d1, c2: s.c2 || d2, custom: true, createdAt: s.createdAt || 0 };
    })
    .filter((s) => s.host && !SITES.some((x) => x.host === s.host))
    .filter((s, i, arr) => arr.findIndex((x) => x.host === s.host) === i);
  ensureTabs();
}

function applyAppearance() {
  const ap = state.appearance || (state.appearance = { accent: 'acid', reduceMotion: false, layout: 'deck' });
  document.documentElement.dataset.accent = ap.accent || 'acid';
  document.documentElement.dataset.layout = ap.layout || 'deck';
  document.documentElement.classList.toggle('reduce-motion', !!ap.reduceMotion);
}

function tickRailClock() {
  const el = $('#railClock');
  if (!el) return;
  el.textContent = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

function ensureTabs() {
  if (!Array.isArray(state.tabs) || !state.tabs.length) {
    state.tabs = [{ id: 't1', url: NEWTAB, title: 'Nova guia', history: [NEWTAB], hIndex: 0 }];
  }
  for (const t of state.tabs) {
    if (!Array.isArray(t.history) || !t.history.length) t.history = [t.url];
    if (typeof t.hIndex !== 'number') t.hIndex = t.history.length - 1;
    if (!/^t\d+$/.test(t.id)) t.id = 't' + (++tabSeq);
    const n = Number(t.id.slice(1));
    if (Number.isFinite(n)) tabSeq = Math.max(tabSeq, n);
  }
  if (!state.tabs.some((t) => t.id === state.activeTabId)) state.activeTabId = state.tabs[0].id;
  state.url = activeTab().url;
}

function activeTab() {
  return state.tabs.find((t) => t.id === state.activeTabId) || state.tabs[0];
}

function navigate(url, { push = true } = {}) {
  const t = activeTab();
  if (push && t.url !== url) {
    t.history = t.history.slice(0, t.hIndex + 1);
    t.history.push(url);
    t.hIndex = t.history.length - 1;
  }
  t.url = url;
  state.url = url;
  saveState();
}

function goHistory(delta) {
  const t = activeTab();
  const next = t.hIndex + delta;
  if (next < 0 || next >= t.history.length) return;
  t.hIndex = next;
  t.url = t.history[next];
  state.url = t.url;
  state.focus = state.focus?.kind === 'discord-skin' ? null : state.focus;
  saveState();
  renderAll();
}

function switchTab(id) {
  if (id === state.activeTabId) return;
  state.activeTabId = id;
  state.url = activeTab().url;
  state.focus = null;
  saveState();
  renderAll();
}

function newTab() {
  const url = NEWTAB;
  const tab = { id: 't' + (++tabSeq), url, title: 'Nova guia', history: [url], hIndex: 0 };
  state.tabs.push(tab);
  state.activeTabId = tab.id;
  state.url = url;
  state.focus = null;
  saveState();
  renderAll();
}

function closeTab(id) {
  const idx = state.tabs.findIndex((t) => t.id === id);
  if (idx < 0) return;
  if (state.tabs.length === 1) {
    const t = state.tabs[0];
    t.url = NEWTAB; t.title = 'Nova guia'; t.history = [NEWTAB]; t.hIndex = 0;
    state.url = NEWTAB; state.focus = null;
  } else {
    state.tabs.splice(idx, 1);
    if (state.activeTabId === id) {
      state.activeTabId = state.tabs[Math.max(0, idx - 1)].id;
      state.url = activeTab().url;
      state.focus = null;
    }
  }
  saveState();
  renderAll();
}

function renderTabs() {
  const box = $('#tabs');
  if (!box) return;
  box.innerHTML = '';
  for (const t of state.tabs) {
    let label = t.title || t.url.replace(/^https?:\/\//, '').replace(/\/.*$/, '');
    const tab = document.createElement('div');
    tab.className = 'mock-tab' + (t.id === state.activeTabId ? ' active' : '');
    tab.title = t.url;
    tab.innerHTML = '<span class="favicon"></span><span class="tab-title"></span><button class="tab-close" title="Fechar aba">×</button>';
    const host = t.url && t.url !== NEWTAB ? normalizeHost(t.url) || hostOf(t.url) : '';
    if (host) {
      const info = findSiteInfo(host);
      tab.querySelector('.favicon')?.replaceWith(makeIconEl('favicon', { host, letter: info?.icon || host, c1: info?.c1, c2: info?.c2 }));
    }
    tab.querySelector('.tab-title').textContent = label;
    tab.addEventListener('click', (e) => {
      if (e.target.closest('.tab-close')) { e.stopPropagation(); closeTab(t.id); return; }
      switchTab(t.id);
    });
    box.append(tab);
  }
}

/* =====================================================================
   Páginas simuladas
   ===================================================================== */

const BASE_CSS = `
*{box-sizing:border-box}
html,body{margin:0;min-height:100%;background:transparent;color:#e9e9f5;font-family:"Segoe UI",Inter,system-ui,sans-serif;font-size:14px;line-height:1.45}
a{color:#93c5fd;text-decoration:none}
button,input{font:inherit;color:inherit}
::-webkit-scrollbar{width:8px;height:8px}
::-webkit-scrollbar-thumb{background:rgba(255,255,255,.18);border-radius:99px}
.layout{display:flex;min-height:100vh}
.side{width:214px;padding:18px 14px;display:flex;flex-direction:column;gap:8px;background:rgba(10,10,20,.5);border-right:1px solid rgba(255,255,255,.08);backdrop-filter:blur(12px)}
.brand{font-weight:800;font-size:17px;display:flex;gap:8px;align-items:center;margin-bottom:8px}
.brand i{width:12px;height:12px;border-radius:4px;background:linear-gradient(135deg,#8b5cf6,#22d3ee);display:block}
.nav{padding:8px 10px;border-radius:8px;background:rgba(255,255,255,.045);color:#cfd0e8;font-size:13px}
.nav.on{background:rgba(139,92,246,.24);color:#fff}
.main{flex:1;padding:24px 28px;min-width:0}
.h1{font-size:22px;font-weight:800;margin:0 0 4px}
.h2{font-size:15px;font-weight:700;margin:0 0 10px}
.muted{color:#9a9ab8;font-size:12px}
.card{background:rgba(18,18,32,.72);border:1px solid rgba(255,255,255,.08);border-radius:14px;padding:16px;backdrop-filter:blur(10px)}
.row{display:flex;gap:12px;align-items:center}
.grow{flex:1}
.grid3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
.grid4{display:grid;grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:14px}
.thumb{height:106px;border-radius:10px;background:linear-gradient(135deg,var(--a,#6366f1),var(--b,#a855f7));margin-bottom:8px;position:relative;overflow:hidden}
.thumb::after{content:"";position:absolute;inset:0;background:radial-gradient(70% 80% at 75% 20%,rgba(255,255,255,.35),transparent 60%)}
.pill{display:inline-block;padding:2px 9px;border-radius:99px;background:rgba(255,255,255,.08);font-size:11px;color:#d5d5ee}
.btn-demo{padding:7px 14px;border-radius:9px;border:none;background:linear-gradient(135deg,#7c3aed,#2563eb);color:#fff;font-weight:600;font-size:13px}
.input-demo{padding:9px 12px;border-radius:10px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);color:#cfd0e8;font-size:13px}
`;

function pageDiscord(host) {
  return `
<section class="visual-refresh theme-dark discord">
  <aside class="d-guilds">
    <div class="d-guild"></div><div class="d-guild"></div><div class="d-guild"></div>
    <div class="d-guild d-home" data-list-item-id="guildsnav___home"><div></div></div>
  </aside>
  <aside class="d-channels">
    <div class="d-server">Servidor de Testes</div>
    <div class="d-chan active"># geral</div>
    <div class="d-chan"># arte-e-temas</div>
    <div class="d-chan"># off-topic</div>
    <div class="d-chan"># novidades</div>
    <div class="d-user"><span class="d-avatar small"></span> Nyx · online</div>
  </aside>
  <main class="d-chat">
    <header class="d-header"># geral <span class="muted">— ${host}</span></header>
    <div class="d-messages">
      <div class="d-msg"><span class="d-avatar"></span><div><b>Luna</b> <span class="muted">hoje 21:04</span><p>ficou bom demais com esse fundo</p></div></div>
      <div class="d-msg"><span class="d-avatar alt"></span><div><b>Kai</b> <span class="muted">hoje 21:05</span><p>o tema do Orbit mudou os paineis todos, olha isso</p></div></div>
      <div class="d-msg"><span class="d-avatar"></span><div><b>Luna</b> <span class="muted">hoje 21:06</span><p>e o cursor também trocou. nice</p></div></div>
      <div class="d-msg"><span class="d-avatar alt"></span><div><b>Kai</b> <span class="muted">hoje 21:07</span><p>testa no simulador aí, muda o wallpaper no painel</p></div></div>
    </div>
    <div class="d-input">Mensagem para #geral…</div>
  </main>
</section>
<style>
.discord{display:flex;height:100vh;overflow:hidden;background:var(--background-tertiary,#12121c)}
.d-guilds{width:72px;flex:0 0 auto;background:var(--background-tertiary,#12121c);padding:12px 0;display:flex;flex-direction:column;align-items:center;gap:10px}
.d-guild{width:46px;height:46px;border-radius:16px;background:linear-gradient(135deg,#6366f1,#22d3ee);border:1px solid rgba(255,255,255,.14)}
.d-home{background:var(--brand-500,#5865f2)}
.d-home div{width:100%;height:100%;border-radius:inherit;background:linear-gradient(135deg,rgba(255,255,255,.25),transparent)}
.d-channels{width:224px;flex:0 0 auto;background:var(--background-secondary,#161622);padding:14px 12px;display:flex;flex-direction:column;gap:6px}
.d-server{font-weight:700;padding:4px 8px 10px;border-bottom:1px solid rgba(255,255,255,.08);margin-bottom:4px}
.d-chan{padding:7px 10px;border-radius:8px;color:#b9bad6;font-size:13px;background:var(--background-modifier-hover,transparent)}
.d-chan.active{background:var(--background-modifier-selected,rgba(255,255,255,.09));color:#fff}
.d-user{margin-top:auto;padding:8px 10px;border-radius:10px;background:rgba(255,255,255,.05);font-size:12px;display:flex;align-items:center;gap:8px}
.d-chat{flex:1;min-width:0;display:flex;flex-direction:column;background:var(--background-primary,#1c1c2a)}
.d-header{height:48px;flex:0 0 auto;display:flex;align-items:center;padding:0 18px;font-weight:700;border-bottom:1px solid rgba(255,255,255,.07)}
.d-messages{flex:1;overflow:auto;padding:18px;display:flex;flex-direction:column;gap:16px}
.d-msg{display:flex;gap:12px;align-items:flex-start}
.d-msg p{margin:2px 0 0;color:#e2e2f2}
.d-avatar{width:38px;height:38px;border-radius:50%;flex:0 0 auto;background:linear-gradient(135deg,#f472b6,#8b5cf6)}
.d-avatar.alt{background:linear-gradient(135deg,#22d3ee,#3b82f6)}
.d-avatar.small{width:22px;height:22px}
.d-input{margin:0 18px 18px;padding:11px 14px;border-radius:12px;background:var(--chat-background-default,rgba(0,0,0,.35));border:1px solid rgba(255,255,255,.09);color:#a9aac8;font-size:13px}
</style>`;
}

function pageYouTube(host) {
  const cards = Array.from({ length: 8 }, (_, i) => {
    const a = ['#6366f1', '#ec4899', '#f59e0b', '#10b981', '#3b82f6', '#a855f7', '#ef4444', '#14b8a6'][i];
    const b = ['#22d3ee', '#f97316', '#ef4444', '#0ea5e9', '#8b5cf6', '#ec4899', '#f59e0b', '#6366f1'][i];
    return `<div><div class="thumb" style="--a:${a};--b:${b}"></div><div class="yt-title">Vídeo de exemplo #${i + 1} — tema em ${host}</div><div class="muted">Canal Exemplo · ${(i + 1) * 13} mil visualizações</div></div>`;
  }).join('');
  return `
<div class="yt">
  <header class="yt-head"><div class="brand"><i></i> StreamTube</div><div class="input-demo grow">Pesquisar</div><span class="pill">Entrar</span></header>
  <main class="yt-main">
    <div class="row" style="margin-bottom:16px;flex-wrap:wrap">
      <span class="pill" style="background:#fff;color:#111">Todos</span><span class="pill">Música</span><span class="pill">Games</span><span class="pill">Anime</span><span class="pill">Programação</span><span class="pill">Ao vivo</span>
    </div>
    <div class="grid4">${cards}</div>
  </main>
</div>
<style>
.yt{min-height:100vh}
.yt-head{display:flex;align-items:center;gap:18px;padding:12px 22px;border-bottom:1px solid rgba(255,255,255,.08);background:rgba(12,12,22,.55);backdrop-filter:blur(10px);position:sticky;top:0;z-index:2}
.yt-head .brand{margin:0}
.yt-head .input-demo{max-width:460px}
.yt-main{padding:22px 26px}
.yt-title{font-weight:600;font-size:13px;margin-bottom:2px}
</style>`;
}

function pageChatgpt(host) {
  return `
<div class="layout">
  <aside class="side">
    <div class="brand"><i></i> Chat</div>
    <div class="nav on">Nova conversa</div>
    <div class="nav">Tema escuro com wallpaper</div>
    <div class="nav">Ideias de CSS para o site</div>
    <div class="nav">Como funciona o UserCSS</div>
    <div class="nav">Sugestões de paleta</div>
    <div class="side-foot muted">${host}</div>
  </aside>
  <main class="main">
    <div class="h1">Tema escuro com wallpaper</div>
    <div class="muted" style="margin-bottom:18px">${host} — página simulada</div>
    <div class="chat-log">
      <div class="bubble user">Dá pra deixar esse site com um fundo animado e os painéis transparentes?</div>
      <div class="bubble bot">Dá sim. O tema usa <code>html::before</code> para o fundo fixo e deixa os painéis com fundo transparente. Também dá pra trocar a fonte e a cor dos textos.</div>
      <div class="bubble user">E as variáveis? Consigo mudar a cor sem editar o CSS?</div>
      <div class="bubble bot">Sim — as variáveis <code>@var</code> aparecem no editor da extensão como campos visuais (cor, texto, checkbox). Você muda, salva e o site atualiza.</div>
      <div class="bubble user">Qual a diferença pro Stylus?</div>
      <div class="bubble bot">Aqui você tem loja embutida, variáveis visuais, cursor packs, simulador de navegador e backup — tudo em um só lugar, de graça.</div>
    </div>
    <div class="composer"><span class="grow">Pergunte alguma coisa…</span><span class="pill">Enviar</span></div>
  </main>
</div>
<style>
.chat-log{display:flex;flex-direction:column;gap:12px;max-width:760px;margin-bottom:18px}
.bubble{padding:12px 15px;border-radius:14px;max-width:82%;font-size:13.5px;line-height:1.55}
.bubble.user{align-self:flex-end;background:rgba(139,92,246,.3);border:1px solid rgba(167,139,250,.4)}
.bubble.bot{align-self:flex-start;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1)}
.bubble code{background:rgba(0,0,0,.35);padding:1px 6px;border-radius:6px;font-size:12px}
.composer{display:flex;gap:10px;align-items:center;max-width:760px;padding:12px 14px;border-radius:14px;background:rgba(0,0,0,.45);border:1px solid rgba(255,255,255,.14);color:#a9aac8}
.side-foot{margin-top:auto}
</style>`;
}

function pageGithub(host) {
  const files = ['README.md', 'extension/manifest.json', 'extension/background.js', 'app/index.html', 'catalog/store.json', 'scripts/build-catalog.mjs', 'package.json'];
  return `
<div class="gh">
  <header class="gh-head">
    <div class="brand"><i></i> GitForge</div>
    <span class="grow"></span>
    <span class="nav">Pull requests</span><span class="nav">Issues</span><span class="nav">Codespaces</span><span class="pill gh-avatar">L</span>
  </header>
  <main class="gh-main">
    <div class="row" style="margin-bottom:14px;flex-wrap:wrap">
      <strong style="font-size:16px">leeszo / Stylus-Themes-Websites</strong>
      <span class="pill">Public</span>
      <span class="grow"></span>
      <span class="btn-demo">Star · 61</span>
    </div>
    <nav class="gh-tabs"><span class="gh-tab on">Code</span><span class="gh-tab">Issues</span><span class="gh-tab">Pull requests</span><span class="gh-tab">Actions</span><span class="gh-tab">Insights</span></nav>
    <div class="card gh-files">
      <div class="gh-row"><b>catalog</b><span class="muted">loja unificada</span></div>
      <div class="gh-row"><b>extension</b><span class="muted">extensão MV3</span></div>
      <div class="gh-row"><b>app</b><span class="muted">simulador visual</span></div>
      <div class="gh-row"><b>scripts</b><span class="muted">build do catálogo</span></div>
      ${files.map((f) => `<div class="gh-row"><span>${f}</span><span class="muted">${host}</span></div>`).join('')}
    </div>
    <div class="card" style="margin-top:16px">
      <div class="h2">README.md</div>
      <p style="margin:0;color:#c9c9e2">Plataforma gratuita de temas visuais: loja, app de simulação de navegador e extensão de estilos CSS por site.</p>
    </div>
  </main>
</div>
<style>
.gh-head{display:flex;align-items:center;gap:10px;padding:12px 22px;background:rgba(12,12,22,.6);border-bottom:1px solid rgba(255,255,255,.08);backdrop-filter:blur(10px)}
.gh-main{padding:22px 28px;max-width:960px}
.gh-tabs{display:flex;gap:6px;margin-bottom:14px;flex-wrap:wrap}
.gh-tab{padding:6px 12px;border-radius:8px;background:rgba(255,255,255,.05);font-size:13px;color:#c9c9e2}
.gh-tab.on{background:rgba(139,92,246,.25);color:#fff}
.gh-files{padding:6px 16px}
.gh-row{display:flex;justify-content:space-between;gap:12px;padding:9px 0;border-bottom:1px solid rgba(255,255,255,.06);font-size:13px}
.gh-row:last-child{border-bottom:none}
.gh-avatar{background:linear-gradient(135deg,#f472b6,#8b5cf6)}
</style>`;
}

function pagePinterest(host) {
  const cats = [['#f472b6', '#8b5cf6', 150], ['#22d3ee', '#3b82f6', 210], ['#f59e0b', '#ef4444', 120], ['#10b981', '#0ea5e9', 190], ['#a855f7', '#ec4899', 160], ['#38bdf8', '#6366f1', 220], ['#fbbf24', '#f97316', 140], ['#34d399', '#14b8a6', 180], ['#fb7185', '#f43f5e', 200], ['#818cf8', '#c084fc', 130]];
  const cards = cats.map(([a, b, h], i) => `<div class="pin"><div class="thumb" style="--a:${a};--b:${b};height:${h}px"></div><div class="pin-t">Ref ${String(i + 1).padStart(2, '0')}</div><div class="muted">wallpaper · ${host}</div></div>`).join('');
  return `
<div class="pin-page">
  <header class="pin-head"><div class="brand"><i></i> Pinboard</div><div class="input-demo grow">Pesquisar ideias</div><span class="pill">Entrar</span></header>
  <div class="row" style="padding:12px 22px;flex-wrap:wrap"><span class="pill" style="background:#fff;color:#111">Tudo</span><span class="pill">Anime</span><span class="pill">Natureza</span><span class="pill">Minimal</span><span class="pill">Games</span><span class="pill">Espaço</span></div>
  <div class="pin-grid">${cards}</div>
</div>
<style>
.pin-head{display:flex;align-items:center;gap:16px;padding:12px 22px}
.pin-grid{columns:5 170px;column-gap:14px;padding:0 22px 24px}
.pin{break-inside:avoid;margin-bottom:14px;background:rgba(18,18,32,.65);border:1px solid rgba(255,255,255,.08);border-radius:14px;padding:10px}
.pin-t{font-weight:600;font-size:12px}
</style>`;
}

function pageInstagram(host) {
  const posts = Array.from({ length: 6 }, (_, i) => {
    const a = ['#f472b6', '#818cf8', '#f59e0b', '#22d3ee', '#a855f7', '#34d399'][i];
    const b = ['#8b5cf6', '#22d3ee', '#ef4444', '#3b82f6', '#ec4899', '#0ea5e9'][i];
    return `<article class="ig-post"><header class="row"><span class="ig-av"></span><b>usuario_${i + 1}</b><span class="grow"></span><span class="muted">•••</span></header><div class="thumb" style="--a:${a};--b:${b};height:260px"></div><div class="row"><span class="pill">♡ ${120 + i * 37}</span><span class="pill">💬 ${8 + i * 3}</span></div><div class="muted">Tema aplicado em ${host}</div></article>`;
  }).join('');
  return `
<div class="ig">
  <nav class="ig-side"><div class="brand"><i></i> Insta</div><div class="nav on">Início</div><div class="nav">Pesquisa</div><div class="nav">Explorar</div><div class="nav">Mensagens</div><div class="nav">Criar</div><div class="nav">Perfil</div></aside>
  <main class="ig-feed">${posts}</main>
</div>
<style>
.ig{display:flex;min-height:100vh}
.ig-side{width:214px;padding:18px 14px;display:flex;flex-direction:column;gap:8px;background:rgba(10,10,20,.5);border-right:1px solid rgba(255,255,255,.08)}
.ig-feed{flex:1;max-width:560px;margin:0 auto;padding:20px 16px;display:flex;flex-direction:column;gap:16px}
.ig-post{background:rgba(18,18,32,.68);border:1px solid rgba(255,255,255,.08);border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:10px}
.ig-av{width:32px;height:32px;border-radius:50%;background:linear-gradient(135deg,#f59e0b,#ec4899,#8b5cf6)}
</style>`;
}

function pageWhatsApp(host) {
  const chats = [['Luna', 'mandou o print do tema novo', '21:04'], ['Kai', 'aquele wallpaper ficou insano', '21:01'], ['Grupo CSS', 'Nyx: testei no simulador', '20:48'], ['He', 'ficou do jeito que eu queria', '20:30']];
  return `
<div class="wa">
  <aside class="wa-list">
    <div class="wa-top"><div class="brand"><i></i> Zap</div><span class="pill">+</span></div>
    <div class="input-demo">Pesquisar conversa</div>
    ${chats.map(([n, m, t], i) => `<div class="wa-chat ${i === 0 ? 'on' : ''}"><span class="ig-av"></span><div class="grow"><b>${n}</b><div class="muted">${m}</div></div><span class="muted">${t}</span></div>`).join('')}
  </aside>
  <main class="wa-chatpane">
    <header class="wa-head"><span class="ig-av"></span><div><b>Luna</b><div class="muted">online</div></div></header>
    <div class="wa-msgs">
      <div class="wa-b in">testou o tema com fundo animado? 👀</div>
      <div class="wa-b out">testei agora, ficou bem melhor que o padrão</div>
      <div class="wa-b in">e a fonte?</div>
      <div class="wa-b out">trocada também, dá pra mudar nas variáveis do editor</div>
      <div class="wa-b in">manda o print</div>
    </div>
    <div class="wa-input"><div class="input-demo grow">Digite uma mensagem</div><span class="pill">➤</span></div>
  </main>
</div>
<style>
.wa{display:flex;height:100vh;overflow:hidden}
.wa-list{width:300px;flex:0 0 auto;background:rgba(12,12,22,.6);border-right:1px solid rgba(255,255,255,.08);padding:14px;display:flex;flex-direction:column;gap:10px;overflow:auto}
.wa-top{display:flex;justify-content:space-between;align-items:center}
.wa-top .brand{margin:0}
.wa-chat{display:flex;gap:10px;align-items:center;padding:9px 8px;border-radius:10px}
.wa-chat.on{background:rgba(255,255,255,.07)}
.wa-chatpane{flex:1;min-width:0;display:flex;flex-direction:column}
.wa-head{display:flex;gap:10px;align-items:center;padding:12px 18px;border-bottom:1px solid rgba(255,255,255,.08);background:rgba(12,12,22,.5)}
.wa-head .ig-av{width:34px;height:34px}
.wa-msgs{flex:1;padding:20px;display:flex;flex-direction:column;gap:10px;overflow:auto}
.wa-b{max-width:70%;padding:9px 13px;border-radius:14px;font-size:13px}
.wa-b.in{align-self:flex-start;background:rgba(255,255,255,.09);border-top-left-radius:4px}
.wa-b.out{align-self:flex-end;background:rgba(37,211,102,.28);border-top-right-radius:4px}
.wa-input{display:flex;gap:10px;align-items:center;padding:14px 18px}
.ig-av{width:32px;height:32px;border-radius:50%;flex:0 0 auto;background:linear-gradient(135deg,#f59e0b,#ec4899,#8b5cf6)}
</style>`;
}

function pageTikTok(host) {
  const cards = Array.from({ length: 8 }, (_, i) => {
    const a = ['#f472b6', '#22d3ee', '#f59e0b', '#8b5cf6'][i % 4];
    return `<div class="tt-card"><div class="thumb" style="--a:${a};--b:#111827;height:210px"></div><b>@criador_${i + 1}</b><div class="muted">som original · ${host}</div></div>`;
  }).join('');
  return `
<div class="tt"><header class="tt-head"><div class="brand"><i></i> TikTak</div><div class="input-demo grow">Buscar</div><span class="pill">Enviar vídeo</span></header><div class="tt-grid">${cards}</div></div>
<style>
.tt-head{display:flex;align-items:center;gap:16px;padding:12px 22px;border-bottom:1px solid rgba(255,255,255,.08);background:rgba(12,12,22,.55)}
.tt-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:16px;padding:22px}
.tt-card{font-size:12px}
</style>`;
}

function pageTelegram(host) {
  return `
<div class="tg">
  <aside class="tg-side"><div class="brand"><i></i> Tele</div><div class="input-demo">Pesquisar</div><div class="nav on">Stylus Themes</div><div class="nav">Canal de novidades</div><div class="nav">Arte & CSS</div><div class="nav">Off-topic</div></aside>
  <main class="tg-chat"><header class="tg-head"><b>Stylus Themes</b><span class="muted">1 234 inscritos</span></header><div class="tg-msgs">
    <div class="card">Novo tema instalado em ${host}: painéis com fundo personalizado e fonte customizada.</div>
    <div class="card">A loja está toda gratuita — temas de site, wallpapers, skins e cursores.</div>
    <div class="card">Teste o simulador do app visual para ver o tema antes de instalar.</div>
  </div><div class="tg-input"><div class="input-demo grow">Escreva uma mensagem…</div><span class="pill">Enviar</span></div></main>
</div>
<style>
.tg{display:flex;height:100vh;overflow:hidden}
.tg-side{width:240px;flex:0 0 auto;background:rgba(12,12,22,.6);border-right:1px solid rgba(255,255,255,.08);padding:14px;display:flex;flex-direction:column;gap:8px}
.tg-chat{flex:1;min-width:0;display:flex;flex-direction:column}
.tg-head{display:flex;gap:10px;align-items:baseline;padding:12px 18px;border-bottom:1px solid rgba(255,255,255,.08);background:rgba(12,12,22,.5)}
.tg-msgs{flex:1;padding:18px;display:flex;flex-direction:column;gap:10px;overflow:auto}
.tg-input{display:flex;gap:10px;align-items:center;padding:14px 18px}
</style>`;
}

function pageSala(host) {
  return `
<div class="layout">
  <aside class="side"><div class="brand"><i></i> Portal do Aluno</div><div class="nav on">Início</div><div class="nav">Aulas</div><div class="nav">Atividades</div><div class="nav">Redações</div><div class="nav">Perfil</div></aside>
  <main class="main">
    <div class="h1">Olá, estudante!</div>
    <div class="muted" style="margin-bottom:18px">${host} — página simulada</div>
    <div class="grid3">
      <div class="card"><div class="h2">Aula de hoje</div><p class="muted">Matemática · funções de 2º grau</p><span class="btn-demo">Entrar na aula</span></div>
      <div class="card"><div class="h2">Atividades</div><p class="muted">3 pendentes para esta semana</p><span class="pill">Ver todas</span></div>
      <div class="card"><div class="h2">Desempenho</div><p class="muted">Sua média subiu 12% neste bimestre</p><span class="pill">Relatório</span></div>
    </div>
    <div class="card" style="margin-top:16px"><div class="h2">Avisos</div><p class="muted" style="margin:0">Portal com tema customizado via CSS — o fundo pode ser alterado no editor.</p></div>
  </main>
</div>`;
}

function pageDefault(host) {
  return `
<div class="layout">
  <aside class="side"><div class="brand"><i></i> Portal</div><div class="nav on">Início</div><div class="nav">Explorar</div><div class="nav">Temas</div><div class="nav">Sobre</div><div class="nav">Contato</div></aside>
  <main class="main">
    <div class="h1">Página de exemplo</div>
    <div class="muted" style="margin-bottom:18px">${host} — use um dos sites prontos ou digite outro domínio</div>
    <div class="grid3">
      <div class="card"><div class="thumb" style="--a:#8b5cf6;--b:#22d3ee"></div><div class="h2">Card 1</div><p class="muted" style="margin:0">Conteúdo de demonstração para testar cores, fontes e fundos.</p></div>
      <div class="card"><div class="thumb" style="--a:#f472b6;--b:#8b5cf6"></div><div class="h2">Card 2</div><p class="muted" style="margin:0">Os temas de site do catálogo são aplicados por domínio neste simulador.</p></div>
      <div class="card"><div class="thumb" style="--a:#f59e0b;--b:#ef4444"></div><div class="h2">Card 3</div><p class="muted" style="margin:0">Troque o wallpaper e o cursor no painel de ajustes.</p></div>
    </div>
    <div class="card" style="margin-top:16px"><div class="h2">Bloco de texto</div><p style="margin:0;color:#c9c9e2">Quando um tema global usa <code>* { color: ... }</code> e <code>background: transparent</code>, todo o conteúdo do site passa a mostrar o fundo personalizado.</p></div>
  </main>
</div>`;
}

function resolveCursor(id) {
  return CURSORS.find((c) => c.id === id) || state.customCursors?.[id] || null;
}

function accentCss(item) {
  const [a, b] = item.accents || ['#8b5cf6', '#22d3ee'];
  return `
:root { --st-a: ${a}; --st-b: ${b}; }
.side, .card, .bubble, .d-channels, .d-chat, .d-guilds { border-color: color-mix(in srgb, ${a} 42%, transparent) !important; }
.btn-demo { background: linear-gradient(135deg, ${a}, ${b}) !important; box-shadow: 0 8px 22px color-mix(in srgb, ${a} 38%, transparent) !important; }
.nav.on { background: color-mix(in srgb, ${a} 26%, transparent) !important; }
.thumb::after { background: radial-gradient(70% 80% at 75% 20%, color-mix(in srgb, ${b} 55%, white), transparent 60%) !important; }
.brand i { background: linear-gradient(135deg, ${a}, ${b}) !important; }
::selection { background: ${a} !important; color: #fff !important; }
`;
}

function pageStart() {
  const now = new Date();
  const clock = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const accentDef = ACCENTS.find(([id]) => id === state.appearance?.accent) || ACCENTS[0];
  const acid = accentDef[2];
  const acid2 = accentDef[3];
  const reduce = state.appearance?.reduceMotion ? ' reduce' : '';

  const all = allSites();
  const tiles = all.map((s, idx) => `
    <button class="tile" type="button" data-site="${esc(s.host)}" style="--i:${idx}" title="Abrir ${esc(s.host)}">
      <span class="tile-top">
        <span class="tile-num">${String(idx + 1).padStart(2, '0')}</span>
        ${iconMarkup('tile-dot', { host: s.host, letter: s.icon || s.label, c1: s.c1, c2: s.c2 })}
      </span>
      <span class="tile-name">${esc(s.label)}${s.custom ? ' <em class="tile-custom">custom</em>' : ''}</span>
      <span class="tile-host">${esc(s.host)}</span>
      <span class="tile-go">abrir ↗</span>
    </button>`).join('');

  const items = state.catalog?.items || [];
  const featured = [
    ...items.filter((i) => i.kind === 'site-theme' && !i.urlOnly && i.code && i.section === 'principais'),
    ...items.filter((i) => i.source === 'vsthemes' && i.section === 'principais'),
  ].slice(0, 9);
  const feat = featured.map((i, n) => `
    <button class="feat" type="button" data-theme="${esc(i.id)}" title="Ver detalhes de ${esc(i.name)}">
      <span class="feat-num">${String(n + 1).padStart(2, '0')}</span>
      ${iconMarkup('feat-sw', { host: themeHostFor(i), letter: i.name, c1: i.accents?.[0] || '#6366f1', c2: i.accents?.[1] || '#a855f7' })}
      <span class="feat-body">
        <b>${esc(i.name)}</b>
        <span>${esc(i.kindLabel)} · ${i.source === 'vsthemes' ? 'vthemes' : 'repo'}</span>
      </span>
      <span class="feat-arrow">→</span>
    </button>`).join('');

  const siteThemes = items.filter((i) => i.kind === 'site-theme').length;

  return `
<div class="start${reduce}" style="--acid:${acid};--acid2:${acid2}">
  <div class="bg-grid"></div>
  <div class="bg-glow"></div>
  <div class="start-inner">
    <div class="topline">
      <span class="tl-tag"><b>ST</b>// visual deck</span>
      <span class="tl-tag dim">amoled · sessão local</span>
      <span class="tl-line"></span>
      <span class="tl-clock">${clock}<i>brt</i></span>
    </div>

    <div class="hero">
      <div class="copy">
        <div class="kicker">❯ página inicial</div>
        <h1>Escolha um nó<span class="acid">,</span><br>ou digite um <em>alvo.</em></h1>
        <p class="lead">Um deck de navegação para testar temas, wallpapers, skins e cursores. Busque um site ou um item da loja — o tema é aplicado por domínio dentro do simulador.</p>
        <form id="startForm" class="search" autocomplete="off">
          <span class="pr">❯</span>
          <input id="startInput" type="text" placeholder="digite um site, tema, tag…" spellcheck="false" aria-label="Buscar site ou tema">
          <button type="submit">executar <kbd>↵</kbd></button>
        </form>
        <div class="quick-q">tente:
          <button type="button" data-q="anime">anime</button>
          <button type="button" data-q="cursor">cursor</button>
          <button type="button" data-q="discord">discord</button>
          <button type="button" data-q="neon">neon</button>
          <button type="button" class="quick-add" data-addsite="1">＋ add url / add website</button>
        </div>
        <div class="stats">
          <div><b>${items.length}</b><span>itens na loja</span></div>
          <div><b>${siteThemes}</b><span>temas instaláveis</span></div>
          <div><b>${all.length}</b><span>nós simulados</span></div>
          <div><b>100%</b><span>gratuito</span></div>
        </div>
      </div>

      <aside class="side">
        <div class="side-head"><span>// destaques</span><button type="button" data-openstore="1">loja ↗</button></div>
        <div class="feats">${feat}</div>
      </aside>
    </div>

    <section class="nodes">
      <div class="sec-head"><span>// nós disponíveis</span><span class="sec-line"></span><span class="sec-meta">${all.length} páginas</span></div>
      <div class="tiles">${tiles}</div>
    </section>
  </div>
</div>
<style>
*{box-sizing:border-box}
html,body{margin:0;background:#000;color:#eaeae2;font-family:ui-monospace,"Cascadia Code","JetBrains Mono",Consolas,monospace}
.start{position:relative;min-height:100vh;overflow:hidden;background:linear-gradient(180deg,rgba(0,0,0,.8),rgba(0,0,0,.92))}
.bg-grid{position:absolute;inset:-44px;z-index:0;pointer-events:none;opacity:.55;
  background-image:linear-gradient(rgba(255,255,255,.05) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.05) 1px,transparent 1px);
  background-size:44px 44px;
  -webkit-mask-image:linear-gradient(180deg,#000 0%,transparent 72%);
  mask-image:linear-gradient(180deg,#000 0%,transparent 72%);
  animation:gridDrift 26s linear infinite}
@keyframes gridDrift{to{transform:translate3d(44px,44px,0)}}
.bg-glow{position:absolute;z-index:0;right:-150px;top:-190px;width:540px;height:540px;border-radius:50%;pointer-events:none;
  background:radial-gradient(circle,color-mix(in srgb,var(--acid) 26%,transparent) 0%,transparent 62%);
  filter:blur(12px);animation:glowPulse 9s ease-in-out infinite alternate}
@keyframes glowPulse{from{opacity:.45;transform:scale(.92)}to{opacity:.9;transform:scale(1.06)}}
.start-inner{position:relative;z-index:1;width:min(1080px,100%);margin:0 auto;padding:18px 28px 42px;display:flex;flex-direction:column;gap:22px}
.topline{display:flex;align-items:center;gap:10px;font-size:9px;text-transform:uppercase;letter-spacing:1.6px;color:#7c7c72}
.tl-tag{display:inline-flex;align-items:center;gap:6px;border:1px solid rgba(255,255,255,.12);padding:3px 8px;border-radius:2px;background:rgba(0,0,0,.5);white-space:nowrap}
.tl-tag b{color:var(--acid);font-weight:700;letter-spacing:0}
.tl-tag.dim{color:#585850}
.tl-line{flex:1;height:1px;background:rgba(255,255,255,.08)}
.tl-clock{font-size:11px;color:#d6d6cc;letter-spacing:.5px;white-space:nowrap}
.tl-clock i{font-style:normal;font-size:8px;color:#585850;margin-left:4px;letter-spacing:1.2px}
.hero{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(220px,.85fr);gap:22px;align-items:start;padding-top:6px}
.kicker{font-size:9px;text-transform:uppercase;letter-spacing:2px;color:var(--acid);margin-bottom:11px}
.copy h1{font-family:"Bahnschrift","Segoe UI Variable Display","Segoe UI",system-ui,sans-serif;font-size:clamp(34px,4.6vw,56px);line-height:.98;letter-spacing:-1.6px;font-weight:600;margin:0 0 14px;color:#f4f4ee}
.copy h1 .acid{color:var(--acid)}
.copy h1 em{font-style:normal;color:transparent;-webkit-text-stroke:1px rgba(255,255,255,.5)}
.lead{margin:0 0 18px;max-width:52ch;font-size:11.5px;line-height:1.65;color:#9a9a90}
.search{display:flex;align-items:center;gap:10px;height:48px;padding:0 6px 0 14px;background:rgba(0,0,0,.74);border:1px solid rgba(255,255,255,.16);border-radius:3px;transition:border-color .15s,box-shadow .15s;backdrop-filter:blur(8px)}
.search:focus-within{border-color:var(--acid);box-shadow:0 0 36px -12px var(--acid)}
.search .pr{color:var(--acid);font-size:15px}
.search input{flex:1;min-width:0;background:transparent;border:none;outline:none;font:12.5px ui-monospace,"Cascadia Code",Consolas,monospace;color:#fff;letter-spacing:.2px}
.search input::placeholder{color:#5c5c54}
.search button{display:inline-flex;align-items:center;gap:7px;border:none;border-radius:2px;padding:9px 14px;background:var(--acid);color:#000;font:700 10px ui-monospace,Consolas,monospace;text-transform:uppercase;letter-spacing:1.2px;cursor:pointer;transition:filter .12s,box-shadow .12s}
.search button:hover{filter:brightness(1.08);box-shadow:0 0 26px -8px var(--acid)}
.search button kbd{font:inherit;font-size:10px;opacity:.65}
.quick-q{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:10px;font-size:9px;text-transform:uppercase;letter-spacing:1.2px;color:#585850}
.quick-q button{background:transparent;border:1px solid rgba(255,255,255,.12);color:#a9a9a0;border-radius:2px;padding:3px 7px;font:9px ui-monospace,Consolas,monospace;text-transform:uppercase;letter-spacing:.8px;cursor:pointer;transition:.12s}
.quick-q button:hover{color:var(--acid);border-color:var(--acid)}
.stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));margin-top:20px;border-top:1px solid rgba(255,255,255,.09);border-bottom:1px solid rgba(255,255,255,.09)}
.stats div{padding:10px 12px 10px 0;border-right:1px solid rgba(255,255,255,.07);display:flex;flex-direction:column;gap:2px}
.stats div:last-child{border-right:none}
.stats div + div{padding-left:12px}
.stats b{font-family:"Bahnschrift","Segoe UI",sans-serif;font-size:21px;font-weight:600;letter-spacing:-.5px;color:#f4f4ee}
.stats span{font-size:8px;text-transform:uppercase;letter-spacing:1.3px;color:#5f5f57}
.side{border:1px solid rgba(255,255,255,.11);background:rgba(0,0,0,.62);border-radius:3px;backdrop-filter:blur(10px);overflow:hidden}
.side-head{display:flex;justify-content:space-between;align-items:center;padding:9px 11px;border-bottom:1px solid rgba(255,255,255,.08);font-size:9px;text-transform:uppercase;letter-spacing:1.4px;color:#8a8a80}
.side-head span::first-letter{color:var(--acid)}
.side-head button{background:transparent;border:1px solid rgba(255,255,255,.13);color:#cfcfc5;border-radius:2px;padding:3px 8px;font:8.5px ui-monospace,Consolas,monospace;text-transform:uppercase;letter-spacing:1px;cursor:pointer}
.side-head button:hover{color:var(--acid);border-color:var(--acid)}
.feats{display:flex;flex-direction:column}
.feat{display:flex;align-items:center;gap:10px;padding:8px 11px;background:transparent;border:none;border-bottom:1px solid rgba(255,255,255,.06);color:#e6e6dc;text-align:left;cursor:pointer;transition:background .12s,padding .12s}
.feat:last-child{border-bottom:none}
.feat:hover{background:rgba(255,255,255,.045);padding-left:15px}
.feat-num{font-size:8.5px;color:#4f4f47;letter-spacing:.5px;width:18px;flex:0 0 auto}
.feat-sw{width:22px;height:22px;border-radius:2px;flex:0 0 auto;background:linear-gradient(135deg,var(--c1),var(--c2));position:relative;overflow:hidden}
.feat-sw::after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(0,0,0,.2) 0 1px,transparent 1px 3px)}
.feat-body{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
.feat-body b{font-size:11px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.feat-body span{font-size:8px;text-transform:uppercase;letter-spacing:1px;color:#5f5f57}
.feat-arrow{color:#3f3f38;font-size:11px;transition:color .12s,transform .12s}
.feat:hover .feat-arrow{color:var(--acid);transform:translateX(2px)}
.nodes{display:flex;flex-direction:column;gap:12px}
.sec-head{display:flex;align-items:center;gap:12px;font-size:9px;text-transform:uppercase;letter-spacing:1.8px;color:#8a8a80}
.sec-line{flex:1;height:1px;background:rgba(255,255,255,.08)}
.sec-meta{color:#4f4f47;letter-spacing:1.2px}
.tiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
.tile{position:relative;display:flex;flex-direction:column;align-items:flex-start;gap:2px;padding:11px 12px 10px;min-height:112px;background:rgba(4,4,4,.72);border:1px solid rgba(255,255,255,.1);border-radius:3px;color:#e6e6dc;cursor:pointer;text-align:left;transition:transform .14s,border-color .14s,background .14s;backdrop-filter:blur(8px);animation:rise .45s cubic-bezier(.2,.7,.2,1) both;animation-delay:calc(var(--i) * 28ms + 80ms)}
@keyframes rise{from{transform:translateY(10px)}to{transform:none}}
.tile:hover{transform:translateY(-2px);border-color:var(--acid);background:rgba(8,8,4,.86)}
.tile-top{display:flex;justify-content:space-between;align-items:center;width:100%;margin-bottom:auto}
.tile-num{font-size:8.5px;color:#4f4f47;letter-spacing:1px}
.tile-dot{width:18px;height:18px;border-radius:2px;background:linear-gradient(135deg,var(--c1),var(--c2));box-shadow:inset 0 0 0 1px rgba(255,255,255,.14)}
.site-ico{position:relative;display:inline-grid;place-items:center;overflow:hidden;flex:0 0 auto}
.site-ico>b{position:relative;z-index:0;font:700 9px/1 ui-monospace,Consolas,monospace;color:#000}
.site-ico>img{position:absolute;inset:0;z-index:1;width:100%;height:100%;object-fit:contain;border-radius:inherit}
.tile-dot>b{font-size:8px}
.tile-custom{font-style:normal;font-size:7px;text-transform:uppercase;letter-spacing:.7px;color:var(--acid);border:1px solid rgba(200,255,46,.35);border-radius:2px;padding:0 3px;vertical-align:2px;margin-left:3px}
.quick-add{color:#000!important;border-color:var(--acid)!important;background:var(--acid)!important;font-weight:700}
.tile-name{font-family:"Bahnschrift","Segoe UI",sans-serif;font-size:14px;font-weight:600;letter-spacing:-.2px;color:#f4f4ee;margin-top:14px}
.tile-host{font-size:8px;color:#5c5c54;letter-spacing:.3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.tile-go{font-size:8px;text-transform:uppercase;letter-spacing:1.2px;color:#4f4f47;margin-top:6px;transition:color .12s}
.tile:hover .tile-go{color:var(--acid)}
.start.reduce .bg-grid,.start.reduce .bg-glow,.start.reduce .tile{animation:none!important}
@media (max-width: 600px){
  .start-inner{padding:14px 16px 30px}
  .hero{grid-template-columns:1fr;gap:18px}
  .tiles{grid-template-columns:repeat(2,minmax(0,1fr))}
  .stats{grid-template-columns:repeat(2,minmax(0,1fr))}
  .stats div:nth-child(2){border-right:none}
  .stats div:nth-child(3){padding-left:0}
}
@media (max-width:420px){.tiles{grid-template-columns:1fr}}
</style>`;
}

function bindStartPage() {
  const doc = frame.contentDocument;
  const input = doc.getElementById('startInput');
  doc.getElementById('startForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = input?.value || '';
    if (q.trim()) handleOmniboxSubmit(q);
  });
  doc.querySelectorAll('[data-site]').forEach((b) => b.addEventListener('click', () => openSite(b.dataset.site)));
  doc.querySelectorAll('[data-q]').forEach((b) => b.addEventListener('click', () => {
    if (input) input.value = b.dataset.q;
    handleOmniboxSubmit(b.dataset.q);
  }));
  doc.querySelectorAll('[data-theme]').forEach((b) => b.addEventListener('click', () => {
    const item = state.catalog?.items.find((i) => i.id === b.dataset.theme);
    if (item) openDetail(item);
  }));
  doc.querySelectorAll('[data-addsite]').forEach((b) => b.addEventListener('click', () => openAddSite(b.dataset.addsite || '')));
  doc.querySelector('[data-openstore]')?.addEventListener('click', () => {
    state.store = { kind: 'all', section: 'all', q: '' };
    $('#storeSearch').value = '';
    setPanel('loja');
    renderStorePanel();
  });
  if (input) setTimeout(() => input.focus({ preventScroll: true }), 60);
}

const PAGES = {
  'discord.com': pageDiscord,
  'youtube.com': pageYouTube,
  'chatgpt.com': pageChatgpt,
  'chat.deepseek.com': pageChatgpt,
  'github.com': pageGithub,
  'pinterest.com': pagePinterest,
  'instagram.com': pageInstagram,
  'web.whatsapp.com': pageWhatsApp,
  'whatsapp.com': pageWhatsApp,
  'tiktok.com': pageTikTok,
  'telegram.org': pageTelegram,
  'telegram.me': pageTelegram,
  'saladofuturo.educacao.sp.gov.br': pageSala,
};

function findSite(host) {
  const clean = host.toLowerCase().replace(/^www\./, '');
  if (PAGES[clean]) return { site: clean, render: PAGES[clean] };
  for (const site of Object.keys(PAGES)) if (clean.endsWith('.' + site)) return { site, render: PAGES[site] };
  return { site: 'exemplo.com', render: pageDefault };
}

function parseInputUrl(raw) {
  let s = (raw || '').trim();
  if (!s) return null;
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) s = 'https://' + s;
  try {
    const u = new URL(s);
    return { href: u.href, host: u.hostname.replace(/^www\./, ''), isMockable: true };
  } catch { return null; }
}

/* =====================================================================
   Aplicação de tema no iframe
   ===================================================================== */

function currentThemeForUrl(href) {
  if (state.siteThemeId === 'none' || !state.catalog) return null;
  const siteThemes = state.catalog.items.filter((i) => i.kind === 'site-theme' && i.code);
  let item = null;
  if (state.siteThemeId !== 'auto') {
    item = siteThemes.find((i) => i.id === state.siteThemeId) || null;
  } else {
    item = siteThemes.find((i) => matchesUrl(i.code, href)) || null;
  }
  if (!item) return null;
  const compiled = compileForUrl(item.code, href, {});
  return compiled.matched && compiled.css.trim() ? { item, css: compiled.css } : null;
}

function discordSkinCss(item) {
  const [a, b] = item.accents || ['#5865f2', '#a855f7'];
  return `
:root { --background-primary: rgba(10,10,22,.42) !important; --background-secondary: rgba(10,10,22,.55) !important; --background-tertiary: rgba(8,8,18,.72) !important; --brand-500: ${a} !important; }
.visual-refresh.theme-dark { background: radial-gradient(90% 80% at 85% 10%, ${a}66, transparent 60%), radial-gradient(80% 70% at 10% 100%, ${b}55, transparent 55%) !important; }
.d-msg p { color: #f1f1ff; }
.d-home { background: ${a} !important; }`;
}

function composePage() {
  const focus = state.focus;
  if (state.url === NEWTAB) {
    injectDocument(pageStart(), '', state.cursor, state.wallpaper.overlay, state.wallpaper.blur, '');
    bindStartPage();
    state.focus = null;
    activeTab().title = 'Nova guia';
    activeTab().url = NEWTAB;
    const inp = $('#urlInput');
    if (inp) inp.value = '';
    $('#pageNotice').textContent = '';
    updateNavButtons();
    updateSummary(null, { host: 'Nova guia' }, 'start');
    return;
  }
  const parsed = parseInputUrl(state.url) || parseInputUrl('https://exemplo.com/');
  const { site, render } = findSite(parsed.host);
  const html = render(parsed.host);
  const theme = currentThemeForUrl(parsed.href);

  const themeCss = theme?.css || '';
  if (focus && focus.kind === 'discord-skin') {
    const base = findSite('discord.com');
    const discordMock = base.render('discord.com');
    injectDocument(discordMock, theme?.item?.id === focus.id ? theme.css : '', state.cursor, state.wallpaper.overlay, state.wallpaper.blur, discordSkinCss(focus));
    activeTab().title = 'Orbit · ' + focus.name;
    activeTab().url = 'https://discord.com/';
    state.url = 'https://discord.com/';
    const skInp = $('#urlInput'); if (skInp) skInp.value = 'https://discord.com/';
    $('#pageNotice').textContent = `Skin simulada: ${focus.name} · cores abstratas do pack VThemes`;
    updateNavButtons();
    return;
  }

  let extraCss = '';
  if (focus && ['wallpaper', 'live-wallpaper'].includes(focus.kind)) extraCss = accentCss(focus);
  injectDocument(html, themeCss, state.cursor, state.wallpaper.overlay, state.wallpaper.blur, extraCss);

  const parts = [];
  if (theme) parts.push(`Tema: ${theme.item.name}`);
  if (focus) parts.push(`Foco: ${focus.name}`);
  if (state.wallpaper.simulated) parts.push(`Wallpaper simulado: ${state.wallpaper.simulated.name}`);
  $('#pageNotice').textContent = parts.join(' · ');
  activeTab().title = findSiteInfo(parsed.host)?.label || siteNameFor(parsed.host);
  const mainInp = $('#urlInput'); if (mainInp) mainInp.value = state.url;
  updateNavButtons();
  updateSummary(theme, parsed, site);
}

function siteNameFor(host) {
  const s = allSites().find((x) => host === x.host || host.endsWith('.' + x.host));
  return s ? s.host : host;
}

function updateNavButtons() {
  const t = activeTab();
  $('#btnBack').disabled = !(t.hIndex > 0);
  $('#btnForward').disabled = !(t.hIndex < t.history.length - 1);
}

function injectDocument(bodyHtml, themeCss, cursorId, overlay, blur, extraCss) {
  const doc = frame.contentDocument || frame.contentWindow.document;
  const cursor = resolveCursor(cursorId);
  const cursorCss = cursor?.uri
    ? `*, *::before, *::after { cursor: url("${cursor.uri}") ${cursor.hx} ${cursor.hy}, auto !important; }`
    : '';
  const safe = (css) => String(css || '').replace(/<\/style/gi, '<\\/style');
  doc.open();
  doc.write(`<!doctype html><html><head><meta charset="utf-8"><style id="base">${BASE_CSS}${safe(extraCss)}</style><style id="theme">${safe(themeCss)}</style><style id="cursor">${safe(cursorCss)}</style></head><body>${bodyHtml}</body></html>`);
  doc.close();
}

/* =====================================================================
   Wallpaper / stage
   ===================================================================== */

function applyWallpaperLayer() {
  const wp = state.wallpaper;
  const el = $('#wallpaper');
  el.className = 'wallpaper mode-' + (wp.mode || 'cover');
  if (wp.simulated) {
    const [a, b] = wp.simulated.accents || ['#6366f1', '#a855f7'];
    el.style.backgroundImage = `radial-gradient(60% 70% at 22% 18%, ${a}cc, transparent 62%), radial-gradient(70% 80% at 82% 78%, ${b}bb, transparent 60%), linear-gradient(135deg, #0d0d1a, #16162b)`;
    el._asset = '';
  } else if (wp.asset) {
    const url = wallpaperUrl(wp.asset);
    el.style.backgroundImage = `url("${url}")`;
  } else {
    el.style.backgroundImage = '';
  }
  const root = document.documentElement;
  root.style.setProperty('--overlay', String((wp.overlay ?? 25) / 100));
  root.style.setProperty('--blur', `${wp.blur ?? 0}px`);
}

/* =====================================================================
   Painel da loja e ajustes
   ===================================================================== */

const KIND_CHIPS = [
  ['all', 'Tudo'],
  ['site-theme', 'Temas de site'],
  ['wallpaper', 'Wallpapers'],
  ['live-wallpaper', 'Rotativos'],
  ['discord-skin', 'Skins Discord'],
  ['cursor', 'Cursores'],
];

const SECTION_CHIPS = [
  ['all', 'Todas as seções'],
  ['principais', 'Principais'],
  ['loja', 'Loja'],
  ['rotativos', 'Rotativos'],
  ['cursors-principais', 'Cursores principais'],
  ['cursors-loja', 'Cursores loja'],
];

function downloadFile(name, content) {
  const url = URL.createObjectURL(new Blob([content], { type: 'text/css;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove('show'), 2300);
}

function applyCatalogItem(item) {
  state.focus = item;
  if (item.kind === 'site-theme') {
    state.siteThemeId = item.id;
    const host = (item.domains || []).find((d) => /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(d));
    if (host) navigate('https://' + host + '/');
    else if (item.code) {
      const blocks = parseBlocks(item.code);
      const cond = blocks.flatMap((b) => b.conditions).find((c) => /domain|url-prefix/.test(c));
      const m = cond?.match(/\(["']?([^"')]+)["']?\)/);
      if (m) navigate(m[1].startsWith('http') ? m[1] : 'https://' + m[1] + '/');
    }
    if (item.urlOnly) toast('Tema por URL — abra a origem para instalar na extensão.');
    else toast(`"${item.name}" aplicado no simulador.`);
  } else if (item.kind === 'wallpaper' || item.kind === 'live-wallpaper') {
    state.wallpaper.simulated = item;
    state.wallpaper.mode = item.kind === 'live-wallpaper' ? 'parallax' : 'kenburns';
    toast(`Prévia abstrata de "${item.name}". O asset original está no VThemes.`);
  } else if (item.kind === 'cursor') {
    const map = { anime: 'neon', cartoons: 'paw', games: 'crt', black: 'crt', white: 'dot', colored: 'pixel', animated: 'neon', static: 'dot' };
    state.cursor = map[item.tag] || 'neon';
    toast(`Cursor simulado: ${CURSORS.find((c) => c.id === state.cursor)?.name}. Pack original no VThemes.`);
  } else if (item.kind === 'discord-skin') {
    if (state.url !== 'https://discord.com/') navigate('https://discord.com/');
    toast(`Skin simulada: "${item.name}" (cores do pack, asset original no VThemes).`);
  }
  saveState();
  closeDetail();
  renderAll();
}

function clearFocus() {
  state.focus = null;
  if (state.wallpaper.simulated) {
    state.wallpaper.simulated = null;
    state.wallpaper.asset = state.wallpaper.asset || 'Videos/Fallen_Angel_Girl.webp';
    state.wallpaper.mode = 'kenburns';
  }
  saveState();
  renderAll();
}

const STORE_KIND_ORDER = ['site-theme', 'wallpaper', 'live-wallpaper', 'discord-skin', 'cursor'];
const STORE_KIND_LABEL = {
  'site-theme': 'Sites',
  'wallpaper': 'Wallpapers',
  'live-wallpaper': 'Rotativos',
  'discord-skin': 'Skins Discord',
  'cursor': 'Cursores',
};

function storeCard(item, index, focused) {
  const card = document.createElement('article');
  card.className = 'store-card' + (focused ? ' focused' : '');
  const thumb = document.createElement('div');
  thumb.className = 'store-thumb';
  thumb.dataset.idx = String(index + 1).padStart(3, '0');
  thumb.style.setProperty('--c1', item.accents?.[0] || '#6366f1');
  thumb.style.setProperty('--c2', item.accents?.[1] || '#a855f7');
  if (item.kind === 'site-theme') {
    const siteHost = themeHostFor(item);
    if (siteHost) {
      thumb.classList.add('has-ico');
      thumb.append(makeIconEl('store-ico', { host: siteHost, letter: item.name, c1: item.accents?.[0] || '#6366f1', c2: item.accents?.[1] || '#a855f7' }));
    }
  }

  const info = document.createElement('div');
  info.className = 'store-info';
  const name = document.createElement('div');
  name.className = 'store-name';
  name.textContent = item.name;
  name.title = 'Ver detalhes';
  name.addEventListener('click', () => openDetail(item));
  const meta = document.createElement('div');
  meta.className = 'store-meta';
  meta.textContent = [item.kindLabel, item.section, (item.tags || [])[0]].filter(Boolean).join(' · ');

  const actions = document.createElement('div');
  actions.className = 'store-actions';
  if (item.kind === 'site-theme' && !item.urlOnly && item.code) {
    const apply = document.createElement('button');
    apply.className = 'btn small' + (focused ? ' focused' : ' primary');
    apply.textContent = focused ? 'aplicado' : 'aplicar';
    apply.title = 'Aplicar no simulador';
    apply.addEventListener('click', () => applyCatalogItem(item));
    const dl = document.createElement('button');
    dl.className = 'btn small ghost';
    dl.textContent = 'baixar';
    dl.title = 'Baixar .user.css';
    dl.addEventListener('click', () => downloadFile(item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.user.css', item.code));
    actions.append(apply, dl);
  } else {
    const sim = document.createElement('button');
    sim.className = 'btn small' + (focused ? ' focused' : ' primary');
    sim.textContent = 'simular';
    sim.title = 'Simular no deck';
    sim.addEventListener('click', () => applyCatalogItem(item));
    const link = document.createElement('a');
    link.className = 'btn small ghost';
    link.href = item.source === 'vsthemes' ? item.sourceUrl : `https://github.com/leeszo/Stylus-Themes-Websites/blob/main/${encodeURI(item.sourceUrl)}`;
    link.target = '_blank'; link.rel = 'noopener';
    link.textContent = item.source === 'vsthemes' ? 'vthemes' : 'origem';
    link.title = 'Abrir origem';
    actions.append(sim, link);
  }

  thumb.title = 'Ver detalhes';
  thumb.addEventListener('click', () => openDetail(item));
  info.append(name, meta, actions);
  card.append(thumb, info);
  return card;
}

function renderSiteSpotlight() {
  const box = $('#siteSpotlight');
  if (!box) return;
  const q = state.store.q.trim();
  const show = state.store.kind === 'all' && state.store.section === 'all' && !q;
  box.classList.toggle('hidden', !show);
  if (!show) { box.innerHTML = ''; return; }
  const sites = state.catalog.items.filter((i) => i.kind === 'site-theme');
  box.innerHTML = '';
  const head = document.createElement('div');
  head.className = 'spot-head';
  head.innerHTML = `<span>// sites em destaque</span><span>${sites.length} temas</span>`;
  const grid = document.createElement('div');
  grid.className = 'spot-grid';
  for (const item of sites) {
    const host = themeHostFor(item);
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'spot';
    b.title = `${item.name}${host ? ' · ' + host : ''}`;
    const dot = makeIconEl('spot-dot', { host, letter: item.name, c1: item.accents?.[0] || '#6366f1', c2: item.accents?.[1] || '#a855f7' });
    const body = document.createElement('span');
    body.className = 'spot-body';
    const nm = document.createElement('b');
    nm.textContent = item.name;
    const hs = document.createElement('span');
    hs.textContent = host || item.kindLabel;
    body.append(nm, hs);
    b.append(dot, body);
    b.addEventListener('click', () => openDetail(item));
    grid.append(b);
  }
  box.append(head, grid);
}

function renderStorePanel() {
  if (!state.catalog) return;
  const chipBox = $('#kindChips');
  chipBox.innerHTML = '';
  for (const [kind, label] of KIND_CHIPS) {
    const count = kind === 'all' ? state.catalog.items.length : state.catalog.items.filter((i) => i.kind === kind).length;
    const b = document.createElement('button');
    b.className = 'chip' + (state.store.kind === kind ? ' active' : '');
    b.textContent = `${label} (${count})`;
    b.addEventListener('click', () => { state.store.kind = kind; renderStorePanel(); });
    chipBox.append(b);
  }
  const secBox = $('#sectionChips');
  secBox.innerHTML = '';
  for (const [sec, label] of SECTION_CHIPS) {
    const b = document.createElement('button');
    b.className = 'chip' + (state.store.section === sec ? ' active' : '');
    b.textContent = label;
    b.addEventListener('click', () => { state.store.section = sec; renderStorePanel(); });
    secBox.append(b);
  }

  const q = state.store.q.toLowerCase();
  const items = state.catalog.items.filter((i) => {
    if (state.store.kind !== 'all' && i.kind !== state.store.kind) return false;
    if (state.store.section !== 'all' && i.section !== state.store.section) return false;
    if (!q) return true;
    return `${i.name} ${i.kindLabel} ${i.section} ${(i.tags || []).join(' ')} ${(i.domains || []).join(' ')}`.toLowerCase().includes(q);
  });

  renderSiteSpotlight();

  const list = $('#storeList');
  list.innerHTML = '';
  if (!items.length) {
    list.innerHTML = '<div class="hint" style="padding:18px;text-align:center">Nada encontrado com esse filtro.</div>';
    return;
  }

  const groups = [];
  if (state.store.kind === 'all' && !q) {
    for (const kind of STORE_KIND_ORDER) {
      const subset = items.filter((i) => i.kind === kind);
      if (subset.length) groups.push([kind, subset]);
    }
  } else {
    groups.push([null, items]);
  }

  const isFocused = (i) => state.focus?.id === i.id || (i.kind === 'site-theme' && state.siteThemeId === i.id);
  const frag = document.createDocumentFragment();
  let index = 0;
  for (const [kind, subset] of groups) {
    if (kind) {
      const gh = document.createElement('div');
      gh.className = 'store-group-head';
      gh.innerHTML = `<span>${STORE_KIND_LABEL[kind] || kind}</span><i></i><em>${subset.length}</em>`;
      frag.append(gh);
    }
    for (const item of subset) {
      frag.append(storeCard(item, index, isFocused(item)));
      index++;
    }
  }
  list.append(frag);
}

function populateSettings() {
  const siteSel = $('#siteSelect');
  siteSel.innerHTML = '';
  siteSel.append(new Option('Nova guia (página inicial)', NEWTAB));
  for (const s of allSites()) {
    const o = document.createElement('option');
    o.value = 'https://' + s.host + '/';
    o.textContent = s.label + ' (' + s.host + ')' + (s.custom ? ' · custom' : '');
    siteSel.append(o);
  }
  if (!siteSel.dataset.bound) {
    siteSel.dataset.bound = '1';
    siteSel.addEventListener('change', () => { navigate(siteSel.value); state.focus = state.focus?.kind === 'discord-skin' ? null : state.focus; saveState(); renderAll(); });
  }

  const customBox = $('#customSitesBox');
  if (customBox) {
    customBox.innerHTML = '';
    const customs = state.customSites || [];
    if (!customs.length) {
      const e = document.createElement('div');
      e.className = 'fav-empty';
      e.textContent = 'Nenhum site personalizado ainda. Use o botão abaixo ou "＋ add url / add website" na busca.';
      customBox.append(e);
    }
    for (const s of customs) {
      const row = document.createElement('div'); row.className = 'fav-row';
      const ico = makeIconEl('fav-ico', { host: s.host, letter: s.icon || s.label, c1: s.c1, c2: s.c2 });
      const main = document.createElement('button'); main.className = 'fav-main'; main.type = 'button';
      const b = document.createElement('b'); b.textContent = s.label || s.host;
      const sp = document.createElement('span'); sp.textContent = s.host + ' · tema automático';
      main.append(b, sp);
      main.title = 'Abrir site';
      main.addEventListener('click', () => openSite(s.host));
      const del = document.createElement('button'); del.className = 'icon-btn'; del.textContent = '×'; del.title = 'Remover site personalizado';
      del.addEventListener('click', () => { removeCustomSite(s.host); toast(`Site "${s.label}" removido.`); renderAll(); });
      row.append(ico, main, del);
      customBox.append(row);
    }
  }

  const swBox = $('#accentSwatches');
  if (swBox) {
    swBox.innerHTML = '';
    for (const [id, label, c1, c2] of ACCENTS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'swatch' + (state.appearance.accent === id ? ' active' : '');
      b.title = label;
      b.style.setProperty('--c1', c1);
      b.style.setProperty('--c2', c2);
      b.addEventListener('click', () => {
        state.appearance.accent = id;
        saveState();
        applyAppearance();
        populateSettings();
        composePage();
      });
      swBox.append(b);
    }
  }
  const motion = $('#motionToggle');
  if (motion) motion.checked = !!state.appearance.reduceMotion;

  const layoutPicks = $('#layoutPicks');
  if (layoutPicks) {
    layoutPicks.innerHTML = '';
    for (const [id, label] of [['deck', 'Deck'], ['compact', 'Compacto'], ['focus', 'Foco']]) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'layout-pick' + (state.appearance.layout === id ? ' active' : '');
      b.textContent = label;
      b.title = 'Layout ' + label;
      b.addEventListener('click', () => {
        state.appearance.layout = id;
        saveState();
        applyAppearance();
        populateSettings();
        toast('Layout ' + label + ' aplicado.');
      });
      layoutPicks.append(b);
    }
  }

  document.querySelectorAll('.quick-site').forEach((b) => {
    b.classList.toggle('active', b.dataset.host === hostOf(state.url));
  });

  const themeSel = $('#siteThemeSelect');
  const prevTheme = state.siteThemeId;
  themeSel.innerHTML = '';
  if (state.url === NEWTAB) {
    themeSel.append(new Option('Escolha um site para aplicar um tema', 'auto'));
    themeSel.disabled = true;
  } else {
    themeSel.disabled = false;
    const opts = [['auto', 'Automático (primeiro tema que combina)'], ['none', 'Nenhum']];
    for (const i of state.catalog?.items.filter((x) => x.kind === 'site-theme') || []) opts.push([i.id, i.name + (i.urlOnly ? ' (via URL)' : '')]);
    for (const [v, label] of opts) {
      const o = document.createElement('option');
      o.value = v; o.textContent = label;
      themeSel.append(o);
    }
    themeSel.value = [...themeSel.options].some((o) => o.value === prevTheme) ? prevTheme : 'auto';
    if (themeSel.value !== prevTheme) state.siteThemeId = themeSel.value;
  }
  themeSel.onchange = () => { state.siteThemeId = themeSel.value; if (themeSel.value !== 'auto' && themeSel.value !== 'none') state.focus = state.catalog.items.find((i) => i.id === themeSel.value) || null; saveState(); renderAll(); };

  const wpSel = $('#wallpaperSelect');
  if (!wpSel.options.length) {
    wpSel.append(new Option('Nenhum (só o tema do site)', ''));
    for (const [rel, label] of WALLPAPER_ASSETS) wpSel.append(new Option(label, rel));
    wpSel.addEventListener('change', () => {
      state.wallpaper.asset = wpSel.value;
      state.wallpaper.simulated = null;
      state.focus = state.focus && ['wallpaper', 'live-wallpaper'].includes(state.focus.kind) ? null : state.focus;
      saveState(); renderAll();
    });
    $('#wallpaperMode').addEventListener('change', (e) => { state.wallpaper.mode = e.target.value; saveState(); applyWallpaperLayer(); });
    $('#overlayRange').addEventListener('input', (e) => { state.wallpaper.overlay = Number(e.target.value); $('#overlayVal').textContent = e.target.value + '%'; saveState(); applyWallpaperLayer(); });
    $('#blurRange').addEventListener('input', (e) => { state.wallpaper.blur = Number(e.target.value); $('#blurVal').textContent = e.target.value + 'px'; saveState(); applyWallpaperLayer(); });
    const curSel = $('#cursorSelect');
    for (const c of CURSORS) curSel.append(new Option(c.name, c.id));
    curSel.addEventListener('change', () => { state.cursor = curSel.value; saveState(); composePage(); updateSummary(currentThemeForUrl(state.url), parseInputUrl(state.url), ''); });
  }
  wpSel.value = state.wallpaper.asset || '';
  $('#wallpaperMode').value = state.wallpaper.mode || 'cover';
  $('#overlayRange').value = state.wallpaper.overlay ?? 25;
  $('#overlayVal').textContent = (state.wallpaper.overlay ?? 25) + '%';
  $('#blurRange').value = state.wallpaper.blur ?? 0;
  $('#blurVal').textContent = (state.wallpaper.blur ?? 0) + 'px';
  $('#cursorSelect').value = state.cursor;

  const active = $('#activeCatalogCard');
  if (state.focus) {
    active.textContent = `${state.focus.name} — ${state.focus.kindLabel} (${state.focus.source === 'vsthemes' ? 'VThemes, link externo' : 'repositório'})`;
  } else if (state.wallpaper.simulated) {
    active.textContent = `Wallpaper em foco: ${state.wallpaper.simulated.name}`;
  } else active.textContent = 'Nenhum item da loja em foco.';

  for (const s of $('#siteSelect').options) s.selected = s.value === state.url || (s.value.replace(/\/$/, '') === state.url.replace(/\/$/, ''));
}

function updateSummary(theme, parsed, site) {
  const focus = state.focus;
  const wall = state.wallpaper.simulated ? state.wallpaper.simulated.name + ' (simulado)' : (state.wallpaper.asset || 'nenhum');
  const cursor = CURSORS.find((c) => c.id === state.cursor)?.name || 'Padrão';
  const box = $('#summary');
  if (!box) return;
  box.innerHTML = '';
  const rows = [
    ['Site', parsed?.host || '-'],
    ['Template', site || '-'],
    ['Tema de site', theme ? theme.item.name : 'nenhum'],
    ['Wallpaper', wall],
    ['Cursor', cursor],
  ];
  if (focus && !['site-theme', 'wallpaper', 'live-wallpaper'].includes(focus.kind)) rows.push(['Foco da loja', `${focus.name} (${focus.kindLabel})`]);
  for (const [k, v] of rows) {
    const d = document.createElement('div');
    d.innerHTML = `<b>${k}:</b> `;
    d.append(document.createTextNode(v));
    box.append(d);
  }
}

function renderAll() {
  applyAppearance();
  applyWallpaperLayer();
  composePage();
  renderTabs();
  populateSettings();
  renderStorePanel();
  renderFavPanel();
  setPanel(state.panel || 'loja', { save: false });
}

/* ---------- modal de detalhe do tema ---------- */

const KIND_DESC = {
  'wallpaper': 'Wallpaper do catálogo VThemes. A prévia no simulador é abstrata (gradiente + asset local do repo); o arquivo original fica na página do VThemes.',
  'live-wallpaper': 'Wallpaper rotativo com interação do VThemes. O simulador ativa o modo parallax/zoom como prévia abstrata; o original fica na página do VThemes.',
  'discord-skin': 'Skin de Discord do catálogo VThemes. O simulador aplica uma prévia abstrata com as cores do pack na página do Discord; o original fica na página do VThemes.',
  'cursor': 'Pacote de cursor do VThemes. O simulador aplica um cursor SVG equivalente como prévia; o pack original fica na página do VThemes.',
  'site-theme': 'Tema UserCSS instalável: funciona na extensão e roda de verdade dentro do simulador.',
};

function openDetail(item) {
  const body = $('#modalBody');
  body.innerHTML = '';

  const hero = document.createElement('div');
  hero.className = 'modal-hero';
  hero.style.setProperty('--c1', item.accents?.[0] || '#6366f1');
  hero.style.setProperty('--c2', item.accents?.[1] || '#a855f7');
  const heroHost = themeHostFor(item);
  if (heroHost) {
    hero.classList.add('has-ico');
    hero.append(makeIconEl('modal-hero-ico', { host: heroHost, letter: item.name, c1: item.accents?.[0] || '#6366f1', c2: item.accents?.[1] || '#a855f7' }));
  }

  const title = document.createElement('h2');
  title.className = 'modal-title';
  title.textContent = item.name;

  const tags = document.createElement('div');
  tags.className = 'modal-tags';
  for (const t of [item.kindLabel, item.section, ...(item.tags || []), ...(item.domains || [])]) {
    const s = document.createElement('span'); s.textContent = t; tags.append(s);
  }

  const desc = document.createElement('p');
  desc.className = 'modal-desc';
  desc.textContent = item.description ? `${item.description} — ${KIND_DESC[item.kind] || ''}` : (KIND_DESC[item.kind] || '');

  const actions = document.createElement('div');
  actions.className = 'modal-actions';

  const applyBtn = document.createElement('button');
  applyBtn.className = 'btn primary';
  applyBtn.textContent = item.kind === 'site-theme' && !item.urlOnly ? 'Aplicar no simulador' : 'Simular';
  applyBtn.addEventListener('click', () => applyCatalogItem(item));
  actions.append(applyBtn);

  const saveBtn = document.createElement('button');
  saveBtn.className = 'btn';
  saveBtn.textContent = isFavTheme(item.id) ? '★ Salvo' : '☆ Salvar';
  saveBtn.title = 'Salvar na aba Favoritos';
  saveBtn.addEventListener('click', () => {
    const saved = toggleFavTheme(item.id);
    saveBtn.textContent = saved ? '★ Salvo' : '☆ Salvar';
  });
  actions.append(saveBtn);

  if (item.kind === 'site-theme' && !item.urlOnly && item.code) {
    const dl = document.createElement('button');
    dl.className = 'btn';
    dl.textContent = 'Baixar .user.css';
    dl.addEventListener('click', () => downloadFile(item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.user.css', item.code));
    actions.append(dl);
  }

  const link = document.createElement('a');
  link.className = 'btn ghost';
  link.target = '_blank'; link.rel = 'noopener';
  link.href = item.source === 'vsthemes'
    ? item.sourceUrl
    : (item.urlOnly ? item.sourceUrl : `https://github.com/leeszo/Stylus-Themes-Websites/blob/main/${encodeURI(item.sourceUrl)}`);
  link.textContent = item.source === 'vsthemes' ? 'Abrir no VThemes' : 'Ver origem';
  actions.append(link);

  body.append(hero, title, tags, desc, actions);

  if (item.kind === 'site-theme' && item.code) {
    const pre = document.createElement('pre');
    pre.className = 'modal-code';
    pre.textContent = item.code.length > 3500 ? item.code.slice(0, 3500) + '\n/* … */' : item.code;
    body.append(pre);
  }

  $('#detailModal').classList.remove('hidden');
}

function closeDetail() {
  $('#detailModal').classList.add('hidden');
}

/* =====================================================================
   Busca de sites/temas (omnibox), favoritos e painéis
   ===================================================================== */

function setPanel(name, opts = {}) {
  state.panel = name;
  document.querySelectorAll('.panel-tabs button').forEach((x) => x.classList.toggle('active', x.dataset.panel === name));
  for (const p of ['loja', 'ajustes', 'favoritos']) {
    const el = $('#panel-' + p);
    if (el) el.classList.toggle('hidden', p !== name);
  }
  const meta = {
    loja: ['01', 'Loja', '// terminal de temas'],
    favoritos: ['02', 'Favoritos', '// atalhos salvos'],
    ajustes: ['03', 'Ajustes', '// aparência e simulação'],
  }[name] || ['01', 'Loja', '// terminal de temas'];
  const idxEl = $('#panelIndex');
  if (idxEl) idxEl.textContent = meta[0];
  const titleEl = $('#panelTitle');
  if (titleEl) titleEl.textContent = meta[1];
  const kickerEl = $('#panelKicker');
  if (kickerEl) kickerEl.textContent = meta[2];
  const metaEl = $('#panelMeta');
  if (metaEl) metaEl.textContent = panelMeta(name);
  if (opts.save !== false) saveState();
}

function panelMeta(name) {
  if (name === 'loja') return `${state.catalog?.items.length || 0} itens`;
  if (name === 'favoritos') return `${state.favorites.sites.length + state.favorites.themes.length} salvos`;
  return 'local';
}

function openSite(host) {
  navigate('https://' + host.replace(/^www\./, '') + '/');
  state.focus = state.focus?.kind === 'discord-skin' ? null : state.focus;
  saveState();
  renderAll();
  hideSuggest();
}

function looksLikeUrl(q) {
  return /^[a-z][a-z0-9+.-]*:\/\//i.test(q) || /^[\w-]+(\.[\w-]+)+(:\d+)?(\/.*)?$/i.test(q) || /^\d{1,3}(\.\d{1,3}){3}(:\d+)?(\/.*)?$/.test(q);
}

function searchCatalog(q) {
  const tokens = String(q || '').toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (!tokens.length || !state.catalog) return [];
  return state.catalog.items.filter((i) => {
    const hay = `${i.name} ${i.kindLabel} ${i.section} ${(i.tags || []).join(' ')} ${(i.domains || []).join(' ')} ${i.source || ''}`.toLowerCase();
    return tokens.every((t) => hay.includes(t));
  });
}

function handleOmniboxSubmit(raw) {
  const q = (raw || '').trim();
  if (!q) return;
  hideSuggest();

  if (looksLikeUrl(q)) {
    const parsed = parseInputUrl(q);
    if (parsed) {
      navigate(parsed.href);
      state.focus = state.focus?.kind === 'discord-skin' ? null : state.focus;
      saveState();
      renderAll();
      return;
    }
  }

  const addCmd = /^(?:add|adicionar|novo)\s+(?:(?:url|site|website)\s+)?(.+)$/i.exec(q);
  if (addCmd && /[.\/]/.test(addCmd[1])) { openAddSite(addCmd[1]); return; }

  const ql = q.toLowerCase();
  const site = allSites().find((s) => s.label.toLowerCase() === ql || s.host === ql)
    || allSites().find((s) => s.label.toLowerCase().includes(ql) || s.host.includes(ql));
  if (site) { openSite(site.host); return; }

  const results = searchCatalog(q);
  if (results.length) {
    const best = results.find((i) => i.kind === 'site-theme') || results[0];
    $('#urlInput').value = state.url === NEWTAB ? '' : state.url;
    $('#urlInput').blur();
    openDetail(best);
    return;
  }

  toast(`Nada encontrado para "${q}".`);
}

let suggestItems = [];
let suggestIndex = -1;

function buildSuggestions(q) {
  const query = q.trim().toLowerCase();
  const out = [];
  if (query && looksLikeUrl(q.trim())) {
    out.push({ kind: 'url', label: q.trim(), sub: 'Abrir endereço', icon: '↗', host: normalizeHost(q.trim()), c1: '#22c55e', c2: '#0ea5e9', url: q.trim() });
  }
  const sites = allSites().filter((s) => !query || `${s.label} ${s.host}`.toLowerCase().includes(query)).slice(0, query ? 5 : 5);
  for (const s of sites) out.push({ kind: 'site', label: s.label, sub: s.host, icon: s.icon, host: s.host, c1: s.c1, c2: s.c2 });
  if (query) {
    for (const i of searchCatalog(q).slice(0, 8)) {
      const host = themeHostFor(i);
      out.push({
        kind: 'theme', label: i.name,
        sub: `${i.kindLabel} · ${i.source === 'vsthemes' ? 'VThemes' : 'repositório'}`,
        icon: (i.name.trim()[0] || '?').toUpperCase(),
        host,
        c1: i.accents?.[0] || '#6366f1', c2: i.accents?.[1] || '#a855f7',
        item: i,
      });
    }
  }
  const raw = q.trim();
  const addItem = {
    kind: 'add',
    label: raw && looksLikeUrl(raw) ? `Adicionar site ${raw}` : 'Add URL / Add website',
    sub: raw && looksLikeUrl(raw) ? 'salvar como site personalizado e aplicar tema' : 'cadastrar site personalizado com ícone e tema',
    icon: '＋', host: '', c1: '#c8ff2e', c2: '#3df5ff',
    url: raw && looksLikeUrl(raw) ? raw : '',
  };
  if (query && /^(add|adicionar|novo|nova|site|website|url)/.test(query)) out.unshift(addItem);
  else out.push(addItem);
  return out;
}

function renderSuggest() {
  const box = $('#urlSuggest');
  const q = $('#urlInput').value;
  const list = buildSuggestions(q);
  suggestItems = list;
  suggestIndex = -1;
  box.innerHTML = '';
  if (!list.length) { box.classList.add('hidden'); return; }
  const labels = { url: 'Endereço', site: q.trim() ? 'Sites' : 'Sites populares', theme: 'Temas e itens da loja', add: 'Add URL / Add website' };
  let last = '';
  list.forEach((s, idx) => {
    if (s.kind !== last) {
      const g = document.createElement('div');
      g.className = 'suggest-group';
      g.textContent = labels[s.kind];
      box.append(g);
      last = s.kind;
    }
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'suggest-item' + (s.kind === 'add' ? ' suggest-add' : '');
    b.dataset.idx = String(idx);
    const ico = makeIconEl('s-ico', { host: s.host || '', letter: s.icon || s.label, c1: s.c1, c2: s.c2 });
    const main = document.createElement('span'); main.className = 's-main'; main.textContent = s.label;
    const sub = document.createElement('span'); sub.className = 's-sub'; sub.textContent = s.sub;
    b.append(ico, main, sub);
    b.addEventListener('mousedown', (e) => { e.preventDefault(); pickSuggestion(s); });
    box.append(b);
  });
  box.classList.remove('hidden');
}

function hideSuggest() {
  const box = $('#urlSuggest');
  if (box) box.classList.add('hidden');
  suggestIndex = -1;
}

function pickSuggestion(s) {
  if (!s) return;
  hideSuggest();
  if (s.kind === 'add') { openAddSite(s.url || ''); return; }
  if (s.kind === 'url') {
    const parsed = parseInputUrl(s.url);
    if (parsed) { navigate(parsed.href); state.focus = state.focus?.kind === 'discord-skin' ? null : state.focus; saveState(); renderAll(); }
    return;
  }
  if (s.kind === 'site') { openSite(s.host); return; }
  if (s.kind === 'add') { openAddSite(s.url || ''); return; }
  const input = $('#urlInput');
  input.value = state.url === NEWTAB ? '' : state.url;
  input.blur();
  openDetail(s.item);
}

function moveSuggest(delta) {
  const box = $('#urlSuggest');
  const nodes = [...box.querySelectorAll('.suggest-item')];
  if (!nodes.length) return;
  suggestIndex = (suggestIndex + delta + nodes.length) % nodes.length;
  nodes.forEach((n, i) => n.classList.toggle('active', i === suggestIndex));
  nodes[suggestIndex].scrollIntoView({ block: 'nearest' });
}

function isFavSite(url) { return state.favorites.sites.some((s) => s.url === url); }
function isFavTheme(id) { return state.favorites.themes.includes(id); }

function toggleFavSite(url) {
  if (!url || url === NEWTAB) { toast('Abra um site para favoritar.'); return; }
  const list = state.favorites.sites;
  const i = list.findIndex((s) => s.url === url);
  if (i >= 0) { list.splice(i, 1); toast('Site removido dos favoritos.'); }
  else {
    const host = hostOf(url);
    const s = allSites().find((x) => x.host === host || host.endsWith('.' + x.host));
    list.push({ url, host, label: s ? s.label : host });
    toast('Site adicionado aos favoritos.');
  }
  saveState();
  renderAll();
}

function toggleFavTheme(id) {
  const list = state.favorites.themes;
  const i = list.indexOf(id);
  let saved;
  if (i >= 0) { list.splice(i, 1); saved = false; toast('Tema removido dos salvos.'); }
  else { list.push(id); saved = true; toast('Tema salvo em Favoritos.'); }
  saveState();
  renderAll();
  return saved;
}

/* ---------- add URL / add website ---------- */

function openAddSite(prefill = '') {
  const modal = $('#addSiteModal');
  if (!modal) return;
  closeDetail();
  $('#addSiteForm')?.reset();
  const urlInp = $('#addSiteUrl');
  if (urlInp) urlInp.value = String(prefill || '').trim();
  updateAddSiteHint();
  modal.classList.remove('hidden');
  setTimeout(() => { urlInp?.focus(); if (urlInp) urlInp.setSelectionRange(urlInp.value.length, urlInp.value.length); }, 30);
}

function closeAddSite() {
  $('#addSiteModal')?.classList.add('hidden');
}

function updateAddSiteHint() {
  const box = $('#addSiteThemeHint');
  if (!box) return;
  const raw = ($('#addSiteUrl')?.value || '').trim();
  const base = 'add-hint';
  if (!raw || !looksLikeUrl(raw)) {
    box.className = base;
    box.textContent = 'Digite o endereço de qualquer site. O ícone vem do favicon e a extensão aplica o tema CSS por domínio automaticamente.';
    return;
  }
  const parsed = parseInputUrl(raw);
  if (!parsed || !parsed.host || !parsed.host.includes('.')) {
    box.className = base + ' warn';
    box.textContent = 'URL inválida — use algo como exemplo.com ou https://meusite.com/pagina.';
    return;
  }
  const host = normalizeHost(parsed.host);
  const existing = allSites().find((s) => s.host === host);
  const theme = themeMatchingUrl(parsed.href);
  if (existing) {
    box.className = base + ' ok';
    box.textContent = `"${existing.label}" já está na lista (${existing.host}).${theme ? ` Tema do catálogo: ${theme.name}.` : ''}`;
    return;
  }
  if (theme) {
    box.className = base + ' ok';
    box.textContent = `Tema encontrado no catálogo: ${theme.name}. Ele será aplicado automaticamente pela extensão neste domínio.`;
    return;
  }
  box.className = base;
  box.textContent = `Novo site: ${host}. Ele entra no deck com favicon e a extensão cria um tema base ativo para o domínio.`;
}

function submitAddSite() {
  const raw = ($('#addSiteUrl')?.value || '').trim();
  const label = ($('#addSiteLabel')?.value || '').trim();
  if (!raw || !looksLikeUrl(raw)) { toast('Informe uma URL válida (ex.: exemplo.com).'); $('#addSiteUrl')?.focus(); return; }
  const added = addCustomSite(raw, label);
  if (!added) { toast('Não foi possível adicionar esse site.'); return; }
  const theme = themeMatchingUrl(added.href);
  closeAddSite();
  if (added.existed) toast(added.isDefault ? `"${added.site.label}" já é um site padrão — abrindo.` : `Site "${added.site.label}" atualizado.`);
  else toast(`Site "${added.site.label}" adicionado${theme ? ` · tema ${theme.name} encontrado` : ' com tema automático'}.`);
  renderAll();
  openSite(added.host);
}

function hostOf(url) {
  const p = parseInputUrl(url);
  return p ? p.host : '';
}

function renderFavPanel() {
  const url = state.url;
  const host = hostOf(url);
  const onStart = url === NEWTAB;
  $('#favCurrentHost').textContent = onStart ? 'Nova guia' : siteNameFor(host);
  $('#favCurrentUrl').textContent = onStart ? NEWTAB : url;
  const siteBtn = $('#favSiteBtn');
  const siteFaved = !onStart && isFavSite(url);
  siteBtn.textContent = siteFaved ? '★ Remover' : '☆ Favoritar';
  siteBtn.disabled = onStart;
  siteBtn.classList.toggle('primary', !siteFaved && !onStart);
  siteBtn.onclick = () => toggleFavSite(url);

  const star = $('#btnStar');
  if (star) {
    star.textContent = siteFaved ? '★' : '☆';
    star.classList.toggle('on', siteFaved);
    star.title = onStart ? 'Abra um site para favoritar' : (siteFaved ? 'Remover site dos favoritos' : 'Favoritar site atual');
    star.disabled = onStart;
  }

  const sitesBox = $('#favSites');
  sitesBox.innerHTML = '';
  if (!state.favorites.sites.length) {
    const e = document.createElement('div'); e.className = 'fav-empty';
    e.textContent = 'Nenhum site salvo ainda. Use a estrela ☆ na barra de endereço ou o botão acima.';
    sitesBox.append(e);
  }
  for (const s of state.favorites.sites) {
    const row = document.createElement('div'); row.className = 'fav-row';
    const info = findSiteInfo(s.host);
    const ico = makeIconEl('fav-ico', { host: s.host, letter: info?.icon || s.label || s.host || '?', c1: info?.c1, c2: info?.c2 });
    const main = document.createElement('button'); main.className = 'fav-main'; main.type = 'button';
    const b = document.createElement('b'); b.textContent = s.label || s.host;
    const sp = document.createElement('span'); sp.textContent = s.host;
    main.append(b, sp);
    main.addEventListener('click', () => openSite(s.host));
    const del = document.createElement('button'); del.className = 'icon-btn'; del.textContent = '×'; del.title = 'Remover';
    del.addEventListener('click', () => toggleFavSite(s.url));
    row.append(ico, main, del);
    sitesBox.append(row);
  }

  const themesBox = $('#favThemes');
  themesBox.innerHTML = '';
  const savedItems = state.favorites.themes.map((id) => state.catalog?.items.find((i) => i.id === id)).filter(Boolean);
  if (!savedItems.length) {
    const e = document.createElement('div'); e.className = 'fav-empty';
    e.textContent = 'Nenhum tema salvo. Clique em um card da loja e use "☆ Salvar" no detalhe.';
    themesBox.append(e);
  }
  for (const item of savedItems) {
    const row = document.createElement('div'); row.className = 'fav-row';
    const ico = themeIconEl(item, 'fav-ico');
    const main = document.createElement('button'); main.className = 'fav-main'; main.type = 'button';
    const b = document.createElement('b'); b.textContent = item.name;
    const sp = document.createElement('span'); sp.textContent = `${item.kindLabel} · ${item.source === 'vsthemes' ? 'VThemes' : 'repositório'}`;
    main.append(b, sp);
    main.addEventListener('click', () => openDetail(item));
    const apply = document.createElement('button'); apply.className = 'icon-btn'; apply.textContent = '▶'; apply.title = 'Aplicar / simular';
    apply.addEventListener('click', () => applyCatalogItem(item));
    const del = document.createElement('button'); del.className = 'icon-btn'; del.textContent = '×'; del.title = 'Remover';
    del.addEventListener('click', () => toggleFavTheme(item.id));
    row.append(ico, main, apply, del);
    themesBox.append(row);
  }
}

/* =====================================================================
   Eventos
   ===================================================================== */

function bindChrome() {
  const quick = $('#quickSites');
  for (const host of QUICK) {
    const info = findSiteInfo(host);
    const b = document.createElement('button');
    b.className = 'quick-site';
    b.type = 'button';
    b.dataset.host = host;
    b.title = `Abrir ${info?.label || host} · ${host}`;
    b.append(makeIconEl('quick-ico', { host, letter: info?.icon || host, c1: info?.c1, c2: info?.c2 }));
    const label = document.createElement('span');
    label.textContent = info?.label?.split(' ')[0] || host.split('.')[0];
    b.append(label);
    b.addEventListener('click', () => openSite(host));
    quick.append(b);
  }
  const quickAdd = document.createElement('button');
  quickAdd.className = 'quick-site quick-add';
  quickAdd.type = 'button';
  quickAdd.title = 'Add URL / Add website';
  quickAdd.textContent = '＋ site';
  quickAdd.addEventListener('click', () => openAddSite(''));
  quick.append(quickAdd);

  $('#addSiteForm')?.addEventListener('submit', (e) => { e.preventDefault(); submitAddSite(); });
  $('#addSiteUrl')?.addEventListener('input', updateAddSiteHint);
  $('#addSiteCancel')?.addEventListener('click', closeAddSite);
  $('#addSiteClose')?.addEventListener('click', closeAddSite);
  $('#addSiteModal')?.addEventListener('click', (e) => { if (e.target.id === 'addSiteModal') closeAddSite(); });
  $('#openAddSite')?.addEventListener('click', () => openAddSite(''));

  const urlInput = $('#urlInput');
  const urlForm = $('#urlForm');

  urlForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const active = suggestIndex >= 0 ? suggestItems[suggestIndex] : null;
    if (active) { pickSuggestion(active); return; }
    handleOmniboxSubmit(urlInput.value);
    $('#pageFrame').focus();
  });

  urlInput.addEventListener('input', renderSuggest);
  urlInput.addEventListener('focus', () => { urlInput.select(); renderSuggest(); });
  urlInput.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); if ($('#urlSuggest').classList.contains('hidden')) renderSuggest(); moveSuggest(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); moveSuggest(-1); }
    else if (e.key === 'Escape') { hideSuggest(); urlInput.blur(); }
  });
  urlInput.addEventListener('blur', () => { setTimeout(hideSuggest, 120); });
  document.addEventListener('click', (e) => { if (!e.target.closest('.urlbar-wrap')) hideSuggest(); });

  $('#btnHome').addEventListener('click', () => { navigate(NEWTAB); state.focus = null; saveState(); renderAll(); });
  $('#btnStar').addEventListener('click', () => toggleFavSite(state.url));
  $('#btnReload').addEventListener('click', () => { composePage(); toast('Página simulada recarregada.'); });
  $('#btnBack').addEventListener('click', () => goHistory(-1));
  $('#btnForward').addEventListener('click', () => goHistory(1));
  $('#tabPlus').addEventListener('click', newTab);

  $('#motionToggle').addEventListener('change', (e) => {
    state.appearance.reduceMotion = e.target.checked;
    saveState();
    applyAppearance();
    applyWallpaperLayer();
    composePage();
  });

  $('#resetTheme').addEventListener('click', () => {
    state.appearance = { accent: 'acid', reduceMotion: false, layout: 'deck' };
    state.wallpaper.overlay = 42;
    state.wallpaper.blur = 0;
    state.wallpaper.mode = 'kenburns';
    saveState();
    applyAppearance();
    applyWallpaperLayer();
    composePage();
    populateSettings();
    toast('Tema padrão AMOLED restaurado.');
  });

  $('#modalClose').addEventListener('click', closeDetail);
  $('#detailModal').addEventListener('click', (e) => { if (e.target.id === 'detailModal') closeDetail(); });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!$('#addSiteModal')?.classList.contains('hidden')) { closeAddSite(); return; }
      if (!$('#detailModal').classList.contains('hidden')) closeDetail();
    }
    if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const t = e.target;
      const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
      const modalOpen = !$('#addSiteModal')?.classList.contains('hidden') || !$('#detailModal')?.classList.contains('hidden');
      if (!typing && !modalOpen) { e.preventDefault(); $('#urlInput').focus(); }
    }
  });

  $('#storeSearch').addEventListener('input', (e) => { state.store.q = e.target.value.trim(); renderStorePanel(); });

  document.querySelectorAll('.panel-tabs button').forEach((b) => {
    b.addEventListener('click', () => setPanel(b.dataset.panel));
  });

  $('#clearCatalog').addEventListener('click', clearFocus);

  const stage = document.querySelector('.stage');
  stage.addEventListener('pointermove', (e) => {
    const r = stage.getBoundingClientRect();
    const mx = ((e.clientX - r.left) / r.width - 0.5) * 2;
    const my = ((e.clientY - r.top) / r.height - 0.5) * 2;
    stage.style.setProperty('--mx', mx.toFixed(3));
    stage.style.setProperty('--my', my.toFixed(3));
  });
  stage.addEventListener('pointerleave', () => { stage.style.setProperty('--mx', '0'); stage.style.setProperty('--my', '0'); });
}

async function init() {
  loadState();
  bindChrome();
  if (window.STYLUS_STORE) {
    state.catalog = window.STYLUS_STORE;
  } else {
    try {
      const res = await fetch('./store.json');
      if (!res.ok) throw new Error('HTTP ' + res.status);
      state.catalog = await res.json();
    } catch (e) {
      console.warn('catálogo', e);
      toast('Catálogo não carregou — mantenha store.js junto do app.');
    }
  }
  renderAll();
  setPanel(state.panel || 'loja');
  tickRailClock();
  setInterval(tickRailClock, 20000);
  if ('serviceWorker' in navigator && location.protocol.startsWith('http') && location.hostname !== 'stylus.local') {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
  let deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    $('#installBtn').classList.remove('hidden');
  });
  $('#installBtn').addEventListener('click', async () => {
    if (deferredPrompt) { deferredPrompt.prompt(); await deferredPrompt.userChoice; deferredPrompt = null; $('#installBtn').classList.add('hidden'); }
    else toast('Use o menu do navegador → Instalar app.');
  });
}

init();
