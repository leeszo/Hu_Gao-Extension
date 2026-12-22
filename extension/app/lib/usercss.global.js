/* gerado por scripts/build-catalog.mjs — não editar */
(function () {
// Núcleo compartilhado: lê estilos no formato Stylus/UserCSS, resolve variáveis
// e compila o CSS que realmente combina com a URL atual.
// Funciona no service worker da extensão, no popup/options e nos testes em Node.

const META_RE = /\/\*\s*==UserStyle==([\s\S]*?)==\/UserStyle==\s*\*\//;
// aceita também o token escapado `/*[[nome]]*\/` (convenção do Stylus dentro do bloco de metadados)
const TOKEN_RE = /\/\*\[\[\s*([\w-]+)\s*\]\]\*\\?\//g;

function unquote(s) {
  const t = s.trim();
  if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) {
    return t.slice(1, -1).replace(/\\"/g, '"');
  }
  return t;
}

function parseMetadata(code) {
  const meta = { name: '', namespace: '', version: '', description: '', author: '', license: '' };
  const m = META_RE.exec(code || '');
  if (!m) return { meta, vars: [] };
  const lines = m[1].split(/\r?\n/);
  const vars = [];
  const seen = new Set();

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line.startsWith('@')) continue;

    const varLine = line.match(/^@(var|advanced)\s+(\w+)\s+([\w-]+)\s+(?:"([^"]*)"|'([^']*)')\s*(.*)$/);
    if (varLine) {
      const type = varLine[2].toLowerCase();
      const name = varLine[3];
      let label = varLine[4] ?? varLine[5] ?? name;
      const rest = varLine[6] ?? '';

      if (type === 'dropdown' && rest.trim().startsWith('{')) {
        // bloco multi-linha: coleta opções até a chave de fechamento
        let block = rest.trim().slice(1);
        let depth = (rest.match(/\{/g) || []).length - (rest.match(/\}/g) || []).length;
        if (depth < 1) depth = 1;
        while (depth > 0 && i + 1 < lines.length) {
          const next = lines[++i];
          depth += (next.match(/\{/g) || []).length - (next.match(/\}/g) || []).length;
          block += '\n' + next;
        }
        block = block.replace(/\}\s*$/, '');
        const options = [];
        const optRe = /(\w[\w-]*)\s+"([^"]*)"\s*<<<EOT([\s\S]*?)EOT;/g;
        let o;
        while ((o = optRe.exec(block))) {
          let isDefault = false;
          let lbl = o[2];
          if (lbl.endsWith('*')) { isDefault = true; lbl = lbl.slice(0, -1); }
          options.push({ key: o[1], label: lbl, value: o[3].trim().replace(/\s*$/, ''), isDefault });
        }
        if (!options.length) continue;
        const def = options.find((x) => x.isDefault) || options[0];
        if (!seen.has(name)) {
          seen.add(name);
          vars.push({ name, type: 'select', label, value: def.value, options: options.map((x) => ({ label: x.label, value: x.value })) });
        }
        continue;
      }

      let value = rest.trim();
      if (type === 'number') value = value.match(/^-?\d+(\.\d+)?/)?.[0] ?? '0';
      else if (type === 'checkbox') value = value.startsWith('1') ? '1' : '0';
      else if (type === 'select') {
        const opts = [...value.matchAll(/^\s*(\S+)/g)].map((x) => x[1]);
        value = opts[0] ? unquote(opts[0]) : '';
      } else value = unquote(value.replace(/;.*$/, ''));
      if (!seen.has(name)) {
        seen.add(name);
        vars.push({ name, type, label, value });
      }
      continue;
    }

    const kv = line.match(/^@(\w+)\s+(.*)$/);
    if (!kv) continue;
    const key = kv[1];
    if (key in meta) meta[key] = unquote(kv[2].replace(/\s*\/\/.*$/, ''));
  }
  return { meta, vars };
}

