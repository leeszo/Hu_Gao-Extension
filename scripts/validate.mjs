#!/usr/bin/env node
// Valida estrutura, catálogo, manifest e sintaxe dos módulos da extensão.
import { readFile, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileForUrl, matchesUrl, parseMetadata } from '../extension/lib/usercss.js';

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
  'extension/app/index.html', 'extension/app/app.js', 'extension/app/app.css', 'extension/app/manifest.webmanifest', 'extension/app/sw.js',
  'extension/app/store.json', 'extension/app/lib/usercss.js', 'extension/newtab.html', 'extension/newtab.css', '.github/workflows/pages.yml',
  'extension/Backgrounds/Videos/hu-tao.jpg', 'extension/assets/hu-gao-face.png',
  'extension/app/icons/icon192.png', 'extension/app/icons/icon512.png',
  'catalog/store.json', 'catalog/sources/curated.txt', 'catalog/themes/manifest.json',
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
ok(existsSync(path.join(root, 'extension/newtab.html')) && existsSync(path.join(root, 'extension/newtab.css')), 'nova aba Hu Gao ausente');
ok(!manifest.chrome_url_overrides?.newtab, 'a nova aba Hu Gao deve ser opcional, sem chrome_url_overrides');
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
    ok(typeof item.previewImage === 'string' && item.previewImage.length > 0, `item VThemes sem banner: ${item.id}`);
    if (item.kind === 'cursor') {
      ok(item.installable === true, `cursor pack deve ser instalável: ${item.id}`);
      ok(Array.isArray(item.cursor?.pack) && item.cursor.pack.length >= 10, `cursor pack incompleto: ${item.id}`);
    } else if (item.code) {
      ok(item.installable === true, `item VThemes com CSS deve ser instalável: ${item.id}`);
      ok(!/@-moz-document[^d]/i.test(item.code) || /@-moz-document\s+domain/.test(item.code), `migração com escopo inválido: ${item.id}`);
      ok(typeof item.originalCode === 'string' && item.originalCode.length > 0, `CSS original não preservado: ${item.id}`);
    } else {
      ok(item.needsFinish === true && item.installable === false, `item sem CSS deve estar em "precisa finalizar": ${item.id}`);
    }
  }
  if (item.kind === 'site-theme' && !item.urlOnly) ok(typeof item.code === 'string' && item.code.length > 0, `site-theme sem código: ${item.id}`);
}
ok(catalog.counts.total === catalog.items.length, 'counts.total divergente');
ok(catalog.counts.siteThemes + catalog.counts.vsthemes === catalog.items.length, 'counts parciais divergentes');

