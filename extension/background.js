// Service worker: injeta/remove CSS por aba conforme os estilos ativos.
import { compileForUrl } from './lib/usercss.js';

const KEY = 'styles';
const applied = new Map(); // tabId -> { key, css }
const pending = new Map();

function hash(str) {
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
  return String(h);
}

async function getStyles() {
  const data = await chrome.storage.local.get(KEY);
  return Array.isArray(data[KEY]) ? data[KEY] : [];
}

async function seedIfEmpty() {
  const data = await chrome.storage.local.get(KEY);
  if (Array.isArray(data[KEY])) return;
  let seeds = [];
  try {
    const res = await fetch(chrome.runtime.getURL('data/catalog.json'));
    const catalog = await res.json();
    seeds = catalog.items
      .filter((i) => i.kind === 'site-theme' && !i.urlOnly && i.code && i.section === 'principais')
      .map((i) => ({
        id: crypto.randomUUID(),
        name: i.name,
        enabled: false,
        category: 'site',
        code: i.code,
        sourceId: i.id,
        sourceUrl: i.sourceUrl,
        values: {},
        createdAt: Date.now(),
        updatedAt: Date.now(),
      }));
  } catch (e) {
    console.warn('seed: catálogo indisponível', e);
  }
  seeds.push({
    id: crypto.randomUUID(),
    name: 'Cursor — Neon Pointer',
    enabled: false,
    category: 'cursor',
    code: `*, *::before, *::after {\n  cursor: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24'%3E%3Cpath d='M3 2l7 19 3-8 8-3z' fill='%230f0f1a' stroke='%23c084fc' stroke-width='2'/%3E%3C/svg%3E") 3 2, auto !important;\n}`,
    values: {},
    createdAt: Date.now(),
    updatedAt: Date.now(),
  });
  await chrome.storage.local.set({ [KEY]: seeds });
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
