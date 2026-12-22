import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  parseMetadata, parseBlocks, matchesUrl, compileForUrl, applyVars, normalizeUsercss, cursorCss, cursorPackCss,
} from '../extension/lib/usercss.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('parseMetadata extrai nome, versão e @var', () => {
  const code = `/* ==UserStyle==
@name         Teste
@namespace    ns
@version      1.2.3
@var color    accent "Cor" #8b5cf6
@var checkbox force "Forçar" 1
==/UserStyle== */
body { color: /*[[accent]]*/; }`;
  const { meta, vars } = parseMetadata(code);
  assert.equal(meta.name, 'Teste');
  assert.equal(meta.version, '1.2.3');
  assert.deepEqual(vars.map((v) => [v.name, v.type, v.value]), [['accent', 'color', '#8b5cf6'], ['force', 'checkbox', '1']]);
});

test('parseMetadata extrai dropdown em bloco (@advanced)', () => {
  const code = `/* ==UserStyle==
@name Drop
@advanced dropdown bg "Background" {
	bg-default	"Sky*"			<<<EOT https://img.example/sky.jpg EOT;
	bg-nene		"Nene"			<<<EOT https://img.example/nene.png EOT;
}
@advanced color overlay "Overlay" #000000b3
==/UserStyle== */`;
  const { vars } = parseMetadata(code);
  const bg = vars.find((v) => v.name === 'bg');
  assert.equal(bg.type, 'select');
  assert.equal(bg.value, 'https://img.example/sky.jpg');
  assert.equal(bg.options.length, 2);
  assert.equal(vars.find((v) => v.name === 'overlay').value, '#000000b3');
});

test('parseBlocks + matchesUrl por domínio e url-prefix', async () => {
  const code = await readFile(path.join(root, 'Themes-websites/Chatgpt.txt'), 'utf8');
  const blocks = parseBlocks(code);
  assert.equal(blocks.length, 1);
  assert.deepEqual(blocks[0].conditions, ['domain("chatgpt.com")']);
  assert.equal(matchesUrl(code, 'https://chatgpt.com/c/123'), true);
  assert.equal(matchesUrl(code, 'https://chat.deepseek.com/'), false);
});

