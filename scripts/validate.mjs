#!/usr/bin/env node
// Valida estrutura, catálogo, manifest e sintaxe dos módulos da extensão.
import { readFile, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileForUrl, matchesUrl } from '../extension/lib/usercss.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];
let checks = 0;
const ok = (cond, msg) => { checks++; if (!cond) errors.push(msg); };

async function readJson(rel) {
  return JSON.parse(await readFile(path.join(root, rel), 'utf8'));
}

// 1. arquivos obrigatórios
const required = [
  'extension/manifest.json', 'extension/background.js', 'extension/popup.html', 'extension/popup.js',
  'extension/options.html', 'extension/options.js', 'extension/options.css', 'extension/popup.css',
  'extension/lib/usercss.js', 'extension/data/catalog.json',
  'extension/icons/icon16.png', 'extension/icons/icon48.png', 'extension/icons/icon128.png',
  'app/index.html', 'app/app.js', 'app/app.css', 'app/manifest.webmanifest', 'app/sw.js',
  'app/store.json', 'app/lib/usercss.js', '.github/workflows/pages.yml',
  'app/icons/icon192.png', 'app/icons/icon512.png',
  'catalog/store.json', 'catalog/sources/vsthemes.txt', 'catalog/themes/manifest.json',
  'scripts/build-catalog.mjs', 'scripts/cursor-visuals.mjs', 'scripts/serve.mjs',
  'package.json', 'README.md',
];
for (const rel of required) ok(existsSync(path.join(root, rel)), `arquivo ausente: ${rel}`);

// 2. manifest da extensão
const manifest = await readJson('extension/manifest.json');
ok(manifest.manifest_version === 3, 'manifest_version deve ser 3');
for (const key of ['background', 'action', 'options_page', 'icons']) ok(!!manifest[key], `manifest sem campo ${key}`);
const bgPath = manifest.background?.service_worker;
ok(bgPath && existsSync(path.join(root, 'extension', bgPath)), 'service worker do manifest não existe');
const extIcon = manifest.icons?.['128'];
ok(extIcon && existsSync(path.join(root, 'extension', extIcon)), 'ícone 128 do manifest não existe');

