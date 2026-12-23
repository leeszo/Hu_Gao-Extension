// Service worker: injeta/remove CSS por aba conforme os estilos ativos.
import { compileForUrl } from './lib/usercss.js';

const KEY = 'styles';
const SETTINGS_KEY = 'settings';
const SEED_VERSION_KEY = 'seedVersion';
const SEED_FLAGS_KEY = 'seedFlags';
const SEED_VERSION = 6;
const XIBATA_THEME_ID = 'site-theme:discord-xibata';
const XIBATA_SEED_SOURCE = 'tema:' + XIBATA_THEME_ID;

// Hu Tao é a base visual da extensão (o CSS do catálogo continua intacto).
function xibataSeedValues() {
  const bg = chrome.runtime.getURL('Backgrounds/Videos/hu-tao.jpg');
  const icon = chrome.runtime.getURL('assets/hu-gao-face.png');
  return {
    bg,
    'bg-custom': bg,
    icon,
    'icon-custom': icon,
    themecolor: '#eeb740',
    popupcolor: 'rgba(24, 10, 12, .88)',
    'bg-overlay': '#1a070b59',
  };
}

// Valores que eram só o padrão antigo (Sailing Dreams/Hu Tao v1): podem ser
// substituídos no upgrade sem apagar personalizações reais do usuário.
function isLegacySeedValues(values) {
  if (!values || typeof values !== 'object') return false;
  const bg = String(values.bg || '');
  const icon = String(values.icon || '');
  return /hu-tao\.svg$/.test(bg) || /hutao-icon\.png$/.test(icon) || /hutao-home\.png$/.test(icon)
    || ['#e2533f', '#b51930'].includes(String(values.themecolor || '').toLowerCase());
}
const applied = new Map(); // tabId -> { key, css }
const pending = new Map();

function templateForHost(host) {
  return `/* ==UserStyle==
@name         Meu tema — ${host}
@namespace    hugao-extension
@version      1.0.0
@description  Estilo personalizado para ${host}
@var color    accent "Cor de destaque" #8b5cf6
@var color    surface "Fundo dos painéis" #0f0f1a
@var color    text "Cor do texto" #f5f3ff
@var checkbox force "Forçar tudo com !important" 1
==/UserStyle== */

@-moz-document domain("${host}") {
  :root {
    --accent: /*[[accent]]*/;
    --surface: /*[[surface]]*/;
    --text: /*[[text]]*/;
  }

  html, body {
    background: var(--surface) !important;
    color: var(--text) !important;
  }

  a, button {
    accent-color: var(--accent);
  }
}
`;
}

function normalizeHost(value) {
  const raw = String(value || '').trim();
  if (!raw) return '';
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : 'https://' + raw);
    return u.hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return raw.toLowerCase().replace(/^www\./, '').replace(/[/?#].*$/, '');
  }
}

function hash(str) {
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
  return String(h);
}

async function getStyles() {
  const data = await chrome.storage.local.get(KEY);
  return Array.isArray(data[KEY]) ? data[KEY] : [];
}

async function getSettings() {
  const data = await chrome.storage.local.get(SETTINGS_KEY);
  return data[SETTINGS_KEY] && typeof data[SETTINGS_KEY] === 'object' ? data[SETTINGS_KEY] : {};
}

const FONT_STACKS = {
  arialblack: '"Arial Black", Gadget, sans-serif',
  consolas: 'Consolas, "Courier New", monospace',
  candara: 'Candara, "Segoe UI", sans-serif',
  cambria: 'Cambria, Georgia, serif',
  rockwell: 'Rockwell, "Courier New", serif',
  century: '"Century Gothic", "Segoe UI", sans-serif',
  couriernew: '"Courier New", Courier, monospace',
  arial: 'Arial, Helvetica, sans-serif',
  comicsansms: '"Comic Sans MS", "Comic Sans", cursive',
};

function fontChunk(settings) {
  const stack = FONT_STACKS[settings?.font];
  if (!stack) return '';
  return `html, body, button, input, select, textarea, a { font-family: ${stack} !important; }`;
}