// 3b. Temas (Themes-websites convertidos para UserCSS global em catalog/themes/)
const themesManifest = await readJson('catalog/themes/manifest.json');
const manifestThemes = Array.isArray(themesManifest.themes) ? themesManifest.themes : [];
ok(manifestThemes.length === 16, `catalog/themes/manifest.json deve listar 16 Temas públicos (achou ${manifestThemes.length})`);
const manifestFiles = new Set(manifestThemes.map((t) => t.file));
for (const t of manifestThemes) {
  ok(existsSync(path.join(root, 'catalog/themes', t.file)), `arquivo de Tema ausente: ${t.file}`);
  ok(typeof t.postedBy === 'string' && t.postedBy.length > 0, `Tema público sem postedBy no manifest: ${t.slug}`);
  ok(typeof t.author === 'string' && t.author.length > 0, `Tema público sem author no manifest: ${t.slug}`);
  ok(typeof t.postedAt === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t.postedAt), `Tema público sem postedAt no manifest: ${t.slug}`);
  ok(Number.isFinite(Number(t.likes)) && Number(t.likes) >= 0, `Tema público com likes inválido no manifest: ${t.slug}`);
  ok(Number.isFinite(Number(t.installs)) && Number(t.installs) >= 0, `Tema público com installs inválido no manifest: ${t.slug}`);
  ok(typeof t.postId === 'string' && t.postId.length > 0, `Tema público sem postId no manifest: ${t.slug}`);
  ok(typeof t.badge === 'string' && t.badge.length > 0, `Tema público sem badge no manifest: ${t.slug}`);
  ok(Array.isArray(t.tags) && t.tags.length > 0, `Tema público sem tags no manifest: ${t.slug}`);
}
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
  ok(typeof item.postedBy === 'string' && item.postedBy.length > 0, `Tema público sem postedBy: ${item.id}`);
  ok(typeof item.handle === 'string' && item.handle.length > 0, `Tema público sem handle: ${item.id}`);
  ok(typeof item.postedAt === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.postedAt), `Tema público sem postedAt: ${item.id}`);
  ok(Number.isFinite(Number(item.likes)) && Number(item.likes) >= 0, `Tema público com likes inválido: ${item.id}`);
  ok(Number.isFinite(Number(item.installs)) && Number(item.installs) >= 0, `Tema público com installs inválido: ${item.id}`);
  ok(typeof item.postId === 'string' && item.postId.startsWith('post-'), `Tema público sem postId: ${item.id}`);
  ok(typeof item.badge === 'string' && item.badge.length > 0, `Tema público sem badge: ${item.id}`);
  ok(Array.isArray(item.tags) && item.tags.length > 0 && item.tags.every((t) => typeof t === 'string' && t.length > 0), `Tema público sem tags: ${item.id}`);
  ok(item.kindLabel === 'Temas públicos', `Tema público com kindLabel errado: ${item.id}`);
  const res = compileForUrl(item.code || '', 'https://exemplo.com/qualquer-pagina', {});
  ok(res.matched === true && String(res.css || '').trim().length > 0, `Tema não compila para qualquer site: ${item.id}`);
  ok(!/\/\*\[\[/.test(String(res.css || '')), `Tema deixou token de variável sem resolver: ${item.id}`);
  ok(matchesUrl(item.code || '', 'https://outro.site.test/x') === true, `Tema não vale para todos os sites: ${item.id}`);
  const { vars, meta } = parseMetadata(item.code || '');
  ok(meta.name.length > 0, `Tema público sem @name: ${item.id}`);
  if (item.slug === 'discord-xibata') {
    ok(meta.name === 'Hu Tao × Discord', 'Hu Tao × Discord deve manter @name');
    ok(/maykotto/i.test(meta.author || ''), 'Hu Tao × Discord deve creditar o autor original (maykotto)');
    for (const v of ['bg', 'bg-custom', 'bg-overlay', 'bg-blur', 'bg-bright', 'popupcolor', 'themecolor', 'icon', 'icon-custom', 'top-bar', 'font']) {
      ok(vars.some((x) => x.name === v), `Hu Tao × Discord sem variável @advanced: ${v}`);
    }
    const custom = compileForUrl(item.code, 'https://exemplo.com/', {
      bg: 'https://meu.site/fundo.png', 'bg-custom': 'https://meu.site/fundo.png', 'bg-overlay': '#11223380',
      'bg-blur': 'backdrop-filter: blur(5px);', 'bg-bright': 'filter: brightness(100%);',
      popupcolor: 'rgba(1, 2, 3, 0.5)', themecolor: '#ff00ff', icon: 'https://meu.site/icon.png',
      'icon-custom': 'https://meu.site/icon.png', 'top-bar': '.d-header{display:none!important}', font: 'Consolas',
    });
    ok(!/\/\*\[\[/.test(custom.css), 'Hu Tao × Discord deixou token sem resolver com valores custom');
    ok(custom.css.includes('https://meu.site/fundo.png'), 'Hu Tao × Discord não usa bg custom');
    ok(custom.css.includes('Consolas'), 'Hu Tao × Discord não usa a fonte escolhida');
    ok(custom.css.includes('rgba(1, 2, 3, 0.5)'), 'Hu Tao × Discord não usa popupcolor');
  }
}
ok(siteThemeItems.some((i) => i.id === 'site-theme:discord-xibata'), 'catálogo sem o tema padrão Hu Tao × Discord');
ok(catalog.items.filter((i) => i.source === 'repo').every((i) => i.kind === 'site-theme'), 'itens do repositório devem ser Temas (site-theme)');

// 3c. pack de cursores: cada link vira um pack completo (estados do CSS) com SVG próprio
const cursorItems = catalog.items.filter((i) => i.kind === 'cursor');
ok(cursorItems.length === catalog.counts.cursors, `catálogo deve ter ${catalog.counts.cursors} cursor packs (achou ${cursorItems.length})`);
const cursorSvgs = new Set();
const packStates = new Set();
for (const item of cursorItems) {
  ok(item.source === 'vsthemes', `cursor deve ser VThemes: ${item.id}`);
  ok(item.group === 'Cursores', `cursor em grupo inválido: ${item.id}`);
  ok(typeof item.cursor?.svg === 'string' && item.cursor.svg.startsWith('<svg') && item.cursor.svg.endsWith('</svg>'), `cursor sem SVG próprio: ${item.id}`);
  ok(Number.isFinite(item.cursor?.hx) && Number.isFinite(item.cursor?.hy), `cursor sem hotspot: ${item.id}`);
  ok(Array.isArray(item.cursor?.pack) && item.cursor.pack.length >= 10, `cursor sem pack completo: ${item.id}`);
  for (const s of item.cursor.pack || []) {
    ok(typeof s.state === 'string' && s.svg.startsWith('<svg'), `estado de pack inválido: ${item.id}/${s.state}`);
    packStates.add(s.state);
  }
  if (item.cursor?.svg) cursorSvgs.add(item.cursor.svg);
}
ok(cursorSvgs.size === cursorItems.length, `cursores repetidos: ${cursorSvgs.size} SVGs para ${cursorItems.length} itens`);
ok(packStates.has('pointer') && packStates.has('text') && packStates.has('wait') && packStates.has('not-allowed'), 'packs sem os estados principais (link, texto, ocupado, proibido)');

const curatedLines = (await readFile(path.join(root, 'catalog/sources/curated.txt'), 'utf8'))
  .split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
const curatedUrls = new Set(curatedLines);
for (const url of curatedUrls) ok(catalog.items.some((i) => i.sourceUrl === url), `URL da fonte fora do catálogo: ${url}`);
const vsCount = catalog.items.filter((i) => i.source === 'vsthemes').length;
ok(vsCount === curatedUrls.size, `esperados ${curatedUrls.size} itens VThemes, encontrados ${vsCount}`);

// 4. cópias embutidas (extensão e app) idênticas ao catálogo/fonte
const extCatalog = await readJson('extension/data/catalog.json');
const appCatalog = await readJson('extension/app/store.json');
ok(extCatalog.items.length === catalog.items.length, 'extension/data/catalog.json desatualizado (rode npm run catalog)');
ok(appCatalog.items.length === catalog.items.length, 'extension/app/store.json desatualizado (rode npm run catalog)');
ok(extCatalog.items.filter((i) => i.kind === 'site-theme').length === siteThemeItems.length, 'extension/data/catalog.json sem os Temas atualizados');
ok(appCatalog.items.filter((i) => i.kind === 'site-theme').length === siteThemeItems.length, 'extension/app/store.json sem os Temas atualizados');
const [extParser, appParser] = await Promise.all([
  readFile(path.join(root, 'extension/lib/usercss.js'), 'utf8'),
  readFile(path.join(root, 'extension/app/lib/usercss.js'), 'utf8'),
]);
ok(extParser === appParser, 'extension/app/lib/usercss.js diferente de extension/lib/usercss.js (rode npm run catalog)');

// 4b. nenhuma referência a localhost no app ou na extensão
for (const rel of ['extension/app/index.html', 'extension/app/app.js', 'extension/app/app.css', 'extension/app/sw.js', 'extension/app/manifest.webmanifest', 'extension/options.html', 'extension/options.js', 'extension/popup.js']) {
  const text = await readFile(path.join(root, rel), 'utf8');
  ok(!/localhost|127\.0\.0\.1/.test(text), `${rel} contém referência a localhost`);
}

// 5. ícones PNG válidos
for (const rel of ['extension/icons/icon16.png', 'extension/icons/icon48.png', 'extension/icons/icon128.png', 'extension/app/icons/icon192.png', 'extension/app/icons/icon512.png']) {
  if (!existsSync(path.join(root, rel))) continue;
  const buf = await readFile(path.join(root, rel));
  ok(buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), `PNG inválido: ${rel}`);
}

// 6. sintaxe dos scripts JS (módulos ES)
const jsFiles = [
  'extension/background.js', 'extension/popup.js', 'extension/options.js', 'extension/lib/usercss.js',
  'extension/app/app.js', 'extension/app/sw.js', 'scripts/build-catalog.mjs', 'scripts/cursor-visuals.mjs', 'scripts/serve.mjs', 'scripts/make-icons.mjs',
];
for (const rel of jsFiles) {
  try { execFileSync(process.execPath, ['--check', path.join(root, rel)], { stdio: 'pipe' }); }
  catch (e) { errors.push(`erro de sintaxe em ${rel}: ${String(e.stderr || e).slice(0, 300)}`); }
  checks++;
}

// 7. referências locais nos HTMLs
for (const rel of ['extension/popup.html', 'extension/options.html', 'extension/app/index.html']) {
  const html = await readFile(path.join(root, rel), 'utf8');
  const re = /(?:src|href)="([^"#?:]+\.(?:js|css|json|png|webmanifest|webp))"/g;
  let m;
  while ((m = re.exec(html))) {
    const target = path.join(path.dirname(path.join(root, rel)), m[1]);
    ok(existsSync(target), `${rel} referencia arquivo inexistente: ${m[1]}`);
  }
}

// 7b. Temas públicos no app e na extensão (aba/view, seed do Discord do xibata, curtidas)
const appJs = await readFile(path.join(root, 'extension/app/app.js'), 'utf8');
const appHtml = await readFile(path.join(root, 'extension/app/index.html'), 'utf8');
const appCss = await readFile(path.join(root, 'extension/app/app.css'), 'utf8');
ok(appHtml.includes('id="panel-publicos"') && appHtml.includes('class="panel-tabs"'), 'app sem aba Temas públicos');
ok(appHtml.includes('data-panel="publicos"'), 'app sem botão da aba Temas públicos');
ok(appJs.includes('function renderPublicPanel') && appJs.includes('function publicPostCard'), 'app sem render dos posts públicos');
ok(appJs.includes("siteThemeId: 'site-theme:discord-xibata'"), 'preset Sailing Dreams deve apontar para o Discord do xibata');
ok(appJs.includes('function xibataThemeValues') && appJs.includes('XIBATA_ICON_URLS'), 'app sem mapeamento do CSS do xibata');
ok(appJs.includes('publicLikes') && appJs.includes('function togglePublicLike'), 'app sem curtidas persistentes dos Temas públicos');
ok(appCss.includes('.post-card') && appCss.includes('repeat(4, minmax(0, 1fr))'), 'app.css sem estilos dos Temas públicos/4 abas');

const extBg = await readFile(path.join(root, 'extension/background.js'), 'utf8');
const extJs = await readFile(path.join(root, 'extension/options.js'), 'utf8');
const extHtml = await readFile(path.join(root, 'extension/options.html'), 'utf8');
ok(/SEED_VERSION\s*=\s*6/.test(extBg), 'extension/background.js deve usar SEED_VERSION 6');
ok(extBg.includes("XIBATA_THEME_ID = 'site-theme:discord-xibata'") && extBg.includes('function scopeUsercssToDiscord') && extBg.includes('function discordXibataSeed'), 'seed do Discord do xibata ausente no background');
ok(extBg.includes('domain("discord.com")'), 'seed do Discord do xibata deve ser escopado para discord.com');
ok(extHtml.includes('id="view-publicos"') && extHtml.includes('data-view="publicos"'), 'extensão sem view Temas públicos');
ok(extHtml.includes('id="view-app"') && extHtml.includes('id="appFrame"'), 'extensão sem o app completo embutido');
ok(extJs.includes("f.src = 'app/index.html'"), 'extensão não carrega o app migrado na view App');
ok(extHtml.includes('id="view-cursor"') && extHtml.includes('name="cursorScope"') && extHtml.includes('id="cursorHost"'), 'extensão sem view Cursor com escopo');
ok(extJs.includes('function renderPublic') && extJs.includes('PUBLIC_LIKES_KEY') && extJs.includes('function scopeThemeCode'), 'extensão sem render/curtidas/escopo dos Temas públicos');
ok(extJs.includes('function renderCursor') && extJs.includes('saveCursorSettings') && extJs.includes('removeActiveCursor'), 'extensão sem lógica do escopo do cursor');
ok(extJs.includes("'Temas públicos'"), 'extensão sem rótulo Temas públicos');
ok(extBg.includes('allFrames: true'), 'cursor deve ser injetado em todos os frames da aba');
ok(extBg.includes('cursorScope') && extBg.includes('cursorHost'), 'background sem preferência de escopo do cursor');
ok(extBg.includes('buildChunks(styles, url, settings)'), 'background não passa as preferências para buildChunks');
const publicItems = catalog.items.filter((i) => i.kind === 'site-theme');
ok(publicItems.filter((i) => typeof i.previewImage === 'string' && i.previewImage.length > 0).length >= 10, 'Temas públicos sem banner de imagem extraído do CSS');
ok(publicItems.every((i) => Object.prototype.hasOwnProperty.call(i, 'previewImage')), 'previewImage ausente no catálogo');
ok(publicItems.filter((i) => i.publicPost).length === 1, 'a área Temas públicos deve ter só o post do Discord do xibata');
ok(publicItems.find((i) => i.publicPost)?.publicName === 'xibata do ander', 'post público do Discord deve se chamar xibata do ander');
ok(manifest.name === 'Hu Gao' && manifest.short_name === 'Hu Gao', 'manifest deve usar o nome Hu Gao/Hu Gao');
ok(existsSync(path.join(root, 'extension/app/index.html')), 'app migrado ausente em extension/app');
ok(existsSync(path.join(root, 'extension/Backgrounds')), 'Backgrounds migrado ausente em extension/Backgrounds');
ok(extHtml.includes('data-view="app"'), 'nav da extensão sem o App');
ok(manifest.version === '2.6.0', `manifest da extensão deve estar em 2.6.0 (achou ${manifest.version})`);
ok(extHtml.includes('Hu Gao') && extHtml.includes('id="view-css"'), 'extensão sem o nome Hu Gao ou a view CSS');
ok(extHtml.includes('id="cssStyleSelect"') && extHtml.includes('id="cssVars"') && extHtml.includes('id="cssExtra"'), 'view CSS sem seletor de estilo, variáveis ou CSS extra');
ok(extHtml.includes('id="migrateCode"') && extHtml.includes('id="migrateSite"') && extHtml.includes('id="migrateBase"'), 'view CSS sem a área de migração do VThemes');
ok(!extHtml.includes('lookToggle'), 'a alternância AMOLED deveria ter sido removida');
ok(extJs.includes('function renderCssView') && extJs.includes('function saveCssVars') && extJs.includes('function saveExtraCss'), 'extensão sem a lógica do editor de CSS');
ok(extJs.includes('function migrateCss') && extJs.includes('function downloadMigratedCss') && extJs.includes('originalCode'), 'extensão sem a migração de CSS preservando o original');
ok(extJs.includes('function applyLook') && extJs.includes("removeAttribute('data-look')"), 'extensão deve ter uma única aparência Hu Tao');
ok(extBg.includes('settings.extraCss'), 'background não injeta o CSS extra global');
ok(extBg.includes('newtabHuGao'), 'background sem a opção de nova aba Hu Gao');
ok(extBg.includes('xibataSeedValues') && extBg.includes('#eeb740') && extBg.includes('hu-tao.jpg'), 'seed do Discord sem os valores Hu Tao padrão');
ok(Array.isArray(manifest.web_accessible_resources) && JSON.stringify(manifest.web_accessible_resources).includes('hu-tao.jpg'), 'manifest sem web_accessible_resources do wallpaper Hu Tao');
ok(!extJs.includes('function toggleLook'), 'alternância de aparência antiga ainda presente');

// 8. README e serve
ok(existsSync(path.join(root, 'README.md')), 'README ausente');

if (errors.length) {
  console.error(`validate: ${errors.length} problema(s) em ${checks} verificações`);
  for (const e of errors) console.error(' - ' + e);
  process.exit(1);
}
console.log(`validate: OK — ${checks} verificações, ${catalog.items.length} itens no catálogo (${catalog.counts.siteThemes} site-themes, ${vsCount} VThemes).`);
