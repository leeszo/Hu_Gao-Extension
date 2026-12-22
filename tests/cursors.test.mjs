import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cursorCss } from '../extension/lib/usercss.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('pack de cursores tem 24 SVGs próprios (7 principais + 17 loja)', async () => {
  const catalog = JSON.parse(await readFile(path.join(root, 'catalog/store.json'), 'utf8'));
  const cursors = catalog.items.filter((i) => i.kind === 'cursor');
  assert.equal(cursors.length, 24);
  assert.equal(cursors.filter((i) => i.section === 'cursors-principais').length, 7);
  assert.equal(cursors.filter((i) => i.section === 'cursors-loja').length, 17);
  const svgs = new Set();
  for (const item of cursors) {
    assert.equal(typeof item.cursor?.svg, 'string', `sem svg: ${item.id}`);
    assert.ok(item.cursor.svg.startsWith('<svg') && item.cursor.svg.endsWith('</svg>'), `svg inválido: ${item.id}`);
    assert.ok(Number.isFinite(item.cursor.hx) && Number.isFinite(item.cursor.hy), `sem hotspot: ${item.id}`);
    assert.match(item.sourceUrl, /^https:\/\/vsthemes\.org\/en\/cursors\//);
    svgs.add(item.cursor.svg);
  }
  assert.equal(svgs.size, 24, 'cada item precisa de um cursor visual diferente');
});

test('cursorCss gera regra global com data URI e hotspot do item', async () => {
  const catalog = JSON.parse(await readFile(path.join(root, 'catalog/store.json'), 'utf8'));
  const item = catalog.items.find((i) => i.kind === 'cursor');
  const uri = `data:image/svg+xml,${encodeURIComponent(item.cursor.svg)}`;
  const css = cursorCss(uri, `${item.cursor.hx} ${item.cursor.hy}`);
  assert.match(css, /\* , \*::before, \*::after \{/);
  assert.ok(css.includes(`cursor: url("${uri}") ${item.cursor.hx} ${item.cursor.hy}, auto !important;`));
});