// A extensão instala uma única vez o CSS padrão "Hu Tao × Discord" (seed v6),
// escopado para discord.com para não pintar wallpaper nos demais sites. Os
// estilos padrão antigos gravados por versões anteriores são removidos,
// preservando os estilos criados pelo usuário.
function isLegacySeed(style) {
  if (!style) return false;
  if (style.sourceId === XIBATA_SEED_SOURCE) return false;
  if (typeof style.sourceId === 'string' && style.sourceId.startsWith('site-theme:')) return true;
  if (typeof style.sourceUrl === 'string' && /Themes-websites|leeszo\/Stylus-Themes-Websites/i.test(style.sourceUrl)) return true;
  if (style.category === 'cursor' && style.name === 'Cursor — Neon Pointer') return true;
  return false;
}

// Envolve o UserCSS global em @-moz-document domain("discord.com") para a
// extensão injetar o tema apenas no Discord (o arquivo do catálogo segue global).
function scopeUsercssToDiscord(code) {
  const src = String(code || '');
  const m = /^([\s\S]*?==\/UserStyle==\s*\*\/)/.exec(src);
  const meta = m ? m[1] : '';
  const body = m ? src.slice(m[0].length) : src;
  if (/@-moz-document/i.test(body)) return src;
  return `${meta}\n\n@-moz-document domain("discord.com") {\n${body}\n}\n`;
}

