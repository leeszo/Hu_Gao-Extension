import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cursorCss, cursorPackCss } from '../extension/lib/usercss.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('cursor packs têm SVG próprio, hotspot e o pack inteiro de estados', async () => {
  const catalog = JSON.parse(await readFile(path.join(root, 'catalog/store.json'), 'utf8'));
  const cursors = catalog.items.filter((i) => i.kind === 'cursor');
  assert.equal(cursors.length, 16);
  assert.equal(cursors.length, catalog.counts.cursors);
  const svgs = new Set();
  const states = new Set();
  for (const item of cursors) {
    assert.equal(typeof item.cursor?.svg, 'string', `sem svg: ${item.id}`);
    assert.ok(item.cursor.svg.startsWith('<svg') && item.cursor.svg.endsWith('</svg>'), `svg inválido: ${item.id}`);
    assert.ok(Number.isFinite(item.cursor.hx) && Number.isFinite(item.cursor.hy), `sem hotspot: ${item.id}`);
    assert.match(item.sourceUrl, /^https:\/\/vsthemes\.org\/en\/cursors\//);
    assert.ok(Array.isArray(item.cursor.pack) && item.cursor.pack.length >= 10, `pack incompleto: ${item.id}`);
    for (const s of item.cursor.pack) {
      assert.ok(s.svg.startsWith('<svg') && s.svg.endsWith('</svg>'), `estado sem svg: ${item.id}/${s.state}`);
      states.add(s.state);
    }
    svgs.add(item.cursor.svg);
  }
  assert.equal(svgs.size, cursors.length, 'cada item precisa de um cursor visual diferente');
  for (const want of ['default', 'pointer', 'text', 'wait', 'crosshair', 'move', 'ns', 'ew', 'nwse', 'nesw', 'not-allowed', 'help']) {
    assert.ok(states.has(want), `pack sem o estado ${want}`);
  }
});

test('cursorCss gera regra global com data URI e hotspot do item', async () => {
  const catalog = JSON.parse(await readFile(path.join(root, 'catalog/store.json'), 'utf8'));
  const item = catalog.items.find((i) => i.kind === 'cursor');
  const uri = `data:image/svg+xml,${encodeURIComponent(item.cursor.svg)}`;
  const css = cursorCss(uri, `${item.cursor.hx} ${item.cursor.hy}`);
  assert.match(css, /\* , \*::before, \*::after \{/);
  assert.ok(css.includes(`cursor: url("${uri}") ${item.cursor.hx} ${item.cursor.hy}, auto !important;`));
});

test('cursorPackCss cobre link, texto, ocupado e proibido', async () => {
  const catalog = JSON.parse(await readFile(path.join(root, 'catalog/store.json'), 'utf8'));
  const item = catalog.items.find((i) => i.kind === 'cursor');
  const css = cursorPackCss(item.cursor.pack);
  assert.match(css, /a, button, \[role="button"\]/);
  assert.match(css, /pointer !important/);
  assert.match(css, /textarea, \[contenteditable="true"\]/);
  assert.match(css, /text !important/);
  assert.match(css, /not-allowed !important/);
});