// 3. catálogo
const catalog = await readJson('catalog/store.json');
ok(Array.isArray(catalog.items) && catalog.items.length > 0, 'catálogo vazio');
const ids = new Set();
for (const item of catalog.items) {
  ok(typeof item.id === 'string' && item.id.length > 0, 'item sem id');
  ok(!ids.has(item.id), `id duplicado no catálogo: ${item.id}`);
  ids.add(item.id);
  ok(typeof item.name === 'string' && item.name.length > 0, `item sem nome: ${item.id}`);
  ok(Array.isArray(item.accents) && item.accents.length === 2, `item sem accents: ${item.id}`);
  if (item.source === 'vsthemes') {
    ok(/^https:\/\/vsthemes\.org\/en\/(wallpapers|skins|cursors)\//.test(item.sourceUrl), `URL VThemes inválida: ${item.sourceUrl}`);
    ok(item.installable === false, `item VThemes deve ser link externo: ${item.id}`);
  }
  if (item.kind === 'site-theme' && !item.urlOnly) ok(typeof item.code === 'string' && item.code.length > 0, `site-theme sem código: ${item.id}`);
}
ok(catalog.counts.total === catalog.items.length, 'counts.total divergente');
ok(catalog.counts.siteThemes + catalog.counts.vsthemes === catalog.items.length, 'counts parciais divergentes');

// 3b. Temas (Themes-websites convertidos para UserCSS global em catalog/themes/)
const themesManifest = await readJson('catalog/themes/manifest.json');
const manifestThemes = Array.isArray(themesManifest.themes) ? themesManifest.themes : [];
ok(manifestThemes.length === 15, `catalog/themes/manifest.json deve listar 15 Temas (achou ${manifestThemes.length})`);
const manifestFiles = new Set(manifestThemes.map((t) => t.file));
for (const t of manifestThemes) ok(existsSync(path.join(root, 'catalog/themes', t.file)), `arquivo de Tema ausente: ${t.file}`);
const siteThemeItems = catalog.items.filter((i) => i.kind === 'site-theme');
ok(siteThemeItems.length === manifestThemes.length, `catálogo deve ter ${manifestThemes.length} Temas (achou ${siteThemeItems.length})`);
ok(catalog.items.every((i) => i.source === 'vsthemes' || i.source === 'repo'), 'item com fonte desconhecida no catálogo');
for (const item of siteThemeItems) {
  ok(item.source === 'repo', `Tema deve vir do repositório: ${item.id}`);
  ok(item.installable === true, `Tema deve ser instalável: ${item.id}`);
  ok(typeof item.code === 'string' && item.code.length > 0, `Tema sem código: ${item.id}`);
  ok(!/@-moz-document/i.test(item.code || ''), `Tema ainda restrito por @-moz-document: ${item.id}`);
  ok(typeof item.sourceUrl === 'string' && item.sourceUrl.startsWith('catalog/themes/'), `Tema com sourceUrl inválida: ${item.id}`);
  ok(manifestFiles.has(String(item.sourceUrl).replace(/^catalog\/themes\//, '')), `Tema fora do manifest: ${item.id}`);
  ok(item.global === true && Array.isArray(item.domains) && item.domains.length === 0, `Tema deve ter escopo global: ${item.id}`);
  const res = compileForUrl(item.code || '', 'https://exemplo.com/qualquer-pagina', {});
  ok(res.matched === true && String(res.css || '').trim().length > 0, `Tema não compila para qualquer site: ${item.id}`);
  ok(matchesUrl(item.code || '', 'https://outro.site.test/x') === true, `Tema não vale para todos os sites: ${item.id}`);
}
ok(catalog.items.filter((i) => i.source === 'repo').every((i) => i.kind === 'site-theme'), 'itens do repositório devem ser Temas (site-theme)');

// 3c. pack de cursores: 24 links VThemes (7 principais + 17 loja), cada um com SVG próprio
const cursorItems = catalog.items.filter((i) => i.kind === 'cursor');
ok(cursorItems.length === 24, `catálogo deve ter 24 cursores VThemes (achou ${cursorItems.length})`);
const cursorSvgs = new Set();
for (const item of cursorItems) {
  ok(item.source === 'vsthemes', `cursor deve ser VThemes: ${item.id}`);
  ok(item.section === 'cursors-principais' || item.section === 'cursors-loja', `cursor em seção inválida: ${item.id}`);
  ok(typeof item.cursor?.svg === 'string' && item.cursor.svg.startsWith('<svg') && item.cursor.svg.endsWith('</svg>'), `cursor sem SVG próprio: ${item.id}`);
  ok(Number.isFinite(item.cursor?.hx) && Number.isFinite(item.cursor?.hy), `cursor sem hotspot: ${item.id}`);
  if (item.cursor?.svg) cursorSvgs.add(item.cursor.svg);
}
ok(cursorSvgs.size === cursorItems.length, `cursores repetidos: ${cursorSvgs.size} SVGs para ${cursorItems.length} itens`);
ok(cursorItems.filter((i) => i.section === 'cursors-principais').length === 7, 'devem existir 7 cursores principais');
ok(cursorItems.filter((i) => i.section === 'cursors-loja').length === 17, 'devem existir 17 cursores da loja');

const sourceLines = (await readFile(path.join(root, 'catalog/sources/vsthemes.txt'), 'utf8'))
  .split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
const sourceUrls = new Set(sourceLines.map((l) => l.split(';').map((s) => s.trim())[2]));
ok(sourceLines.every((l) => l.split(';').length === 3), 'linha de fonte VThemes fora do formato categoria;secao;url');
for (const url of sourceUrls) ok(catalog.items.some((i) => i.sourceUrl === url), `URL da fonte fora do catálogo: ${url}`);
const vsCount = catalog.items.filter((i) => i.source === 'vsthemes').length;
ok(vsCount === sourceUrls.size, `esperados ${sourceUrls.size} itens VThemes, encontrados ${vsCount}`);

// 4. cópias embutidas (extensão e app) idênticas ao catálogo/fonte
const extCatalog = await readJson('extension/data/catalog.json');
const appCatalog = await readJson('app/store.json');
ok(extCatalog.items.length === catalog.items.length, 'extension/data/catalog.json desatualizado (rode npm run catalog)');
ok(appCatalog.items.length === catalog.items.length, 'app/store.json desatualizado (rode npm run catalog)');
ok(extCatalog.items.filter((i) => i.kind === 'site-theme').length === siteThemeItems.length, 'extension/data/catalog.json sem os Temas atualizados');
ok(appCatalog.items.filter((i) => i.kind === 'site-theme').length === siteThemeItems.length, 'app/store.json sem os Temas atualizados');
const [extParser, appParser] = await Promise.all([
  readFile(path.join(root, 'extension/lib/usercss.js'), 'utf8'),
  readFile(path.join(root, 'app/lib/usercss.js'), 'utf8'),
]);
ok(extParser === appParser, 'app/lib/usercss.js diferente de extension/lib/usercss.js (rode npm run catalog)');

// 4b. nenhuma referência a localhost no app ou na extensão
for (const rel of ['app/index.html', 'app/app.js', 'app/app.css', 'app/sw.js', 'app/manifest.webmanifest', 'extension/options.html', 'extension/options.js', 'extension/popup.js']) {
  const text = await readFile(path.join(root, rel), 'utf8');
  ok(!/localhost|127\.0\.0\.1/.test(text), `${rel} contém referência a localhost`);
}

// 5. ícones PNG válidos
for (const rel of ['extension/icons/icon16.png', 'extension/icons/icon48.png', 'extension/icons/icon128.png', 'app/icons/icon192.png', 'app/icons/icon512.png']) {
  if (!existsSync(path.join(root, rel))) continue;
  const buf = await readFile(path.join(root, rel));
  ok(buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), `PNG inválido: ${rel}`);
}

// 6. sintaxe dos scripts JS (módulos ES)
const jsFiles = [
  'extension/background.js', 'extension/popup.js', 'extension/options.js', 'extension/lib/usercss.js',
  'app/app.js', 'app/sw.js', 'scripts/build-catalog.mjs', 'scripts/cursor-visuals.mjs', 'scripts/serve.mjs', 'scripts/make-icons.mjs',
];
for (const rel of jsFiles) {
  try { execFileSync(process.execPath, ['--check', path.join(root, rel)], { stdio: 'pipe' }); }
  catch (e) { errors.push(`erro de sintaxe em ${rel}: ${String(e.stderr || e).slice(0, 300)}`); }
  checks++;
}

// 7. referências locais nos HTMLs
for (const rel of ['extension/popup.html', 'extension/options.html', 'app/index.html']) {
  const html = await readFile(path.join(root, rel), 'utf8');
  const re = /(?:src|href)="([^"#?:]+\.(?:js|css|json|png|webmanifest|webp))"/g;
  let m;
  while ((m = re.exec(html))) {
    const target = path.join(path.dirname(path.join(root, rel)), m[1]);
    ok(existsSync(target), `${rel} referencia arquivo inexistente: ${m[1]}`);
  }
}

// 8. README e serve
ok(existsSync(path.join(root, 'README.md')), 'README ausente');

if (errors.length) {
  console.error(`validate: ${errors.length} problema(s) em ${checks} verificações`);
  for (const e of errors) console.error(' - ' + e);
  process.exit(1);
}
console.log(`validate: OK — ${checks} verificações, ${catalog.items.length} itens no catálogo (${catalog.counts.siteThemes} site-themes, ${vsCount} VThemes).`);