test('compileForUrl remove o wrapper e injeta variáveis', () => {
  const code = `/* ==UserStyle==
@name V
@version 1.0
@var color accent "Accent" #112233
==/UserStyle== */
@-moz-document domain("example.com") {
  body { background: #000 !important; color: /*[[accent]]*/ !important; }
}
@-moz-document domain("other.com") { body { color: red; } }`;
  const a = compileForUrl(code, 'https://sub.example.com/page');
  assert.equal(a.matched, true);
  assert.match(a.css, /background: #000 !important/);
  assert.match(a.css, /color: #112233 !important/);
  assert.doesNotMatch(a.css, /@-moz-document/);
  assert.doesNotMatch(a.css, /color: red/);

  const b = compileForUrl(code, 'https://example.com/', { accent: '#ff00ff' });
  assert.match(b.css, /color: #ff00ff !important/);

  const c = compileForUrl(code, 'https://nope.com/');
  assert.equal(c.matched, false);
  assert.equal(c.css, '');
});

test('estilo global sem @-moz-document aplica em qualquer URL', () => {
  const code = '/* ==UserStyle==\n@name Global\n@version 1.0\n==/UserStyle== */\n* { cursor: pointer; }';
  const r = compileForUrl(code, 'https://qualquer.site/');
  assert.equal(r.matched, true);
  assert.equal(r.blocks, 0);
  assert.match(r.css, /cursor: pointer/);
});

test('applyVars remove tokens desconhecidos', () => {
  assert.equal(applyVars('a{color:/*[[x]]*/}', { x: 'red' }), 'a{color:red}');
  assert.equal(applyVars('a{color:/*[[y]]*/}', {}), 'a{color:}');
});

test('normalizeUsercss embrulha CSS puro', () => {
  const out = normalizeUsercss('body { color: red; }', 'Meu CSS');
  assert.match(out, /==UserStyle==/);
  assert.match(out, /@name\s+Meu CSS/);
  assert.match(out, /body \{ color: red; \}/);
});

test('cursorCss gera regra com hotspot', () => {
  const css = cursorCss('data:image/svg+xml,abc', '4 6');
  assert.match(css, /cursor: url\("data:image\/svg\+xml,abc"\) 4 6, auto !important;/);
});

test('cursorPackCss aplica cada estado do pack no elemento certo', () => {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg"></svg>';
  const pack = [
    { state: 'default', label: 'Normal', svg, hx: 4, hy: 2 },
    { state: 'pointer', label: 'Link', svg, hx: 4, hy: 2 },
    { state: 'text', label: 'Texto', svg, hx: 4, hy: 2 },
  ];
  const css = cursorPackCss(pack);
  assert.match(css, /\*, \*::before, \*::after \{ cursor: url\("data:image\/svg\+xml,/);
  assert.match(css, /a, button, \[role="button"\][^{]*\{ cursor: url\("data:image\/svg\+xml,[^)]+"\) 4 2, pointer !important; \}/);
  assert.match(css, /textarea, \[contenteditable="true"\] \{ cursor: url\("data:image\/svg\+xml,[^)]+"\) 4 2, text !important; \}/);
  assert.equal(cursorPackCss([]), '');
});

test('catálogo contém os itens curados do VThemes + os 16 Temas de catalog/themes', async () => {
  const catalog = JSON.parse(await readFile(path.join(root, 'catalog/store.json'), 'utf8'));
  const curated = (await readFile(path.join(root, 'catalog/sources/curated.txt'), 'utf8'))
    .split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
  const urls = new Set(curated);
  assert.equal(urls.size, 53);

  const manifest = JSON.parse(await readFile(path.join(root, 'catalog/themes/manifest.json'), 'utf8'));
  assert.equal(manifest.themes.length, 16);

  const vsthemes = catalog.items.filter((i) => i.source === 'vsthemes');
  const siteThemes = catalog.items.filter((i) => i.kind === 'site-theme');
  assert.equal(vsthemes.length, urls.size);
  assert.equal(siteThemes.length, manifest.themes.length);
  assert.equal(catalog.items.length, urls.size + manifest.themes.length);
  for (const item of vsthemes) {
    assert.ok(urls.has(item.sourceUrl), `URL fora da lista: ${item.sourceUrl}`);
    assert.ok(item.previewImage, `item VThemes sem banner: ${item.id}`);
    if (item.kind === 'cursor') {
      assert.ok(item.cursor.pack.length >= 10, `pack incompleto: ${item.id}`);
    } else if (item.code) {
      assert.equal(item.installable, true);
      assert.ok(item.originalCode, `original não preservado: ${item.id}`);
      assert.doesNotMatch(item.code, /@import/i);
    } else {
      assert.equal(item.needsFinish, true, `item sem CSS deveria precisar finalizar: ${item.id}`);
    }
  }
  for (const item of siteThemes) {
    assert.equal(item.source, 'repo');
    assert.equal(item.installable, true);
    assert.equal(item.global, true);
    assert.equal(item.kindLabel, 'Temas públicos');
    assert.ok(item.postedBy && item.handle && /^\d{4}-\d{2}-\d{2}$/.test(item.postedAt), `metadados públicos ausentes: ${item.id}`);
    assert.ok(Number.isFinite(item.likes) && Number.isFinite(item.installs), `métricas públicas ausentes: ${item.id}`);
    assert.ok(item.postId.startsWith('post-') && item.badge && item.tags.length > 0, `post público incompleto: ${item.id}`);
    assert.equal(typeof item.previewImage, 'string', `previewImage ausente: ${item.id}`);
    assert.deepEqual(item.domains, []);
    assert.doesNotMatch(item.code, /@-moz-document/i);
    const code = await readFile(path.join(root, 'catalog/themes', path.basename(item.sourceUrl)), 'utf8');
    assert.equal(item.code, code);
    // Convertido como o Stylus: compila e vale para qualquer site (sem restrição de domínio).
    const r = compileForUrl(item.code, 'https://site-qualquer.example/pagina', {});
    assert.equal(r.matched, true);
    assert.ok(r.css.trim().length > 0);
    assert.equal(matchesUrl(item.code, 'https://outro-site.example/'), true);
  }
  assert.equal(catalog.counts.total, catalog.items.length);
  assert.equal(catalog.counts.siteThemes, 16);
  assert.equal(catalog.counts.vsthemes, 53);
  assert.equal(catalog.counts.cursors, 16);
  const withBanner = vsthemes.filter((i) => i.previewImage);
  assert.equal(withBanner.length, vsthemes.length, 'todo item importado precisa de banner');
  assert.match(siteThemes.find((i) => i.slug === 'discord-xibata').previewImage, /hu-tao\.jpg$/);
  const publicPosts = siteThemes.filter((i) => i.publicPost);
  assert.equal(publicPosts.length, 1, 'a área Temas públicos deve ter só o post do Hu Tao × Discord');
  assert.equal(publicPosts[0].slug, 'discord-xibata');
  assert.equal(publicPosts[0].publicName, 'xibata do ander');
});

test('Discord Hu Tao é o CSS padrão: 11 variáveis @advanced e tokens resolvidos', async () => {
  const catalog = JSON.parse(await readFile(path.join(root, 'catalog/store.json'), 'utf8'));
  const item = catalog.items.find((i) => i.id === 'site-theme:discord-xibata');
  assert.ok(item, 'tema padrão ausente');
  const { meta, vars } = parseMetadata(item.code);
  assert.equal(meta.name, 'Hu Tao × Discord');
  assert.match(meta.author, /maykotto/i);
  const names = vars.map((v) => `${v.name}:${v.type}`);
  for (const want of ['bg:select', 'bg-custom:text', 'bg-overlay:color', 'bg-blur:select', 'bg-bright:select', 'popupcolor:color', 'themecolor:color', 'icon:select', 'icon-custom:text', 'top-bar:select', 'font:select']) {
    assert.ok(names.includes(want), `variável ausente: ${want}`);
  }
  const def = compileForUrl(item.code, 'https://exemplo.com/', {});
  assert.equal(def.matched, true);
  assert.doesNotMatch(def.css, /\/\*\[\[/);
  assert.match(def.css, /vsthemes\.org\/uploads\/posts\/2021-09\/1632181526_1139633\.webp/);
  assert.match(def.css, /data:image\/svg\+xml/);
  assert.match(def.css, /rgba\(24, 10, 12, \.88\)/);
  assert.match(def.css, /#eeb740/);
  assert.match(def.css, /border-radius: var\(--hu-round\)/);
  const custom = compileForUrl(item.code, 'https://exemplo.com/', {
    bg: 'https://meu.site/fundo.png', 'bg-custom': 'https://meu.site/fundo.png', 'bg-overlay': '#11223380',
    'bg-blur': 'backdrop-filter: blur(5px);', 'bg-bright': 'filter: brightness(100%);',
    popupcolor: 'rgba(1, 2, 3, 0.5)', themecolor: '#ff00ff', icon: 'https://meu.site/icon.png',
    'icon-custom': 'https://meu.site/icon.png', 'top-bar': '.d-header{display:none!important}', font: 'Consolas',
  });
  assert.doesNotMatch(custom.css, /\/\*\[\[/);
  assert.match(custom.css, /https:\/\/meu\.site\/fundo\.png/);
  assert.match(custom.css, /rgba\(1, 2, 3, 0\.5\)/);
  assert.match(custom.css, /#ff00ff/);
  assert.match(custom.css, /Consolas/);
  assert.match(custom.css, /\.d-header\{display:none!important\}/);
});

test('parser aceita token escapado /*[[nome]]*\\/ e @advanced com hífen', () => {
  const code = `/* ==UserStyle==
@name X
@version 1.0
@advanced text bg-custom "BG" "https://a.example/1.png"
@advanced color bg-overlay "Overlay" #00000073
==/UserStyle== */
body { background: url("/*[[bg-custom]]*\\/") !important; box-shadow: 0 0 0 /*[[bg-overlay]]*\\/; }`;
  const { vars } = parseMetadata(code);
  assert.equal(vars.find((v) => v.name === 'bg-custom').value, 'https://a.example/1.png');
  assert.equal(vars.find((v) => v.name === 'bg-overlay').value, '#00000073');
  const r = compileForUrl(code, 'https://x.example/', { 'bg-custom': 'https://b.example/2.png', 'bg-overlay': '#ff000080' });
  assert.doesNotMatch(r.css, /\/\*\[\[/);
  assert.match(r.css, /https:\/\/b\.example\/2\.png/);
  assert.match(r.css, /#ff000080/);
});
