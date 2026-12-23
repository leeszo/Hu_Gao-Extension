import { parseMetadata, parseBlocks, normalizeUsercss, matchesUrl, cursorCss, cursorPackCss, compileForUrl } from './lib/usercss.js';
import { normalizeHost, siteHostForItem, hostFromStyle, siteIconEl } from './lib/siteIcons.js';

const KEY = 'styles';
const SETTINGS_KEY = 'settings';
const PUBLIC_LIKES_KEY = 'publicLikes';
const XIBATA_THEME_ID = 'site-theme:discord-xibata';
const $ = (s) => document.querySelector(s);

const FONTS = [
  ['default', 'Default*', ''],
  ['arialblack', 'Arial Black', '"Arial Black", Gadget, sans-serif'],
  ['consolas', 'Consolas', 'Consolas, "Courier New", monospace'],
  ['candara', 'Candara', 'Candara, "Segoe UI", sans-serif'],
  ['cambria', 'Cambria', 'Cambria, Georgia, serif'],
  ['rockwell', 'Rockwell', 'Rockwell, "Courier New", serif'],
  ['century', 'Century Gothic', '"Century Gothic", "Segoe UI", sans-serif'],
  ['couriernew', 'Courier New', '"Courier New", Courier, monospace'],
  ['arial', 'Arial', 'Arial, Helvetica, sans-serif'],
  ['comicsansms', 'Comic Sans MS', '"Comic Sans MS", "Comic Sans", cursive'],
];

const state = {
  styles: [],
  catalog: null,
  view: 'styles',
  editingId: null,
  editorValues: {},
  settings: { font: 'default', cursorScope: 'all', cursorHost: '', extraCss: '', look: 'amoled', newtabHuGao: false },
  storeKind: 'all',
  storeQuery: '',
  publicLikes: [],
  cssStyleId: null,
  cssValues: {},
  cssDraftFor: null,
};

const VIEW_META = {
  styles: ['Estilos', 'Ative, edite e gerencie seus temas por site.'],
  store: ['Loja', 'Catálogo gratuito: Temas do repositório, skins Discord/Telegram e 16 cursor packs VThemes com banner real.'],
  publicos: ['Temas públicos', 'Temas do repositório como posts da comunidade: autor, descrição, tags, curtidas e download do .user.css.'],
  app: ['App', 'O app visual completo (simulador, loja, favoritos, Ajustes e cursores) agora vive dentro da extensão.'],
  css: ['CSS', 'Ajuste todas as variáveis do CSS instalado e adicione CSS extra global.'],
  editor: ['Editor', 'Escreva UserCSS com variáveis, salve e teste no site.'],
  font: ['Fonte', 'Escolha a fonte aplicada pela extensão em todos os sites.'],
  cursor: ['Cursor', 'Aplique o cursor do pack em todos os sites ou só no site escolhido.'],
  backup: ['Backup & dados', 'Exporte, importe ou restaure seus estilos.'],
};

/* ---------- utilidades ---------- */

function uid() {
  return crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now() + '-' + Math.random().toString(16).slice(2);
}

let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
}

function h(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === false || v === null || v === undefined) continue;
    if (k === 'class') node.className = v;
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (k === 'dataset') Object.assign(node.dataset, v);
    else node.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) {
    if (c === false || c === null || c === undefined) continue;
    node.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
  return node;
}

function download(filename, content, type = 'text/plain;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = h('a', { href: url, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function promptText(message, fallback = '') {
  const value = window.prompt(message, fallback);
  return value === null ? null : value.trim();
}

async function persist() {
  await chrome.storage.local.set({ [KEY]: state.styles });
  $('#styleCount').textContent = `${state.styles.length} estilo${state.styles.length === 1 ? '' : 's'}`;
  chrome.runtime.sendMessage({ type: 'refresh_all' }).catch(() => {});
}

function domainSummary(style) {
  if (style.category === 'cursor') {
    const scope = state.settings.cursorScope === 'site' && state.settings.cursorHost
      ? `Só em ${state.settings.cursorHost}`
      : 'Todos os sites';
    return `${scope} (cursor)`;
  }
  const blocks = parseBlocks(style.code || '');
  if (!blocks.length) return 'Global (todos os sites)';
  const conds = [...new Set(blocks.flatMap((b) => b.conditions))];
  return conds.slice(0, 3).join(' · ') + (conds.length > 3 ? ` +${conds.length - 3}` : '');
}

/* ---------- navegação ---------- */

function parseHash() {
  const raw = location.hash.replace(/^#/, '');
  const [view, query = ''] = raw.split('?');
  return { view: VIEW_META[view] ? view : 'styles', params: new URLSearchParams(query) };
}

function setView(view, params = new URLSearchParams()) {
  state.view = view;
  for (const b of document.querySelectorAll('#nav button')) b.classList.toggle('active', b.dataset.view === view);
  for (const v of document.querySelectorAll('.view')) v.classList.toggle('hidden', v.id !== `view-${view}`);
  const [title, sub] = VIEW_META[view];
  $('#viewTitle').textContent = title;
  $('#viewSub').textContent = sub;

  if (view === 'editor' && params.get('host') && !state.editingId) {
    openEditor(null, params.get('host'));
  } else if (view === 'editor' && !$('#edCode').value) {
    openEditor(null, '');
  }
  if (view === 'font') renderFont();
  if (view === 'publicos') renderPublic();
  if (view === 'cursor') renderCursor();
  if (view === 'css') renderCssView();
  if (view === 'app') {
    const f = $('#appFrame');
    if (f && !f.getAttribute('src')) f.src = 'app/index.html';
  }
}

/* ---------- estilos ---------- */

function toggleStyle(id, enabled) {
  state.styles = state.styles.map((s) => (s.id === id ? { ...s, enabled, updatedAt: Date.now() } : s));
  persist();
  renderStyles();
}

function deleteStyle(id) {
  if (!confirm('Excluir este estilo?')) return;
  state.styles = state.styles.filter((s) => s.id !== id);
  persist();
  renderStyles();
  if (state.editingId === id) openEditor(null, '');
}

function duplicateStyle(id) {
  const src = state.styles.find((s) => s.id === id);
  if (!src) return;
  const copy = { ...src, id: uid(), name: src.name + ' (cópia)', sourceId: undefined, createdAt: Date.now(), updatedAt: Date.now() };
  state.styles.unshift(copy);
  persist();
  renderStyles();
  openEditor(copy.id);
  location.hash = '#editor';
}

function renderStyles() {
  const list = $('#styleList');
  const q = $('#styleSearch').value.trim().toLowerCase();
  const filter = $('#styleFilter').value;
  const items = state.styles.filter((s) => {
    if (filter === 'on' && !s.enabled) return false;
    if (filter === 'off' && s.enabled) return false;
    if (filter === 'site' && s.category === 'cursor') return false;
    if (filter === 'cursor' && s.category !== 'cursor') return false;
    if (!q) return true;
    return `${s.name} ${domainSummary(s)}`.toLowerCase().includes(q);
  }).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

  list.innerHTML = '';
  if (!items.length) {
    list.append(h('div', { class: 'empty-state' },
      state.styles.length ? 'Nenhum estilo corresponde ao filtro.' : 'Você ainda não tem estilos. Crie um no Editor ou instale na Loja.'));
    return;
  }

  for (const s of items) {
    const sw = h('label', { class: 'switch' },
      h('input', { type: 'checkbox', checked: s.enabled, onchange: (e) => toggleStyle(s.id, e.target.checked) }),
      h('span', { class: 'slider' }));
    const cursorMatch = s.category === 'cursor' ? /url\("([^"]+)"\)/.exec(s.code || '') : null;
    const icon = s.category === 'cursor'
      ? h('div', { class: 'swatch cursor-swatch' }, cursorMatch ? h('img', { src: cursorMatch[1], alt: '' }) : null)
      : siteIconEl(hostFromStyle(s), s.name || '?', 'swatch');
    list.append(h('div', { class: 'style-card' + (s.category === 'cursor' ? ' cursor' : '') },
      icon,
      h('div', { class: 'info' },
        h('div', { class: 'title' }, s.name || 'Sem nome',
          h('span', { class: 'pill' }, s.category === 'cursor' ? 'cursor' : 'site'),
          s.sourceUrl ? h('span', { class: 'pill' }, 'loja') : null),
        h('div', { class: 'desc', title: domainSummary(s) }, domainSummary(s))),
      sw,
      h('div', { class: 'actions' },
        h('button', { class: 'btn small', onclick: () => { location.hash = '#editor'; openEditor(s.id); } }, 'Editar'),
        h('button', { class: 'btn small ghost', onclick: () => duplicateStyle(s.id) }, 'Duplicar'),
        h('button', { class: 'btn small ghost', onclick: () => download((s.name || 'estilo').replace(/\s+/g, '-').toLowerCase() + '.user.css', normalizeUsercss(s.code, s.name)) }, 'Baixar'),
        h('button', { class: 'btn small danger', onclick: () => deleteStyle(s.id) }, 'Excluir'))));
  }
}

