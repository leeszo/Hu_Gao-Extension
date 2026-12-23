import { matchesUrl } from './lib/usercss.js';
import { hostFromStyle, siteIconEl } from './lib/siteIcons.js';

const KEY = 'styles';
const $ = (s) => document.querySelector(s);
let tab = null;
let styles = [];
let isWeb = false;

async function loadStyles() {
  const data = await chrome.storage.local.get(KEY);
  styles = Array.isArray(data[KEY]) ? data[KEY] : [];
}

function styleMatches(style) {
  if (!tab?.url) return false;
  if (style.category === 'cursor') return true;
  return matchesUrl(style.code || '', tab.url);
}

async function toggle(id, enabled) {
  styles = styles.map((s) => (s.id === id ? { ...s, enabled, updatedAt: Date.now() } : s));
  await chrome.storage.local.set({ [KEY]: styles });
  render();
  chrome.runtime.sendMessage({ type: 'refresh_tab', tabId: tab?.id }).catch(() => {});
}

function render() {
  const relevant = styles.filter(styleMatches);
  const active = relevant.filter((s) => s.enabled);
  $('#matchCount').textContent = `${active.length} ativo${active.length === 1 ? '' : 's'}`;
  const themeNow = $('#themeNow');
  if (themeNow) {
    const current = active.find((s) => s.category !== 'cursor') || styles.find((s) => s.enabled && s.category !== 'cursor');
    themeNow.textContent = current?.name || 'Hu Tao × Discord (padrão)';
  }

  const list = $('#list');
  list.innerHTML = '';
  if (!relevant.length) {
    const box = document.createElement('div');
    box.className = 'empty';
    const img = document.createElement('img');
    img.src = 'assets/hugao/heart.jpg';
    img.alt = '';
    const title = document.createElement('b');
    title.textContent = isWeb ? 'Nenhum estilo por aqui ainda' : 'Página interna do navegador';
    const text = document.createElement('span');
    text.textContent = isWeb
      ? 'Nenhum estilo combina com esta página. Crie um abaixo ou abra a loja.'
      : 'O navegador não deixa extensões estilizarem chrome://, edge:// e páginas parecidas. Sua nova aba, porém, é a página Hu Gao.';
    box.append(img, title, text);
    list.append(box);
    return;
  }
  for (const s of relevant) {
    const row = document.createElement('label');
    row.className = 'item' + (s.enabled ? '' : ' muted');
    if (s.category !== 'cursor') {
      const styleHost = hostFromStyle(s);
      if (styleHost) row.append(siteIconEl(styleHost, s.name, 'pop-ico'));
    }
    const meta = document.createElement('div');
    meta.className = 'meta';
    const name = document.createElement('div');
    name.className = 'name';
    name.textContent = s.name || 'Sem nome';
    const sub = document.createElement('div');
    sub.className = 'sub';
    sub.textContent = s.category === 'cursor' ? 'Cursor pack · todos os sites' : (s.sourceUrl || 'Estilo local');
    meta.append(name, sub);
    const sw = document.createElement('span');
    sw.className = 'switch';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = !!s.enabled;
    input.addEventListener('change', () => toggle(s.id, input.checked));
    const slider = document.createElement('span');
    slider.className = 'slider';
    sw.append(input, slider);
    row.append(meta, sw);
    list.append(row);
  }
}

async function init() {
  [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  let host = '', url = '';
  try {
    const u = new URL(tab?.url || '');
    host = u.hostname.replace(/^www\./, '');
    url = u.href;
  } catch {}
  isWeb = /^https?:/i.test(tab?.url || '');
  $('#siteName').textContent = isWeb ? (host || 'Site atual') : 'Navegador';
  $('#siteUrl').textContent = isWeb
    ? (url || 'sem URL')
    : `${url || 'página interna'} · páginas internas não recebem estilos`;
  const iconHost = $('#siteIcon');
  if (iconHost) {
    iconHost.innerHTML = '';
    if (isWeb) {
      iconHost.append(siteIconEl(host, host || '?', 'site-icon'));
    } else {
      const img = document.createElement('img');
      img.className = 'site-face';
      img.src = 'assets/hu-gao-face.png';
      img.alt = '';
      iconHost.append(img);
    }
  }
  await loadStyles();
  render();

  $('#addSiteUrl').addEventListener('click', () => {
    const raw = window.prompt('URL do site para adicionar (ex.: exemplo.com ou https://meusite.com):', host || '');
    if (!raw || !raw.trim()) return;
    chrome.tabs.create({ url: chrome.runtime.getURL('options.html#styles?add=' + encodeURIComponent(raw.trim())) });
    window.close();
  });
  $('#newForSite').addEventListener('click', () => {
    chrome.tabs.create({ url: chrome.runtime.getURL(`options.html#editor?host=${encodeURIComponent(host)}`) });
    window.close();
  });
  $('#openOptions').addEventListener('click', () => { chrome.runtime.openOptionsPage(); window.close(); });
  const openView = (view) => { chrome.tabs.create({ url: chrome.runtime.getURL('options.html#' + view) }); window.close(); };
  $('#editTheme')?.addEventListener('click', () => openView('css'));
  $('#openCss')?.addEventListener('click', () => openView('css'));
  $('#openCursor')?.addEventListener('click', () => openView('cursor'));
  $('#openPublic')?.addEventListener('click', () => openView('publicos'));
  $('#openApp')?.addEventListener('click', () => openView('app'));
  $('#storeBtn').addEventListener('click', () => {
    chrome.tabs.create({ url: chrome.runtime.getURL(`options.html#store`) });
    window.close();
  });
  $('#openStore').addEventListener('click', () => {
    chrome.tabs.create({ url: chrome.runtime.getURL(`options.html#store`) });
    window.close();
  });
}

init();