// Separa os argumentos de @-moz-document respeitando parênteses e aspas.
function splitConditions(selector) {
  const out = [];
  let depth = 0, quote = '', cur = '';
  for (const ch of selector) {
    if (quote) {
      cur += ch;
      if (ch === quote) quote = '';
    } else if (ch === '"' || ch === "'") { quote = ch; cur += ch; }
    else if (ch === '(') { depth++; cur += ch; }
    else if (ch === ')') { depth--; cur += ch; }
    else if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = ''; }
    else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

function parseBlocks(code) {
  const blocks = [];
  if (!code) return blocks;
  const re = /@-moz-document\s+([^{]+)\{/g;
  let m;
  while ((m = re.exec(code))) {
    const start = re.lastIndex;
    let depth = 1, quote = '', i = start;
    for (; i < code.length && depth > 0; i++) {
      const ch = code[i];
      if (quote) { if (ch === quote && code[i - 1] !== '\\') quote = ''; }
      else if (ch === '"' || ch === "'") quote = ch;
      else if (ch === '{') depth++;
      else if (ch === '}') depth--;
    }
    blocks.push({
      conditions: splitConditions(m[1]),
      body: code.slice(start, depth === 0 ? i - 1 : i),
    });
    re.lastIndex = i;
  }
  return blocks;
}

function conditionMatches(cond, url) {
  const u = typeof url === 'string' ? new URL(url) : url;
  const fn = cond.match(/^(domain|url-prefix|url|regexp)\s*\((.*)\)$/i);
  if (fn) {
    const kind = fn[1].toLowerCase();
    const arg = unquote(fn[2].trim());
    try {
      if (kind === 'domain') {
        const host = arg.replace(/^https?:\/\//, '').replace(/\/.*$/, '').toLowerCase();
        const h = u.hostname.toLowerCase();
        return h === host || h.endsWith('.' + host);
      }
      if (kind === 'url-prefix') return u.href.startsWith(arg);
      if (kind === 'url') return u.href === arg;
      if (kind === 'regexp') return new RegExp(arg).test(u.href);
    } catch { return false; }
  }
  const bare = unquote(cond);
  if (!bare) return false;
  if (bare.startsWith('http')) return u.href.startsWith(bare);
  const host = u.hostname.toLowerCase(), b = bare.toLowerCase().replace(/^www\./, '');
  return host === b || host.endsWith('.' + b);
}

function matchesUrl(code, url) {
  if (!code) return false;
  const blocks = parseBlocks(code);
  if (!blocks.length) return true;
  let u;
  try { u = new URL(url); } catch { return false; }
  return blocks.some((b) => b.conditions.some((c) => conditionMatches(c, u)));
}

function applyVars(code, values = {}) {
  let out = code || '';
  for (let pass = 0; pass < 3; pass++) {
    const next = out.replace(TOKEN_RE, (whole, name) => {
      if (values[name] !== undefined) return String(values[name]);
      return whole;
    });
    if (next === out) break;
    out = next;
  }
  return out.replace(TOKEN_RE, '');
}

function resolveValues(vars, overrides = {}) {
  const values = {};
  for (const v of vars) values[v.name] = overrides[v.name] !== undefined ? String(overrides[v.name]) : v.value;
  // valores que contêm tokens de outras variáveis (ex.: dropdown "Custom")
  const resolved = { ...values };
  for (let pass = 0; pass < 3; pass++) {
    for (const k of Object.keys(resolved)) {
      resolved[k] = resolved[k].replace(TOKEN_RE, (whole, name) => (resolved[name] !== undefined ? resolved[name] : ''));
    }
  }
  // token dentro de um valor "custom" que aponte para o próprio valor não deve sumir
  for (const k of Object.keys(resolved)) if (!resolved[k].trim() && values[k].trim()) resolved[k] = values[k];
  return resolved;
}

/**
 * Compila o estilo para uma URL.
 * @returns {{css:string, matched:boolean, blocks:number}}
 */
function compileForUrl(code, url, values = {}) {
  const { vars } = parseMetadata(code);
  const resolved = resolveValues(vars, values);
  const blocks = parseBlocks(code);
  if (!blocks.length) {
    const stripped = (code || '').replace(META_RE, '');
    return { css: applyVars(stripped, resolved), matched: true, blocks: 0 };
  }
  let u;
  try { u = new URL(url); } catch { return { css: '', matched: false, blocks: blocks.length }; }
  const parts = blocks
    .filter((b) => b.conditions.some((c) => conditionMatches(c, u)))
    .map((b) => applyVars(b.body, resolved).trim())
    .filter(Boolean);
  return { css: parts.join('\n\n'), matched: parts.length > 0, blocks: blocks.length };
}

/** Converte um estilo Stylus para UserCSS exportável (não altera o original). */
function normalizeUsercss(code, fallbackName = 'Novo estilo') {
  let out = (code || '').trim();
  if (!META_RE.test(out)) {
    out = `/* ==UserStyle==\n@name         ${fallbackName}\n@namespace    hugao-extension\n@version      1.0.0\n==/UserStyle== */\n\n${out}`;
  }
  return out + '\n';
}

/** CSS de cursor customizado para injetar em qualquer site. */
function cursorCss(dataUri, hotspot = '2 2') {
  const [x, y] = hotspot.split(' ').map(Number);
  const hx = Number.isFinite(x) ? x : 2, hy = Number.isFinite(y) ? y : 2;
  return [
    `* , *::before, *::after {`,
    `  cursor: url("${dataUri}") ${hx} ${hy}, auto !important;`,
    `}`,
  ].join('\n');
}

// Pack completo: aplica cada estado do cursor (normal, link, texto, ocupado,
// precisão, mover, redimensionar, proibido, ajuda) no elemento certo.
function cursorPackCss(pack, fallback = 'auto') {
  if (!Array.isArray(pack) || !pack.length) return '';
  const state = (id) => pack.find((s) => s.state === id);
  const at = (s) => `url("data:image/svg+xml,${encodeURIComponent(s.svg)}") ${s.hx} ${s.hy}`;
  const d = state('default') || pack[0];
  const out = [`*, *::before, *::after { cursor: ${at(d)}, ${fallback} !important; }`];
  const p = state('pointer');
  if (p) out.push(`a, button, [role="button"], summary, label, select, input[type="checkbox"], input[type="radio"] { cursor: ${at(p)}, pointer !important; }`);
  const t = state('text');
  if (t) out.push(`input:not([type="button"]):not([type="submit"]):not([type="checkbox"]):not([type="radio"]):not([type="range"]), textarea, [contenteditable="true"] { cursor: ${at(t)}, text !important; }`);
  const w = state('wait');
  if (w) out.push(`[aria-busy="true"], .loading, progress { cursor: ${at(w)}, wait !important; }`);
  const na = state('not-allowed');
  if (na) out.push(`[disabled], :disabled, [aria-disabled="true"] { cursor: ${at(na)}, not-allowed !important; }`);
  const mv = state('move');
  if (mv) out.push(`[draggable="true"] { cursor: ${at(mv)}, move !important; }`);
  const ch = state('crosshair');
  if (ch) out.push(`img[usemap] { cursor: ${at(ch)}, crosshair !important; }`);
  const ew = state('ew');
  if (ew) out.push(`input[type="range"] { cursor: ${at(ew)}, ew-resize !important; }`);
  const help = state('help');
  if (help) out.push(`abbr[title], dfn[title] { cursor: ${at(help)}, help !important; }`);
  return out.join('\n');
}

window.UserCSS = { parseMetadata, parseBlocks, matchesUrl, applyVars, compileForUrl, normalizeUsercss, cursorCss, cursorPackCss };
})();