async function discordXibataSeed() {
  try {
    const res = await fetch(chrome.runtime.getURL('data/catalog.json'));
    const catalog = await res.json();
    const item = (catalog.items || []).find((i) => i.id === XIBATA_THEME_ID && i.kind === 'site-theme');
    if (!item?.code) return null;
    return {
      id: crypto.randomUUID ? crypto.randomUUID() : 'seed-' + Date.now(),
      name: item.name,
      category: 'site',
      code: scopeUsercssToDiscord(item.code),
      sourceId: XIBATA_SEED_SOURCE,
      sourceUrl: 'catalog/themes/discord-xibata.user.css',
      host: '',
      values: xibataSeedValues(),
      enabled: true,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
  } catch (e) {
    console.warn('seed Hu Tao × Discord falhou', e);
    return null;
  }
}

async function seedIfEmpty() {
  const data = await chrome.storage.local.get([KEY, SEED_VERSION_KEY, SEED_FLAGS_KEY]);
  const existing = Array.isArray(data[KEY]) ? data[KEY] : null;
  const version = Number(data[SEED_VERSION_KEY] || 0);
  if (existing && version >= SEED_VERSION) return;
  const next = (existing || []).filter((s) => !isLegacySeed(s));
  const flags = { ...(data[SEED_FLAGS_KEY] && typeof data[SEED_FLAGS_KEY] === 'object' ? data[SEED_FLAGS_KEY] : {}) };
  const seedIdx = next.findIndex((s) => s.sourceId === XIBATA_SEED_SOURCE);
  if (seedIdx >= 0) {
    // Atualiza o seed existente (código novo); preserva valores que o usuário mudou.
    const fresh = await discordXibataSeed();
    if (fresh) {
      const prev = next[seedIdx];
      next[seedIdx] = {
        ...prev,
        name: fresh.name,
        code: fresh.code,
        values: isLegacySeedValues(prev.values) || !Object.keys(prev.values || {}).length ? fresh.values : prev.values,
        updatedAt: Date.now(),
      };
    }
  } else if (!flags.discordXibata) {
    const seed = await discordXibataSeed();
    if (seed) {
      next.unshift(seed);
      flags.discordXibata = true;
    }
  }
  await chrome.storage.local.set({ [SEED_VERSION_KEY]: SEED_VERSION, [SEED_FLAGS_KEY]: flags, [KEY]: next });
}

function buildChunks(styles, url, settings = {}) {
  const chunks = [];
  let matchedNames = [];
  const cursorScope = settings.cursorScope === 'site' ? 'site' : 'all';
  const cursorHost = normalizeHost(settings.cursorHost || '');
  let urlHost = '';
  try { urlHost = new URL(url).hostname.toLowerCase(); } catch {}
  for (const s of styles) {
    if (!s.enabled) continue;
    if (s.category === 'cursor') {
      // Preferência de escopo do cursor: todos os sites (padrão) ou um domínio.
      if (cursorScope === 'site' && (!cursorHost || !(urlHost === cursorHost || urlHost.endsWith('.' + cursorHost)))) continue;
      chunks.push(s.code);
      matchedNames.push(s.name);
      continue;
    }
    const result = compileForUrl(s.code || '', url, s.values || {});
    if (result.matched && result.css.trim()) {
      chunks.push(result.css);
      matchedNames.push(s.name);
    }
  }
  return { css: chunks.join('\n\n'), matchedNames };
}

async function refreshTab(tabId, url) {
  if (!/^(https?|file):\/\//i.test(url || '')) {
    const prev = applied.get(tabId);
    applied.delete(tabId);
    if (prev?.css) chrome.scripting.removeCSS({ target: { tabId, allFrames: true }, css: prev.css, origin: 'USER' }).catch(() => {});
      return;
  }
  const [styles, settings] = await Promise.all([getStyles(), getSettings()]);
  const built = buildChunks(styles, url, settings);
  const matchedNames = built.matchedNames;
  const css = [fontChunk(settings), built.css, String(settings.extraCss || '')].filter(Boolean).join('\n\n');
  const key = hash(css);
  const prev = applied.get(tabId);
  if (prev && prev.key === key) return;
  if (prev?.css) {
    try { await chrome.scripting.removeCSS({ target: { tabId, allFrames: true }, css: prev.css, origin: 'USER' }); } catch {}
  }
  if (css.trim()) {
    try {
      await chrome.scripting.insertCSS({ target: { tabId, allFrames: true }, css, origin: 'USER' });
      applied.set(tabId, { key, css });
    } catch (e) {
      console.warn('insertCSS falhou', e);
      applied.delete(tabId);
      return;
    }
  } else applied.delete(tabId);
}

function scheduleRefresh(tabId, url) {
  clearTimeout(pending.get(tabId));
  pending.set(tabId, setTimeout(() => { pending.delete(tabId); refreshTab(tabId, url); }, 80));
}

async function refreshTabById(tabId) {
  try {
    const tab = await chrome.tabs.get(tabId);
    if (tab?.url) await refreshTab(tabId, tab.url);
  } catch {}
}

async function refreshAll() {
  const tabs = await chrome.tabs.query({});
  for (const tab of tabs) if (tab.id !== undefined && tab.url) refreshTab(tab.id, tab.url);
}

chrome.runtime.onInstalled.addListener(async () => { await seedIfEmpty(); refreshAll(); });
chrome.runtime.onStartup.addListener(async () => { await seedIfEmpty(); refreshAll(); });

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.url || changeInfo.status === 'loading' || changeInfo.status === 'complete') {
    if (tab?.url) scheduleRefresh(tabId, tab.url);
  }
});

chrome.tabs.onActivated.addListener(async ({ tabId }) => { refreshTabById(tabId); });
chrome.tabs.onCreated.addListener(async (tab) => {
  try {
    const settings = await getSettings();
    if (!settings.newtabHuGao || tab.id === undefined) return;
    const u = tab.pendingUrl || tab.url || '';
    if (!/^(chrome|edge|brave|about):\/\/(newtab|startpage)/i.test(u)) return;
    await chrome.tabs.update(tab.id, { url: chrome.runtime.getURL('newtab.html') });
  } catch {}
});

chrome.tabs.onRemoved.addListener((tabId) => { applied.delete(tabId); clearTimeout(pending.get(tabId)); pending.delete(tabId); });

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && (changes[KEY] || changes[SETTINGS_KEY])) refreshAll();
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type === 'refresh_all') { refreshAll().then(() => sendResponse({ ok: true })); return true; }
  if (msg?.type === 'refresh_tab' && msg.tabId !== undefined) { refreshTabById(msg.tabId).then(() => sendResponse({ ok: true })); return true; }
  return false;
});