/* ---------- editor ---------- */

function templateForHost(host) {
  const domain = host || 'exemplo.com';
  return `/* ==UserStyle==
@name         Meu tema — ${domain}
@namespace    hugao-extension
@version      1.0.0
@description  Estilo personalizado para ${domain}
@var color    accent "Cor de destaque" #8b5cf6
@var color    surface "Fundo dos painéis" #0f0f1a
@var color    text "Cor do texto" #f5f3ff
@var checkbox force "Forçar tudo com !important" 1
==/UserStyle== */

@-moz-document domain("${domain}") {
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

function openEditor(id, host = '') {
  state.editingId = id || null;
  const style = id ? state.styles.find((s) => s.id === id) : null;
  state.editorValues = style?.values ? { ...style.values } : {};
  $('#edName').value = style?.name || (host ? `Tema — ${host}` : 'Novo tema');
  $('#edCategory').value = style?.category || 'site';
  $('#edCode').value = style ? (style.code || '') : templateForHost(host);
  renderEditorSide();
}

function renderEditorSide() {
  const code = $('#edCode').value;
  const { vars } = parseMetadata(code);
  const box = $('#edVars');
  box.innerHTML = '';
  if (!vars.length) {
    box.append(h('p', { class: 'hint' }, 'Nenhuma variável. Adicione linhas @var no bloco ==UserStyle==.'));
  }
  for (const v of vars) {
    const value = state.editorValues[v.name] !== undefined ? state.editorValues[v.name] : v.value;
    const row = h('div', { class: 'var-row' }, h('span', { class: 'var-name' }, `${v.label || v.name} (${v.type})`));
    let input;
    if (v.type === 'color') {
      const safe = /^#[0-9a-f]{6}$/i.test(value) ? value : '#8b5cf6';
      input = h('input', { type: 'color', value: safe });
    } else if (v.type === 'checkbox') {
      input = h('input', { type: 'checkbox', checked: value === '1' || value === 'true' });
    } else if (v.type === 'select') {
      input = h('select', {}, (v.options || [{ label: value, value }]).map((o) => h('option', { value: o.value, selected: o.value === value }, o.label)));
    } else if (v.type === 'number') {
      input = h('input', { type: 'number', value });
    } else {
      input = h('input', { type: 'text', value });
    }
    input.addEventListener('input', () => {
      state.editorValues[v.name] = input.type === 'checkbox' ? (input.checked ? '1' : '0') : input.value;
    });
    input.addEventListener('change', () => {
      state.editorValues[v.name] = input.type === 'checkbox' ? (input.checked ? '1' : '0') : input.value;
    });
    row.append(input);
    box.append(row);
  }

  const scope = $('#edScope');
  scope.innerHTML = '';
  const blocks = parseBlocks(code);
  const conds = blocks.length ? [...new Set(blocks.flatMap((b) => b.conditions))] : ['Global (todos os sites)'];
  for (const c of conds) scope.append(h('code', {}, c));
}

function saveEditor(activate = false) {
  const name = $('#edName').value.trim() || 'Sem nome';
  const code = $('#edCode').value;
  const category = $('#edCategory').value;
  if (!code.trim()) { toast('O código está vazio.'); return; }
  const existing = state.editingId ? state.styles.find((s) => s.id === state.editingId) : null;
  const record = {
    ...(existing || {}),
    id: existing?.id || uid(),
    name,
    category,
    code,
    values: { ...state.editorValues },
    enabled: activate ? true : (existing?.enabled ?? false),
    createdAt: existing?.createdAt || Date.now(),
    updatedAt: Date.now(),
  };
  state.styles = existing ? state.styles.map((s) => (s.id === record.id ? record : s)) : [record, ...state.styles];
  state.editingId = record.id;
  persist();
  renderStyles();
  renderStore();
  toast(activate ? 'Salvo e ativado.' : 'Estilo salvo.');
}

/* ---------- fonte (global) ---------- */

function fontDef(id) {
  return FONTS.find(([fid]) => fid === id) || FONTS[0];
}

async function persistSettings() {
  await chrome.storage.local.set({ [SETTINGS_KEY]: state.settings });
  chrome.runtime.sendMessage({ type: 'refresh_all' }).catch(() => {});
}

function applyLook() {
  // Uma única aparência Hu Tao: sem alternância AMOLED/Noite.
  document.documentElement.removeAttribute('data-look');
}

function renderFont() {
  const grid = $('#fontGrid');
  const sample = $('#fontSample');
  const now = $('#fontNow');
  if (!grid) return;
  const current = fontDef(state.settings.font);
  grid.innerHTML = '';
  for (const [id, label, stack] of FONTS) {
    const b = h('button', {
      type: 'button',
      class: 'font-card' + (state.settings.font === id ? ' active' : ''),
      role: 'radio',
      'aria-checked': state.settings.font === id ? 'true' : 'false',
      title: 'Font: ' + label,
      onclick: async () => {
        state.settings.font = id;
        await persistSettings();
        renderFont();
        toast('Font: ' + label);
      },
    },
      h('b', { style: stack ? `font-family:${stack}` : null }, label),
      h('span', { style: stack ? `font-family:${stack}` : null }, 'Aa Bb 123'));
    grid.append(b);
  }
  if (sample) sample.style.fontFamily = current[2] || '';
  if (now) now.textContent = 'Font: ' + current[1];
}

/* ---------- cursor (escopo global ou por site) ---------- */

function activeCursorStyle() {
  return state.styles.find((s) => s.category === 'cursor' && s.enabled) || null;
}

function renderCursor() {
  const host = $('#cursorHost');
  const now = $('#cursorNow');
  if (!host) return;
  const scope = state.settings.cursorScope === 'site' ? 'site' : 'all';
  for (const r of document.querySelectorAll('input[name="cursorScope"]')) r.checked = r.value === scope;
  host.value = state.settings.cursorHost || '';
  host.disabled = scope !== 'site';
  const active = activeCursorStyle();
  if (now) {
    now.textContent = active
      ? `${active.name} · ${scope === 'site' ? `só em ${state.settings.cursorHost || '(site não definido)'}` : 'todos os sites'}`
      : 'Nenhum cursor instalado. Use a Loja → Cursores para aplicar um.';
  }
}

async function saveCursorSettings() {
  const scope = document.querySelector('input[name="cursorScope"]:checked')?.value === 'site' ? 'site' : 'all';
  const raw = $('#cursorHost')?.value.trim() || '';
  state.settings.cursorScope = scope;
  state.settings.cursorHost = scope === 'site' ? raw.toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/.*$/, '') : '';
  await persistSettings();
  renderCursor();
  renderStyles();
  toast(scope === 'site'
    ? state.settings.cursorHost ? `Cursor só em ${state.settings.cursorHost}.` : 'Informe o domínio para aplicar o cursor.'
    : 'Cursor em todos os sites.');
}

async function removeActiveCursor() {
  state.styles = state.styles.filter((s) => s.category !== 'cursor' || !s.enabled);
  await persist();
  renderCursor();
  renderStyles();
  renderStore();
  toast('Cursor removido.');
}

/* ---------- CSS: variáveis de qualquer estilo instalado + CSS extra ---------- */

function cssVarValue(v, values) {
  return values[v.name] !== undefined ? values[v.name] : v.value;
}

function cssVarControl(v, value, onChange) {
  if (v.type === 'color') {
    const wrap = h('div', { class: 'var-color' });
    const pick = h('input', { type: 'color', value: /^#[0-9a-f]{6}$/i.test(value) ? value : '#000000' });
    const text = h('input', { type: 'text', value, spellcheck: 'false' });
    pick.addEventListener('input', () => { text.value = pick.value; onChange(pick.value); });
    text.addEventListener('input', () => { if (/^#[0-9a-f]{6}$/i.test(text.value)) pick.value = text.value; onChange(text.value); });
    wrap.append(pick, text);
    return wrap;
  }
  if (v.type === 'checkbox') {
    const i = h('input', { type: 'checkbox', checked: value === '1' || value === 'true' });
    i.addEventListener('change', () => onChange(i.checked ? '1' : '0'));
    return i;
  }
  if (v.type === 'select') {
    const opts = v.options?.length ? v.options : [{ label: value, value }];
    const sel = h('select', {}, opts.map((o) => h('option', { value: o.value, selected: o.value === value }, o.label)));
    if (!opts.some((o) => o.value === value)) sel.prepend(h('option', { value, selected: true }, value));
    sel.addEventListener('change', () => onChange(sel.value));
    return sel;
  }
  if (v.type === 'number') {
    const i = h('input', { type: 'number', value });
    i.addEventListener('input', () => onChange(i.value));
    return i;
  }
  const i = h('input', { type: 'text', value, spellcheck: 'false' });
  i.addEventListener('input', () => onChange(i.value));
  return i;
}

function renderCssView() {
  const select = $('#cssStyleSelect');
  if (!select) return;
  select.innerHTML = '';
  if (!state.styles.length) {
    select.append(h('option', {}, 'Nenhum estilo instalado'));
    $('#cssVars').innerHTML = '<p class="hint">Instale um Tema na Loja ou crie um estilo no Editor.</p>';
    $('#cssPreview').innerHTML = '';
    $('#cssScope').innerHTML = '';
    $('#cssExtra').value = state.settings.extraCss || '';
    return;
  }
  if (!state.styles.some((s) => s.id === state.cssStyleId)) {
    state.cssStyleId = state.styles.find((s) => parseMetadata(s.code || '').vars.length)?.id || state.styles[0].id;
  }
  for (const s of state.styles) select.append(h('option', { value: s.id, selected: s.id === state.cssStyleId }, s.name));
  const style = state.styles.find((s) => s.id === state.cssStyleId);
  if (!style) return;
  if (state.cssDraftFor !== style.id) {
    state.cssValues = { ...(style.values || {}) };
    state.cssDraftFor = style.id;
  }
  const { vars } = parseMetadata(style.code || '');
  const count = $('#cssVarsCount');
  if (count) count.textContent = `${vars.length} variáveis`;
  const summary = $('#cssSummary');
  if (summary) {
    const blocks = parseBlocks(style.code || '');
    summary.textContent = `${style.name} · ${vars.length} variáveis · ${blocks.length ? 'escopo por site' : 'global'}`;
  }
  const box = $('#cssVars');
  box.innerHTML = '';
  if (!vars.length) box.append(h('p', { class: 'hint' }, 'Este CSS não tem variáveis @var/@advanced. Use o CSS extra abaixo ou o Editor.'));
  for (const v of vars) {
    const row = h('div', { class: 'var-row' }, h('span', { class: 'var-name' }, `${v.label || v.name} · ${v.type}`));
    row.append(cssVarControl(v, cssVarValue(v, state.cssValues), (val) => {
      state.cssValues[v.name] = val;
      updateCssPreview(style);
    }));
    box.append(row);
  }
  $('#cssExtra').value = state.settings.extraCss || '';
  fillMediaFields(style);
  renderMediaPresets();
  updateCssPreview(style);
}

function updateCssPreview(style) {
  const prev = $('#cssPreview');
  const scope = $('#cssScope');
  if (!prev || !style) return;
  const res = compileForUrl(style.code || '', 'https://exemplo.com/', state.cssValues);
  const sample = `<!doctype html><html><head><meta charset="utf-8"><style>
    html,body{margin:0;background:#050506;color:#f4f2e9;font:12px/1.5 "Segoe UI",system-ui,sans-serif}
    .mock{padding:12px;min-height:240px}
    .mock header{display:flex;justify-content:space-between;padding:8px 10px;border:1px solid #2a2a2e;margin-bottom:10px}
    .mock h1{font-size:15px;margin:0 0 4px}
    .mock p{margin:0 0 10px;opacity:.8}
    .mock .card{border:1px solid #2a2a2e;padding:10px;margin-bottom:8px;display:flex;flex-direction:column;gap:3px}
    .mock .row{display:flex;gap:6px;align-items:center}
    .mock button{padding:5px 9px;border:1px solid #3a3a3e;background:#111;color:inherit}
    .mock input{padding:5px 8px;border:1px solid #3a3a3e;background:#111;color:inherit;flex:1}
  </style><style>${String(res.css || '').replace(/<\/style/gi, '<\\/style')}</style></head><body>
    <div class="mock"><header><b>Hu Gao</b><span># geral</span></header>
      <h1>Tema em prévia</h1><p>O CSS abaixo é o seu tema compilado com os valores atuais.</p>
      <div class="card"><b>Mensagem</b><span>menu, cartão e pop-up de exemplo</span></div>
      <div class="row"><button>Botão</button><input placeholder="campo de texto"></div>
    </div></body></html>`;
  prev.innerHTML = '';
  prev.append(h('iframe', { class: 'css-preview-frame', sandbox: '', srcdoc: sample, title: 'Prévia do CSS' }));
  if (scope) {
    scope.innerHTML = '';
    const blocks = parseBlocks(style.code || '');
    const conds = blocks.length ? [...new Set(blocks.flatMap((b) => b.conditions))] : ['Global (todos os sites)'];
    for (const c of conds) scope.append(h('code', {}, c));
    if (!res.matched) scope.append(h('p', { class: 'hint' }, 'A prévia usa uma URL genérica; este CSS pode ser restrito.'));
  }
}

async function saveCssVars() {
  const style = state.styles.find((s) => s.id === state.cssStyleId);
  if (!style) return;
  style.values = { ...state.cssValues };
  style.updatedAt = Date.now();
  await persist();
  renderCssView();
  toast(`Variáveis aplicadas: ${style.name}`);
}

async function resetCssVars() {
  const style = state.styles.find((s) => s.id === state.cssStyleId);
  if (!style) return;
  style.values = {};
  state.cssValues = {};
  await persist();
  renderCssView();
  toast(`CSS restaurado ao padrão: ${style.name}`);
}

async function saveExtraCss() {
  state.settings.extraCss = $('#cssExtra').value;
  await persistSettings();
  toast(state.settings.extraCss.trim() ? 'CSS extra salvo e aplicado.' : 'CSS extra vazio.');
}

async function clearExtraCss() {
  const box = $('#cssExtra');
  if (box) box.value = '';
  state.settings.extraCss = '';
  await persistSettings();
  toast('CSS extra removido.');
}

/* ---------- editor de CSS avançado: abas, mídia, snippets ---------- */

let cssTab = 'vars';

function setCssTab(name) {
  cssTab = ['vars', 'media', 'extra', 'migrate'].includes(name) ? name : 'vars';
  for (const b of document.querySelectorAll('#cssTabs [data-css-tab]')) b.classList.toggle('active', b.dataset.cssTab === cssTab);
  for (const p of document.querySelectorAll('[data-css-panel]')) p.classList.toggle('hidden', p.dataset.cssPanel !== cssTab);
}

function hexAlpha(hex, pct) {
  const h = normalizeHex(hex, '#000000').slice(1);
  const a = Math.round(Math.max(0, Math.min(100, Number(pct) || 0)) * 2.55).toString(16).padStart(2, '0');
  return '#' + h + a;
}

function splitHexAlpha(value, fallbackColor = '#000000', fallbackOpacity = 0) {
  const m = String(value || '').trim().match(/^#([0-9a-f]{6})([0-9a-f]{2})?$/i);
  if (!m) return [fallbackColor, fallbackOpacity];
  return ['#' + m[1].toLowerCase(), m[2] ? Math.round(parseInt(m[2], 16) / 2.55) : 100];
}

const MEDIA_PRESETS = [
  ['Hu Tao', 'Backgrounds/Videos/hu-tao.jpg'],
  ['Banner', 'assets/hugao/banner.jpg'],
  ['Coração', 'assets/hugao/heart.jpg'],
  ['Widget', 'assets/hugao/widget.jpg'],
  ['Fantasma', 'assets/hu-gao-face.png'],
];

function renderMediaPresets() {
  const box = $('#mediaPresets');
  if (!box) return;
  box.innerHTML = '';
  for (const [label, rel] of MEDIA_PRESETS) {
    const url = chrome.runtime.getURL(rel);
    box.append(h('button', {
      type: 'button',
      class: 'media-preset',
      title: label,
      onclick: () => { $('#mediaUrl').value = url; },
    }, h('i', { style: `background-image:url("${url}")` }), h('span', {}, label)));
  }
}

function fillMediaFields(style) {
  if (!style) return;
  const v = { ...(style.values || {}), ...state.cssValues };
  const url = v.bg || v.background || v['bg-custom'] || '';
  const [color, op] = splitHexAlpha(v['bg-overlay'] || v.overlay || '#1a070b59', '#1a070b', 35);
  const blur = (String(v['bg-blur'] || '').match(/blur\((\d+)px\)/) || [])[1] || '';
  if ($('#mediaUrl')) $('#mediaUrl').value = url;
  if ($('#mediaColor')) $('#mediaColor').value = color;
  if ($('#mediaColorHex')) $('#mediaColorHex').value = color;
  if ($('#mediaOpacity')) $('#mediaOpacity').value = op;
  if ($('#mediaOpacityVal')) $('#mediaOpacityVal').textContent = op + '%';
  if ($('#mediaBlur')) $('#mediaBlur').value = blur ? blur + 'px' : '';
}

async function applyMedia() {
  const style = state.styles.find((s) => s.id === state.cssStyleId);
  if (!style) return;
  const { vars } = parseMetadata(style.code || '');
  const names = new Set(vars.map((v) => v.name));
  const url = $('#mediaUrl')?.value.trim() || '';
  const color = $('#mediaColorHex')?.value || $('#mediaColor')?.value || '#1a070b';
  const op = Number($('#mediaOpacity')?.value) || 0;
  const blur = $('#mediaBlur')?.value || '';
  let changed = 0;
  const set = (name, val) => { if (names.has(name)) { state.cssValues[name] = val; changed++; } };
  if (url) {
    for (const n of ['bg', 'bg-custom', 'background']) set(n, url);
  }
  for (const n of ['bg-overlay', 'overlay']) set(n, hexAlpha(color, op));
  set('bg-blur', blur ? `backdrop-filter: blur(${blur}); -webkit-backdrop-filter: blur(${blur});` : '');
  if (!changed) { toast('Este estilo não tem variáveis de mídia/overlay para preencher.'); return; }
  style.values = { ...state.cssValues };
  style.updatedAt = Date.now();
  await persist();
  renderCssView();
  toast(`Mídia aplicada em ${style.name}.`);
}

const SNIPPETS = {
  fundo: '/* fundo global */\nhtml { background: #0a0305 url("") center / cover no-repeat fixed !important; }',
  overlay: '/* camada de overlay */\nhtml::after { content: ""; position: fixed; inset: 0; pointer-events: none; background: rgba(26, 7, 11, .35) !important; }',
  vidro: '/* painéis de vidro */\n.theme-dark, .theme-light { --background-primary: transparent !important; --background-secondary: rgba(0, 0, 0, .3) !important; }',
  borda: '/* bordas douradas */\n* { border-color: rgba(238, 183, 64, .22) !important; }',
  cursor: '/* cursor customizado */\n* { cursor: url(""), auto !important; }',
  scroll: '/* scrollbar Hu Tao */\n* { scrollbar-color: #eeb740 #0a0305; scrollbar-width: thin; }',
};

function insertSnippet(key) {
  const box = $('#cssExtra');
  const text = SNIPPETS[key];
  if (!box || !text) return;
  const start = box.selectionStart ?? box.value.length;
  const end = box.selectionEnd ?? box.value.length;
  const pad = box.value && start > 0 && box.value[start - 1] !== '\n' ? '\n' : '';
  box.value = box.value.slice(0, start) + pad + text + '\n' + box.value.slice(end);
  box.focus();
  box.selectionStart = box.selectionEnd = start + pad.length + text.length + 1;
}

async function copyCompiledCss() {
  const style = state.styles.find((s) => s.id === state.cssStyleId);
  if (!style) return;
  const res = compileForUrl(style.code || '', 'https://exemplo.com/', state.cssValues);
  try {
    await navigator.clipboard.writeText(res.css);
    toast('CSS compilado copiado.');
  } catch {
    download('css-compilado.css', res.css, 'text/css;charset=utf-8');
  }
}

// Migra um CSS colado (ex.: VThemes) sem alterar o original: o texto fica em
// originalCode e o estilo gerado é um novo UserCSS, opcionalmente com a base
// do Discord, restrito ao site escolhido.
function buildMigratedCss() {
  const raw = $('#migrateCode')?.value?.trim() || '';
  if (!raw) { toast('Cole o CSS original do VThemes.'); return null; }
  const site = normalizeHost($('#migrateSite')?.value || '');
  const includeBase = !!$('#migrateBase')?.checked;
  const baseItem = state.catalog?.items?.find((i) => i.id === XIBATA_THEME_ID);
  let code = raw;
  if (includeBase && baseItem?.code) {
    // Mantém o bloco de metadados da base (variáveis continuam editáveis) e
    // aplica o corpo dela + o CSS original no site escolhido.
    const m = /^([\s\S]*?==\/UserStyle==\s*\*\/)/.exec(baseItem.code);
    const meta = m ? m[1] : '';
    const baseBody = m ? baseItem.code.slice(m[0].length) : baseItem.code;
    const body = `${baseBody}\n\n/* === CSS original do VThemes (intacto) === */\n${raw}`;
    code = meta + '\n\n' + (site ? `@-moz-document domain("${site}") {\n${body}\n}` : body);
  } else if (site) {
    code = `@-moz-document domain("${site}") {\n${raw}\n}`;
  }
  return { originalCode: raw, site, code };
}

async function migrateCss() {
  const built = buildMigratedCss();
  if (!built) return;
  const { meta } = parseMetadata(built.originalCode);
  const name = `${meta.name || 'CSS migrado'}${built.site ? ` · ${built.site}` : ' · global'}`;
  const style = {
    id: uid(),
    name,
    category: 'site',
    code: built.code,
    originalCode: built.originalCode,
    enabled: false,
    host: built.site,
    values: {},
    sourceId: 'migrado:' + Date.now(),
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  state.styles.unshift(style);
  await persist();
  renderStyles();
  renderStore();
  renderCssView();
  toast(`Estilo migrado criado: ${name}`);
}

function downloadMigratedCss() {
  const built = buildMigratedCss();
  if (!built) return;
  const { meta } = parseMetadata(built.originalCode);
  const name = (meta.name || 'css-migrado').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  download(`${name || 'css-migrado'}${built.site ? '-' + built.site : ''}.user.css`, built.code, 'text/css;charset=utf-8');
}

/* ---------- loja ---------- */

const KIND_CHIPS = [
  ['all', 'Tudo'],
  ['site-theme', 'Temas'],
  ['discord-skin', 'Discord'],
  ['telegram-skin', 'Telegram'],
  ['cursor', 'Cursores'],
  ['needs', 'Precisa finalizar'],
];

// Envolve o UserCSS global do Hu Tao × Discord em domain("discord.com") para
// a extensão não pintar o wallpaper do Discord em todos os sites. Os demais
// Temas públicos continuam globais (como o arquivo .user.css do catálogo).
function scopeThemeCode(item) {
  const src = String(item?.code || '');
  if (item?.id !== XIBATA_THEME_ID) return src;
  const m = /^([\s\S]*?==\/UserStyle==\s*\*\/)/.exec(src);
  const meta = m ? m[1] : '';
  const body = m ? src.slice(m[0].length) : src;
  if (/@-moz-document/i.test(body)) return src;
  return `${meta}\n\n@-moz-document domain("discord.com") {\n${body}\n}\n`;
}

// Valores Hu Tao padrão do tema embutido (wallpaper e ícone locais da extensão).
function defaultThemeValues() {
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

// Instala um Tema público do catálogo. Reinstalar/ativar atualiza o código.
async function installCatalogTheme(item) {
  if (!item || !item.code) return;
  const sourceId = 'tema:' + item.id;
  const code = scopeThemeCode(item);
  const scoped = item.id === XIBATA_THEME_ID;
  const domain = scoped ? 'discord.com' : (item.domains || [])[0] || '';
  const existing = state.styles.find((s) => s.sourceId === sourceId);
  let target = existing;
  if (existing) {
    existing.code = code;
    existing.name = item.name;
    existing.enabled = true;
    if (scoped && !Object.keys(existing.values || {}).length) existing.values = defaultThemeValues();
    existing.updatedAt = Date.now();
  } else {
    target = {
      id: uid(),
      name: item.name,
      category: 'site',
      code,
      sourceId,
      sourceUrl: item.sourceUrl,
      host: '',
      values: scoped ? defaultThemeValues() : {},
      enabled: true,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    state.styles.unshift(target);
  }
  await persist();
  renderStyles();
  renderStore();
  renderPublic();
  toast(scoped
    ? `Tema instalado: ${item.name} — aplicado no discord.com.`
    : domain
      ? `Tema instalado: ${item.name} — aplicado em ${domain}.`
      : `Tema instalado: ${item.name} — vale em todos os sites.`);
  return target;
}

// Instala (se preciso) e abre o editor de variáveis ao lado da prévia.
async function customizeCatalogTheme(item) {
  const style = await installCatalogTheme(item);
  if (!style) return;
  state.cssStyleId = style.id;
  state.cssValues = {};
  location.hash = '#css';
}

function cursorUri(item) {
  return item?.cursor?.svg ? `data:image/svg+xml,${encodeURIComponent(item.cursor.svg)}` : '';
}

// Prévia textual do CSS (para Temas sem imagem de banner).
function cssSnippet(code, maxLines = 6) {
  const body = String(code || '')
    .replace(/^[\s\S]*?==\/UserStyle==\s*\*\//, '')
    .replace(/\/\*[\s\S]*?\*\//g, '');
  return body
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('//'))
    .slice(0, maxLines)
    .join('\n');
}

function cssUrl(value) {
  return `url("${String(value || '').replace(/["\\\r\n]/g, (c) => encodeURIComponent(c))}")`;
}

function cursorStyleFor(item) {
  return state.styles.find((s) => s.category === 'cursor' && s.sourceId === 'cursor:' + item.id);
}

// Aplica o cursor do pack VThemes em todos os sites (um cursor ativo por vez).
async function installCatalogCursor(item) {
  if (!item || item.kind !== 'cursor' || !item.cursor?.svg) return;
  const sourceId = 'cursor:' + item.id;
  const hx = Number.isFinite(item.cursor.hx) ? item.cursor.hx : 4;
  const hy = Number.isFinite(item.cursor.hy) ? item.cursor.hy : 2;
  const code = item.cursor?.pack?.length
    ? cursorPackCss(item.cursor.pack)
    : cursorCss(cursorUri(item), `${hx} ${hy}`);
  for (const s of state.styles) {
    if (s.category === 'cursor' && s.sourceId !== sourceId && s.enabled) {
      s.enabled = false;
      s.updatedAt = Date.now();
    }
  }
  const existing = cursorStyleFor(item);
  if (existing) {
    existing.name = `Cursor — ${item.name}`;
    existing.code = code;
    existing.enabled = true;
    existing.sourceUrl = item.sourceUrl;
    existing.updatedAt = Date.now();
  } else {
    state.styles.unshift({
      id: uid(),
      name: `Cursor — ${item.name}`,
      category: 'cursor',
      code,
      sourceId,
      sourceUrl: item.sourceUrl,
      host: '',
      values: {},
      enabled: true,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
  }
  await persist();
  renderStyles();
  renderStore();
  const scope = state.settings.cursorScope === 'site' && state.settings.cursorHost
    ? `só em ${state.settings.cursorHost}`
    : 'em todos os sites';
  toast(`Cursor aplicado ${scope}: ${item.name}`);
}

async function removeCatalogCursor(item) {
  const sourceId = 'cursor:' + item.id;
  state.styles = state.styles.filter((s) => !(s.category === 'cursor' && s.sourceId === sourceId));
  await persist();
  renderStyles();
  renderStore();
  toast(`Cursor removido: ${item.name}`);
}

function renderStore() {
  const catalog = state.catalog;
  const grid = $('#storeGrid');
  if (!catalog) { grid.innerHTML = '<div class="empty-state">Carregando catálogo…</div>'; return; }

  const chips = $('#kindChips');
  chips.innerHTML = '';
  for (const [kind, label] of KIND_CHIPS) {
    const count = kind === 'all'
      ? catalog.items.length
      : kind === 'needs'
        ? catalog.items.filter((i) => i.needsFinish).length
        : catalog.items.filter((i) => i.kind === kind).length;
    chips.append(h('button', {
      class: 'chip' + (state.storeKind === kind ? ' active' : ''),
      onclick: () => { state.storeKind = kind; renderStore(); },
    }, `${label} (${count})`));
  }

  const q = state.storeQuery.toLowerCase();
  const items = catalog.items.filter((i) => {
    if (state.storeKind === 'needs') { if (!i.needsFinish) return false; }
    else if (state.storeKind !== 'all' && i.kind !== state.storeKind) return false;
    if (!q) return true;
    return `${i.name} ${i.kindLabel} ${i.section} ${(i.tags || []).join(' ')} ${(i.domains || []).join(' ')}`.toLowerCase().includes(q);
  });

  grid.innerHTML = '';
  if (!items.length) {
    grid.append(h('div', { class: 'empty-state' }, 'Nada encontrado.'));
    return;
  }

  const frag = document.createDocumentFragment();
  for (const item of items) {
    const isTheme = item.kind === 'site-theme';
    const isCursor = item.kind === 'cursor';
    const activeCursor = isCursor ? cursorStyleFor(item) : null;
    const installed = state.styles.some((s) => s.sourceId === 'tema:' + item.id);
    let actions;
    if (isTheme) {
      actions = [
        h('button', {
          class: 'btn small primary',
          onclick: () => installCatalogTheme(item),
        }, installed ? 'Reinstalar' : 'Instalar'),
        h('button', { class: 'btn small ghost', title: 'Abrir o editor de variáveis ao lado da prévia', onclick: () => customizeCatalogTheme(item) }, 'Personalizar'),
      ];
    } else if (isCursor) {
      actions = [
        activeCursor && activeCursor.enabled
          ? h('button', { class: 'btn small', onclick: () => removeCatalogCursor(item) }, 'Remover cursor')
          : h('button', { class: 'btn small primary', onclick: () => installCatalogCursor(item) }, activeCursor ? 'Reativar cursor' : 'Usar cursor'),
        h('a', { class: 'btn small ghost', href: item.sourceUrl, target: '_blank', rel: 'noopener' }, 'VThemes'),
      ];
    } else if (item.code) {
      actions = [
        h('button', { class: 'btn small primary', onclick: () => installCatalogTheme(item) }, installed ? 'Reinstalar' : 'Instalar'),
        h('button', { class: 'btn small ghost', title: 'Abrir o editor de variáveis ao lado da prévia', onclick: () => customizeCatalogTheme(item) }, 'Personalizar'),
        h('a', { class: 'btn small ghost', href: item.sourceUrl, target: '_blank', rel: 'noopener' }, 'VThemes'),
      ];
    } else {
      actions = [
        h('span', { class: 'pill' }, 'Precisa finalizar'),
        h('a', { class: 'btn small ghost', href: item.sourceUrl, target: '_blank', rel: 'noopener' }, 'Ver no VThemes'),
      ];
    }

    const metaBits = [item.kindLabel, item.group || (item.id === XIBATA_THEME_ID ? 'discord.com' : item.global ? 'todos os sites' : item.section), ...(item.tags || []).slice(0, 2)];
    const uri = isCursor ? cursorUri(item) : '';
    const pack = isCursor ? (item.cursor?.pack || []) : [];
    const banner = !isCursor && item.previewImage
      ? h('img', { class: 'thumb-img', src: item.previewImage, alt: '', loading: 'lazy', referrerpolicy: 'no-referrer', onerror: (e) => e.target.remove() })
      : !isCursor && item.code
        ? h('pre', { class: 'thumb-css' }, cssSnippet(item.code))
        : null;
    const packEl = pack.length
      ? h('div', { class: 'cursor-pack' }, pack.map((s) => h('img', { class: 'cursor-pack-ico', src: `data:image/svg+xml,${encodeURIComponent(s.svg)}`, alt: s.label, title: s.label, draggable: 'false' })))
      : uri
        ? h('img', { class: 'cursor-prev' + (item.tag === 'animated' ? ' is-animated' : ''), src: uri, alt: '', draggable: 'false' })
        : null;
    const thumb = h('div', { class: 'theme-thumb' + (isCursor ? ' cursor-thumb' : '') + (pack.length ? ' has-pack' : '') + (banner ? ' has-banner' : ''), style: `--c1:${item.accents?.[0] || '#b51930'};--c2:${item.accents?.[1] || '#f6a13a'}` },
      banner,
      packEl,
      h('span', { class: 'kind' }, activeCursor && activeCursor.enabled ? 'Cursor ativo' : item.kindLabel));
    frag.append(h('article', { class: 'theme-card' + (isCursor ? ' cursor-card' : '') },
      thumb,
      h('div', { class: 'theme-body' },
        h('div', { class: 'theme-name' }, item.name),
        h('div', { class: 'theme-meta' }, metaBits.map((m) => h('span', {}, m))),
        h('div', { class: 'theme-actions' }, actions))));
  }
  grid.append(frag);
}

/* ---------- Temas públicos (feed de posts) ---------- */

function formatPostDate(iso) {
  if (!iso) return '';
  const d = new Date(iso + 'T12:00:00');
  if (Number.isNaN(d.getTime())) return iso;
  try {
    return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }).replace('.', '');
  } catch { return iso; }
}

function persistPublicLikes() {
  chrome.storage.local.set({ [PUBLIC_LIKES_KEY]: state.publicLikes }).catch(() => {});
}

function togglePublicLike(id) {
  const i = state.publicLikes.indexOf(id);
  if (i >= 0) state.publicLikes.splice(i, 1);
  else state.publicLikes.push(id);
  persistPublicLikes();
  renderPublic();
}

function renderPublic() {
  const grid = $('#publicGrid');
  if (!grid) return;
  const catalog = state.catalog;
  if (!catalog) { grid.innerHTML = '<div class="empty-state">Carregando catálogo…</div>'; return; }
  const items = (catalog.items || [])
    .filter((i) => i.kind === 'site-theme' && i.publicPost !== false)
    .sort((a, b) => String(b.postedAt || '').localeCompare(String(a.postedAt || '')) || (Number(b.likes) || 0) - (Number(a.likes) || 0));
  grid.innerHTML = '';
  if (!items.length) {
    grid.append(h('div', { class: 'empty-state' }, 'Nenhum tema público no catálogo.'));
    return;
  }
  for (const item of items) {
    const c1 = item.accents?.[0] || '#b51930';
    const c2 = item.accents?.[1] || '#f6a13a';
    const liked = state.publicLikes.includes(item.id);
    const likeCount = (Number(item.likes) || 0) + (liked ? 1 : 0);
    const installed = state.styles.some((s) => s.sourceId === 'tema:' + item.id);
    const scoped = item.id === XIBATA_THEME_ID;
    const badge = item.badge
      ? h('span', { class: 'post-badge' + (item.badge === 'Padrão' ? ' is-default' : item.badge === 'Verificado' ? ' is-verified' : '') }, item.badge)
      : null;
    const avatar = h('span', { class: 'post-avatar', style: `background:linear-gradient(135deg,${c1},${c2})` },
      h('b', {}, String(item.postedBy || item.author || 'L').trim().charAt(0).toUpperCase() || 'L'));
    const head = h('header', { class: 'post-head' },
      avatar,
      h('div', { class: 'post-who' },
        h('b', {}, item.postedBy || item.author || 'Hu Gao'),
        h('span', {}, [item.handle, formatPostDate(item.postedAt)].filter(Boolean).join(' · ') || 'comunidade')),
      badge);
    const cover = h('div', {
      class: 'post-cover' + (item.previewImage ? ' has-img' : ''),
      style: `--c1:${c1};--c2:${c2};` + (item.previewImage
        ? `background-image:linear-gradient(180deg, rgba(5,5,6,.2), rgba(5,5,6,.86)), ${cssUrl(item.previewImage)};background-size:cover;background-position:center;`
        : ''),
    },
      h('span', { class: 'post-cover-kicker' }, '// tema público · user.css'),
      h('strong', {}, item.publicName || item.name));
    const tags = h('div', { class: 'post-tags' }, (item.tags || []).slice(0, 5).map((t) => h('span', {}, '#' + String(t).replace(/\s+/g, ''))));
    const desc = h('p', { class: 'post-desc' }, item.description || '');
    const actions = h('div', { class: 'post-actions' },
      h('button', {
        class: 'btn small primary',
        title: scoped ? 'Instalar no discord.com' : 'Instalar como CSS global em todos os sites',
        onclick: () => installCatalogTheme(item),
      }, installed ? 'Reinstalar' : scoped ? 'Instalar no Discord' : 'Instalar'),
      h('button', {
        class: 'btn small ghost',
        title: 'Baixar o arquivo UserCSS',
        onclick: () => download(`${item.slug || 'tema'}.user.css`, item.code || '', 'text/css;charset=utf-8'),
      }, 'Baixar .user.css'),
      h('button', {
        class: 'btn small post-like' + (liked ? ' on' : ''),
        'aria-pressed': liked ? 'true' : 'false',
        title: liked ? 'Remover curtida' : 'Curtir este tema',
        onclick: () => togglePublicLike(item.id),
      }, liked ? '♥ Curtido' : '♡ Curtir'));
    const foot = h('footer', { class: 'post-foot' },
      h('span', { class: 'post-stats' }, `♥ ${likeCount} · ↓ ${Number(item.installs) || 0} instalações · v${item.version || '1.0'}`),
      actions);
    grid.append(h('article', { class: 'post-card', 'data-post-id': item.postId || item.id, style: `--c1:${c1};--c2:${c2}` }, head, cover, tags, desc, foot));
  }
}

/* ---------- backup / dados ---------- */

/* ---------- add URL / add website ---------- */

function parseSiteUrl(raw) {
  const value = String(raw || '').trim();
  if (!value) return null;
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(value) ? value : 'https://' + value);
    if (!/^https?:$/.test(u.protocol)) return null;
    const host = normalizeHost(u.hostname);
    if (!host || !host.includes('.')) return null;
    return { host, href: u.href };
  } catch {
    return null;
  }
}

async function addSiteByUrl(rawUrl) {
  const parsed = parseSiteUrl(rawUrl);
  if (!parsed) { toast('URL inválida. Ex.: exemplo.com'); return; }
  const { host } = parsed;

  const existing = state.styles.find((s) => s.category !== 'cursor' && hostFromStyle(s) === host);
  if (existing) {
    if (!existing.enabled) {
      existing.enabled = true;
      existing.updatedAt = Date.now();
      await persist();
      renderStyles();
      renderStore();
      toast(`Tema para ${host} ativado.`);
    } else {
      toast(`Já existe um tema ativo para ${host}.`);
    }
    return;
  }
  state.styles.unshift({
    id: uid(), name: `Meu tema — ${host}`, category: 'site', code: templateForHost(host), enabled: true,
    host, values: {}, createdAt: Date.now(), updatedAt: Date.now(),
  });
  await persist();
  renderStyles();
  renderStore();
  toast(`Site ${host} adicionado com tema base ativo.`);
}

async function promptAddSite() {
  const url = promptText('URL do site para adicionar (ex.: exemplo.com ou https://meusite.com/pagina)');
  if (!url) return;
  await addSiteByUrl(url);
}

async function importBackupFile(file) {
  const text = await file.text();
  if (file.name.toLowerCase().endsWith('.json')) {
    let data;
    try { data = JSON.parse(text); } catch { toast('JSON inválido.'); return; }
    const incoming = Array.isArray(data) ? data : data.styles;
    if (!Array.isArray(incoming)) { toast('Backup sem lista de estilos.'); return; }
    let added = 0;
    for (const s of incoming) {
      if (!s || typeof s.code !== 'string') continue;
      state.styles.unshift({
        id: uid(), name: String(s.name || 'Estilo importado'), category: s.category === 'cursor' ? 'cursor' : 'site',
        code: s.code, enabled: !!s.enabled, host: s.host || '', values: s.values || {}, sourceId: s.sourceId, sourceUrl: s.sourceUrl,
        createdAt: Date.now(), updatedAt: Date.now(),
      });
      added++;
    }
    await persist();
    renderStyles();
    toast(`${added} estilos importados.`);
  } else {
    const name = file.name.replace(/\.(user\.css|css|txt)$/i, '');
    state.styles.unshift({
      id: uid(), name: name || 'Estilo importado', category: 'site', code: normalizeUsercss(text, name),
      enabled: false, values: {}, createdAt: Date.now(), updatedAt: Date.now(),
    });
    await persist();
    renderStyles();
    toast('Arquivo importado. Ative quando quiser.');
  }
}

/* ---------- init ---------- */

async function init() {
  const data = await chrome.storage.local.get([KEY, SETTINGS_KEY, PUBLIC_LIKES_KEY]);
  state.styles = Array.isArray(data[KEY]) ? data[KEY] : [];
  state.publicLikes = Array.isArray(data[PUBLIC_LIKES_KEY]) ? data[PUBLIC_LIKES_KEY] : [];
  state.settings = { font: 'default', cursorScope: 'all', cursorHost: '', extraCss: '', look: 'amoled', newtabHuGao: false, ...(data[SETTINGS_KEY] && typeof data[SETTINGS_KEY] === 'object' ? data[SETTINGS_KEY] : {}) };
  if (!FONTS.some(([id]) => id === state.settings.font)) state.settings.font = 'default';
  $('#styleCount').textContent = `${state.styles.length} estilo${state.styles.length === 1 ? '' : 's'}`;

  try {
    const res = await fetch(chrome.runtime.getURL('data/catalog.json'));
    state.catalog = await res.json();
  } catch (e) {
    console.warn('catálogo não carregado', e);
  }

  $('#nav').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-view]');
    if (btn) location.hash = '#' + btn.dataset.view;
  });

  const topActions = $('#topActions');
  topActions.innerHTML = '';
  topActions.append(
    h('button', { class: 'btn primary', onclick: () => { location.hash = '#editor'; openEditor(null, ''); } }, '+ Novo estilo'),
    h('button', { class: 'btn', onclick: promptAddSite }, '+ Add site por URL'),
    h('button', { class: 'btn', onclick: () => {
      const url = promptText('URL de um arquivo .user.css (ex.: https://userstyles.world/api/style/292.user.css)');
      if (!url) return;
      importFromUrl(url);
    } }, 'Importar por URL'));

  $('#styleSearch').addEventListener('input', renderStyles);
  $('#styleFilter').addEventListener('change', renderStyles);

  $('#cursorSave')?.addEventListener('click', saveCursorSettings);
  $('#cursorRemove')?.addEventListener('click', removeActiveCursor);
  for (const r of document.querySelectorAll('input[name="cursorScope"]')) {
    r.addEventListener('change', () => { const host = $('#cursorHost'); if (host) host.disabled = r.value !== 'site' || !r.checked; });
  }
  $('#cursorHost')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') saveCursorSettings(); });

  $('#cssStyleSelect')?.addEventListener('change', (e) => { state.cssStyleId = e.target.value; state.cssDraftFor = null; renderCssView(); });
  $('#cssVarsSave')?.addEventListener('click', saveCssVars);
  $('#cssVarsReset')?.addEventListener('click', resetCssVars);
  $('#cssExtraSave')?.addEventListener('click', saveExtraCss);
  $('#cssExtraClear')?.addEventListener('click', clearExtraCss);
  $('#migrateRun')?.addEventListener('click', migrateCss);
  $('#migrateDownload')?.addEventListener('click', downloadMigratedCss);
  for (const b of document.querySelectorAll('#cssTabs [data-css-tab]')) b.addEventListener('click', () => setCssTab(b.dataset.cssTab));
  $('#cssVarsCopy')?.addEventListener('click', copyCompiledCss);
  $('#cssPreviewReload')?.addEventListener('click', () => updateCssPreview(state.styles.find((s) => s.id === state.cssStyleId)));
  $('#mediaApply')?.addEventListener('click', applyMedia);
  $('#mediaReset')?.addEventListener('click', () => {
    const s = state.styles.find((x) => x.id === state.cssStyleId);
    if (s) { state.cssValues = { ...(s.values || {}) }; fillMediaFields(s); }
  });
  $('#mediaClear')?.addEventListener('click', () => { const u = $('#mediaUrl'); if (u) u.value = ''; });
  $('#mediaColor')?.addEventListener('input', (e) => { const t = $('#mediaColorHex'); if (t) t.value = e.target.value; });
  $('#mediaColorHex')?.addEventListener('input', (e) => { if (/^#[0-9a-f]{6}$/i.test(e.target.value)) { const c = $('#mediaColor'); if (c) c.value = e.target.value; } });
  $('#mediaOpacity')?.addEventListener('input', (e) => { const v = $('#mediaOpacityVal'); if (v) v.textContent = e.target.value + '%'; });
  for (const b of document.querySelectorAll('#cssSnippets [data-snippet]')) b.addEventListener('click', () => insertSnippet(b.dataset.snippet));
  setCssTab(cssTab);

  $('#storeSearch').addEventListener('input', (e) => { state.storeQuery = e.target.value.trim(); renderStore(); });

  const edCode = $('#edCode');
  let codeTimer;
  edCode.addEventListener('input', () => {
    clearTimeout(codeTimer);
    codeTimer = setTimeout(renderEditorSide, 250);
  });
  $('#edSave').addEventListener('click', () => saveEditor(false));
  $('#edSaveOn').addEventListener('click', () => saveEditor(true));
  $('#edCancel').addEventListener('click', () => { location.hash = '#styles'; });
  $('#edDownload').addEventListener('click', () => {
    const name = ($('#edName').value.trim() || 'estilo').replace(/\s+/g, '-').toLowerCase();
    download(name + '.user.css', normalizeUsercss($('#edCode').value, $('#edName').value));
  });

  $('#bkExport').addEventListener('click', () => {
    download('hugao-extension-backup.json', JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), styles: state.styles }, null, 2), 'application/json');
  });
  $('#bkFile').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (file) await importBackupFile(file);
    e.target.value = '';
  });
  $('#bkClear').addEventListener('click', async () => {
    if (!confirm('Apagar TODOS os estilos locais?')) return;
    state.styles = [];
    await persist();
    renderStyles();
    renderStore();
    toast('Estilos apagados.');
  });
  const nt = $('#newtabToggle');
  if (nt) {
    nt.checked = !!state.settings.newtabHuGao;
    nt.addEventListener('change', async () => {
      state.settings.newtabHuGao = nt.checked;
      await persistSettings();
      toast(nt.checked ? 'Nova aba Hu Gao ativada.' : 'Nova aba do navegador restaurada.');
    });
  }

  window.addEventListener('hashchange', () => {
    const { view, params } = parseHash();
    const addRaw = params.get('add');
    if (addRaw) {
      history.replaceState(null, '', location.pathname + location.search + '#styles');
      addSiteByUrl(addRaw);
      return;
    }
    if (view === 'editor' && params.get('host')) {
      state.editingId = null;
      openEditor(null, params.get('host'));
    }
    if (view === 'styles') renderStyles();
    if (view === 'store') renderStore();
    setView(view, params);
  });

  const { view, params } = parseHash();
  setView(view, params);
  renderStyles();
  renderStore();
  renderPublic();
  renderFont();
  renderCursor();
  renderCssView();
  applyLook();
  const addUrl = params.get('add');
  if (addUrl) {
    history.replaceState(null, '', location.pathname + location.search + '#styles');
    addSiteByUrl(addUrl);
  }
}

async function importFromUrl(url) {
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const text = await res.text();
    let name = url.split('/').filter(Boolean).pop().replace(/\.user\.css$/i, '') || 'Estilo importado';
    try { name = parseMetadata(text).meta.name || name; } catch {}
    state.styles.unshift({
      id: uid(), name, category: 'site', code: text, enabled: false, values: {},
      sourceUrl: url, createdAt: Date.now(), updatedAt: Date.now(),
    });
    await persist();
    renderStyles();
    toast(`"${name}" importado.`);
  } catch (e) {
    toast('Não foi possível importar: ' + e.message);
  }
}

init();
