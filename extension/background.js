// Service worker: injeta/remove CSS por aba conforme os estilos ativos.
import { compileForUrl } from './lib/usercss.js';

const KEY = 'styles';
const SEED_VERSION_KEY = 'seedVersion';
const SEED_VERSION = 2;
const SEED_SECTIONS = new Set(['principais', 'loja']);
const applied = new Map(); // tabId -> { key, css }
const pending = new Map();

function templateForHost(host) {
  return `/* ==UserStyle==
@name         Meu tema — ${host}
@namespace    stylus-themes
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

function siteHostFor(item) {
  for (const raw of item?.domains || []) {
    const d = String(raw || '').trim().toLowerCase()
      .replace(/^\*\./, '').replace(/^[a-z][a-z0-9+.-]*:\/\//, '')
      .replace(/^www\./, '').replace(/[/:?#].*$/, '');
    if (/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(d)) return d;
  }
  return '';
}

function isSeedable(item) {
  return item?.kind === 'site-theme' && !item.urlOnly && !!item.code && SEED_SECTIONS.has(item.section);
}

function buildSeed(item) {
  const now = Date.now();
  return {
    id: crypto.randomUUID(),
    name: item.name,
    enabled: true,
    category: 'site',
    code: item.code,
    host: siteHostFor(item),
    sourceId: item.id,
    sourceUrl: item.sourceUrl,
    values: {},
    createdAt: now,
    updatedAt: now,
  };
}

function buildCursorSeed() {
  return {
    id: crypto.randomUUID(),
    name: 'Cursor — Neon Pointer',
    enabled: false,
    category: 'cursor',
    code: `*, *::before, *::after {\n  cursor: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24'%3E%3Cpath d='M3 2l7 19 3-8 8-3z' fill='%230f0f1a' stroke='%23c084fc' stroke-width='2'/%3E%3C/svg%3E") 3 2, auto !important;\n}`,
    values: {},
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

async function loadCatalog() {
  const res = await fetch(chrome.runtime.getURL('data/catalog.json'));
  return res.json();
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

// Instala os seeds na primeira execução; em instalações antigas ativa os
// seeds do catálogo que ainda estão desativados, sem sobrescrever escolhas.
async function seedIfEmpty() {
  const data = await chrome.storage.local.get([KEY, SEED_VERSION_KEY]);
  const existing = Array.isArray(data[KEY]) ? data[KEY] : null;
  const version = Number(data[SEED_VERSION_KEY] || 0);
  if (existing && version >= SEED_VERSION) return;

  let catalog = null;
  try {
    catalog = await loadCatalog();
  } catch (e) {
    console.warn('seed: catálogo indisponível', e);
  }
  const items = (catalog?.items || []).filter(isSeedable);

  if (!existing) {
    const seeds = items.map(buildSeed);
    seeds.push(buildCursorSeed());
    await chrome.storage.local.set({ [KEY]: seeds, [SEED_VERSION_KEY]: SEED_VERSION });
    return;
  }

  // Migração: ativa apenas seeds existentes (identificados por sourceId),
  // preservando estilos criados/editados pelo usuário.
  const seedIds = new Set(items.map((i) => i.id));
  let changed = false;
  const next = existing.map((s) => {
    if (!s || !s.sourceId || !seedIds.has(s.sourceId)) return s;
    if (s.enabled) return s;
    changed = true;
    return { ...s, enabled: true, updatedAt: Date.now() };
  });

  // Acrescenta seeds do catálogo que ainda não existem (ex.: seção loja).
  const present = new Set(next.map((s) => s.sourceId).filter(Boolean));
  for (const item of items) {
    if (present.has(item.id)) continue;
    next.push(buildSeed(item));
    changed = true;
  }
  if (!next.some((s) => s.category === 'cursor')) {
    next.push(buildCursorSeed());
    changed = true;
  }

  const patch = { [SEED_VERSION_KEY]: SEED_VERSION };
  if (changed) patch[KEY] = next;
  await chrome.storage.local.set(patch);
}

function buildChunks(styles, url) {
  const chunks = [];
  let matchedNames = [];
  for (const s of styles) {
    if (!s.enabled) continue;
    if (s.category === 'cursor') {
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
  if (!/^https?:\/\//i.test(url || '')) {
    const prev = applied.get(tabId);
    applied.delete(tabId);
    if (prev?.css) chrome.scripting.removeCSS({ target: { tabId }, css: prev.css, origin: 'USER' }).catch(() => {});
    chrome.action.setBadgeText({ tabId, text: '' }).catch(() => {});
    return;
  }
  const styles = await getStyles();
  const { css, matchedNames } = buildChunks(styles, url);
  const key = hash(css);
  const prev = applied.get(tabId);
  if (prev && prev.key === key) return;
  if (prev?.css) {
    try { await chrome.scripting.removeCSS({ target: { tabId }, css: prev.css, origin: 'USER' }); } catch {}
  }
  if (css.trim()) {
    try {
      await chrome.scripting.insertCSS({ target: { tabId }, css, origin: 'USER' });
      applied.set(tabId, { key, css });
    } catch (e) {
      console.warn('insertCSS falhou', e);
      applied.delete(tabId);
      return;
    }
  } else applied.delete(tabId);
  chrome.action.setBadgeText({ tabId, text: matchedNames.length ? String(matchedNames.length) : '' }).catch(() => {});
  chrome.action.setBadgeBackgroundColor({ tabId, color: '#7c3aed' }).catch(() => {});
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
chrome.tabs.onRemoved.addListener((tabId) => { applied.delete(tabId); clearTimeout(pending.get(tabId)); pending.delete(tabId); });

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes[KEY]) refreshAll();
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type === 'refresh_all') { refreshAll().then(() => sendResponse({ ok: true })); return true; }
  if (msg?.type === 'refresh_tab' && msg.tabId !== undefined) { refreshTabById(msg.tabId).then(() => sendResponse({ ok: true })); return true; }
  return false;
});
