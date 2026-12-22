import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  parseMetadata, parseBlocks, matchesUrl, compileForUrl, applyVars, normalizeUsercss, cursorCss,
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

test('catálogo contém os 58 itens VThemes + os 15 Temas globais de catalog/themes', async () => {
  const catalog = JSON.parse(await readFile(path.join(root, 'catalog/store.json'), 'utf8'));
  const lines = (await readFile(path.join(root, 'catalog/sources/vsthemes.txt'), 'utf8'))
    .split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
  const urls = new Set(lines.map((l) => l.split(';').map((s) => s.trim())[2]));
  assert.equal(urls.size, 58);

  const manifest = JSON.parse(await readFile(path.join(root, 'catalog/themes/manifest.json'), 'utf8'));
  assert.equal(manifest.themes.length, 15);

  const vsthemes = catalog.items.filter((i) => i.source === 'vsthemes');
  const siteThemes = catalog.items.filter((i) => i.kind === 'site-theme');
  assert.equal(vsthemes.length, urls.size);
  assert.equal(siteThemes.length, manifest.themes.length);
  assert.equal(catalog.items.length, urls.size + manifest.themes.length);
  for (const item of vsthemes) {
    assert.equal(item.installable, false);
    assert.ok(urls.has(item.sourceUrl), `URL fora da lista: ${item.sourceUrl}`);
  }
  for (const item of siteThemes) {
    assert.equal(item.source, 'repo');
    assert.equal(item.installable, true);
    assert.equal(item.global, true);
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
  assert.equal(catalog.counts.siteThemes, 15);
  assert.equal(catalog.counts.vsthemes, 58);
});
