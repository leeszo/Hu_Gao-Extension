import { parseMetadata, parseBlocks, normalizeUsercss, matchesUrl } from './lib/usercss.js';
import { normalizeHost, siteHostForItem, hostFromStyle, siteIconEl } from './lib/siteIcons.js';

const KEY = 'styles';
const $ = (s) => document.querySelector(s);

const state = {
  styles: [],
  catalog: null,
  view: 'styles',
  editingId: null,
  editorValues: {},
  storeKind: 'all',
  storeQuery: '',
};

const VIEW_META = {
  styles: ['Estilos', 'Ative, edite e gerencie seus temas por site.'],
  store: ['Loja', 'Catálogo gratuito de temas de site, wallpapers, skins e cursores.'],
  editor: ['Editor', 'Escreva UserCSS com variáveis, salve e teste no site.'],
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
  if (style.category === 'cursor') return 'Todos os sites (cursor)';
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
    const icon = s.category === 'cursor'
      ? h('div', { class: 'swatch' })
      : siteIconEl(hostFromStyle(s), s.name || '?', 'swatch');
    list.append(h('div', { class: 'style-card' + (s.category === 'cursor' ? ' cursor' : '') },
      icon,
      h('div', { class: 'info' },
        h('div', { class: 'title' }, s.name || 'Sem nome',
          h('span', { class: 'pill' }, s.category === 'cursor' ? 'cursor' : 'site'),
          s.sourceUrl ? h('span', { class: 'pill' }, 'repo/loja') : null),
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
@namespace    stylus-themes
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

/* ---------- loja ---------- */

const KIND_CHIPS = [
  ['all', 'Tudo'],
  ['site-theme', 'Temas de site'],
  ['wallpaper', 'Wallpapers'],
  ['live-wallpaper', 'Rotativos'],
  ['discord-skin', 'Skins Discord'],
  ['cursor', 'Cursores'],
];

function renderStore() {
  const catalog = state.catalog;
  const grid = $('#storeGrid');
  if (!catalog) { grid.innerHTML = '<div class="empty-state">Carregando catálogo…</div>'; return; }

  const chips = $('#kindChips');
  chips.innerHTML = '';
  for (const [kind, label] of KIND_CHIPS) {
    const count = kind === 'all' ? catalog.items.length : catalog.items.filter((i) => i.kind === kind).length;
    chips.append(h('button', {
      class: 'chip' + (state.storeKind === kind ? ' active' : ''),
      onclick: () => { state.storeKind = kind; renderStore(); },
    }, `${label} (${count})`));
  }

  const q = state.storeQuery.toLowerCase();
  const items = catalog.items.filter((i) => {
    if (state.storeKind !== 'all' && i.kind !== state.storeKind) return false;
    if (!q) return true;
    return `${i.name} ${i.kindLabel} ${i.section} ${(i.tags || []).join(' ')} ${(i.domains || []).join(' ')}`.toLowerCase().includes(q);
  });

  grid.innerHTML = '';
  if (!items.length) {
    grid.append(h('div', { class: 'empty-state' }, 'Nada encontrado.'));
    return;
  }

  const installedIds = new Set(state.styles.map((s) => s.sourceId).filter(Boolean));
  const frag = document.createDocumentFragment();
  for (const item of items) {
    const installed = installedIds.has(item.id);
    const actions = [];
    if (item.kind === 'site-theme') {
      actions.push(h('button', {
        class: 'btn small' + (installed ? '' : ' primary'),
        disabled: installed,
        onclick: (e) => installCatalogItem(item, e.currentTarget),
      }, installed ? 'Instalado' : 'Instalar'));
    }
    actions.push(h('a', { class: 'btn small ghost', href: item.source === 'vsthemes' ? item.sourceUrl : `https://github.com/leeszo/Stylus-Themes-Websites/blob/main/${encodeURI(item.sourceUrl)}`, target: '_blank', rel: 'noopener' },
      item.source === 'vsthemes' ? 'Ver no VThemes' : 'Ver no repo'));

    const metaBits = [item.kindLabel, item.section, ...(item.tags || []).slice(0, 2)];
    const isSiteTheme = item.kind === 'site-theme';
    const host = isSiteTheme ? siteHostForItem(item) : '';
    const thumb = h('div', { class: 'theme-thumb' + (isSiteTheme ? ' has-ico' : ''), style: `--c1:${item.accents?.[0] || '#6366f1'};--c2:${item.accents?.[1] || '#a855f7'}` },
      isSiteTheme ? siteIconEl(host, item.name, 'store-ico', { c1: item.accents?.[0], c2: item.accents?.[1] }) : null,
      h('span', { class: 'kind' }, item.kindLabel));
    frag.append(h('article', { class: 'theme-card' },
      thumb,
      h('div', { class: 'theme-body' },
        h('div', { class: 'theme-name' }, item.name),
        h('div', { class: 'theme-meta' }, metaBits.map((m) => h('span', {}, m))),
        item.domains?.length ? h('div', { class: 'theme-meta' }, h('span', {}, item.domains.join(', '))) : null,
        h('div', { class: 'theme-actions' }, actions))));
  }
  grid.append(frag);
}

async function installCatalogItem(item, btn) {
  if (state.styles.some((s) => s.sourceId === item.id)) { toast('Já instalado.'); return; }
  let code = item.code;
  try {
    if (!code && item.urlOnly) {
      btn.disabled = true;
      btn.textContent = 'Baixando…';
      const res = await fetch(item.sourceUrl);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      code = await res.text();
    }
  } catch (e) {
    toast('Falha ao baixar o .user.css: ' + e.message);
    btn.disabled = false;
    btn.textContent = 'Instalar';
    return;
  }
  const style = {
    id: uid(), name: item.name, category: 'site', code: code || '', enabled: true,
    host: item.kind === 'site-theme' ? siteHostForItem(item) : '',
    sourceId: item.id, sourceUrl: item.sourceUrl, values: {}, createdAt: Date.now(), updatedAt: Date.now(),
  };
  state.styles.unshift(style);
  await persist();
  renderStyles();
  renderStore();
  toast(`"${item.name}" instalado e ativado.`);
}

/* ---------- backup / dados ---------- */

function seedFromCatalog() {
  if (!state.catalog) return [];
  const existing = new Set(state.styles.map((s) => s.sourceId).filter(Boolean));
  return state.catalog.items
    .filter((i) => i.kind === 'site-theme' && !i.urlOnly && i.code && (i.section === 'principais' || i.section === 'loja') && !existing.has(i.id))
    .map((i) => ({
      id: uid(), name: i.name, category: 'site', code: i.code, enabled: true,
      host: siteHostForItem(i),
      sourceId: i.id, sourceUrl: i.sourceUrl, values: {}, createdAt: Date.now(), updatedAt: Date.now(),
    }));
}

async function restoreSeeds() {
  const seeds = seedFromCatalog();
  if (!seeds.length) { toast('Os exemplos já estão instalados.'); return; }
  state.styles.push(...seeds);
  await persist();
  renderStyles();
  renderStore();
  toast(`${seeds.length} exemplos restaurados e ativados.`);
}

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

let catalogPromise = null;
async function ensureCatalog() {
  if (state.catalog) return state.catalog;
  if (!catalogPromise) {
    catalogPromise = fetch(chrome.runtime.getURL('data/catalog.json'))
      .then((res) => res.json())
      .then((cat) => { state.catalog = cat; renderStore(); return cat; })
      .catch(() => null)
      .finally(() => { catalogPromise = null; });
  }
  return catalogPromise;
}

async function addSiteByUrl(rawUrl) {
  const parsed = parseSiteUrl(rawUrl);
  if (!parsed) { toast('URL inválida. Ex.: exemplo.com'); return; }
  const { host, href } = parsed;
  const catalog = await ensureCatalog();
  const item = (catalog?.items || []).find((i) => {
    if (i.kind !== 'site-theme') return false;
    const byDomain = (i.domains || []).some((d) => {
      const dh = normalizeHost(d);
      return dh.includes('.') && (host === dh || host.endsWith('.' + dh));
    });
    return byDomain || (i.code && matchesUrl(i.code, href));
  });

  if (item) {
    const existing = state.styles.find((s) => s.sourceId === item.id);
    if (existing) {
      if (!existing.enabled) {
        existing.enabled = true;
        existing.updatedAt = Date.now();
        await persist();
        renderStyles();
        renderStore();
        toast(`"${item.name}" ativado para ${host}.`);
      } else {
        toast(`"${item.name}" já está ativo para ${host}.`);
      }
      return;
    }
    let code = item.code;
    if (!code && item.urlOnly) {
      try {
        const res = await fetch(item.sourceUrl);
        if (!res.ok) throw new Error('HTTP ' + res.status);
        code = await res.text();
      } catch (e) {
        toast(`Falha ao baixar "${item.name}": ${e.message}`);
        return;
      }
    }
    if (!code) code = templateForHost(host);
    state.styles.unshift({
      id: uid(), name: item.name, category: 'site', code, enabled: true,
      host: siteHostForItem(item) || host,
      sourceId: item.id, sourceUrl: item.sourceUrl, values: {}, createdAt: Date.now(), updatedAt: Date.now(),
    });
    await persist();
    renderStyles();
    renderStore();
    toast(`"${item.name}" instalado e ativado para ${host}.`);
    return;
  }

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
  const data = await chrome.storage.local.get(KEY);
  state.styles = Array.isArray(data[KEY]) ? data[KEY] : [];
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
    download('stylus-themes-backup.json', JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), styles: state.styles }, null, 2), 'application/json');
  });
  $('#bkFile').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (file) await importBackupFile(file);
    e.target.value = '';
  });
  $('#bkSeeds').addEventListener('click', restoreSeeds);
  $('#bkClear').addEventListener('click', async () => {
    if (!confirm('Apagar TODOS os estilos locais?')) return;
    state.styles = [];
    await persist();
    renderStyles();
    renderStore();
    toast('Estilos apagados.');
  });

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
