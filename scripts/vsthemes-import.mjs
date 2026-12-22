#!/usr/bin/env node
// Importa os links curados do VThemes (catalog/sources/curated.txt):
// - baixa a página via r.jina.ai (o VThemes bloqueia acesso direto com captcha);
// - extrai o CSS original e o banner (print do tema / pack de cursores);
// - guarda o original intacto em catalog/vthemes/original/;
// - gera a versão migrada (cores/background apenas, escopada ao site);
// - baixa o banner para extension/assets/vsthemes/ (offline, sem hotlink).
// Uso: node scripts/vsthemes-import.mjs [--only=slug,slug] [--limit=N] [--refresh]
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const curatedFile = path.join(root, 'catalog/sources/curated.txt');
const outDir = path.join(root, 'catalog/vthemes');
const origDir = path.join(outDir, 'original');
const bannerDir = path.join(root, 'extension/Backgrounds/VThemes');
const cacheDir = process.env.VSTHEMES_CACHE || path.join(os.tmpdir(), 'vsthemes-cache');

const args = process.argv.slice(2);
const only = new Set((args.find((a) => a.startsWith('--only=')) || '').replace('--only=', '').split(',').filter(Boolean));
const limitArg = Number((args.find((a) => a.startsWith('--limit=')) || '').replace('--limit=', ''));
const limit = Number.isFinite(limitArg) && limitArg > 0 ? limitArg : Infinity;
const refresh = args.includes('--refresh');

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

const NAME_FIX = {
  vokalojd: 'Vocaloid', dlja: 'Para', sssr: 'SSSR', tjanka: 'Tjanka', loly: 'Loly',
  'discortd': 'Discord', 'nervozeus': 'Nervozeus', 'venomous': 'Venomous',
  'ketro': 'Ketro', 'osage-chan': 'Osage-chan', 'fu-hua': 'Fu Hua', 'nyantendo': 'Nyantendo',
};
const SMALL = new Set(['a', 'an', 'and', 'as', 'at', 'by', 'da', 'de', 'do', 'for', 'in', 'of', 'on', 'or', 'the', 'to', 'v', 'vs', 'x', 'y']);

function titleFromSlug(slug) {
  const words = slug.replace(/-(\d+)$/, ' $1').split('-');
  return words.map((w, i) => {
    const fix = NAME_FIX[w.toLowerCase()];
    if (fix) return fix;
    if (/^v\d+$/i.test(w)) return w.toUpperCase();
    if (/^\d+$/.test(w)) return w;
    if (i > 0 && SMALL.has(w.toLowerCase())) return w.toLowerCase();
    return w ? w[0].toUpperCase() + w.slice(1) : w;
  }).join(' ').replace(/\s+/g, ' ').trim();
}

function parseSource(url) {
  const u = new URL(url);
  const parts = u.pathname.split('/').filter(Boolean); // en, skins, discord, 30808-akame...
  const idPart = (parts[3] || '').replace(/\.html$/, '');
  const m = idPart.match(/^(\d+)-(.+)$/);
  return {
    id: idPart,
    numId: m ? m[1] : idPart,
    slug: m ? m[2] : idPart,
    section: parts[1] || 'skin', // skins | cursors
    sub: parts[2] || '', // discord | telegram | black | anime | ...
    url,
  };
}

async function cachedText(key, fn) {
  const file = path.join(cacheDir, key + '.md');
  if (!refresh && existsSync(file)) return readFile(file, 'utf8');
  const text = await fn();
  await writeFile(file, text, 'utf8');
  return text;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchMarkdown(url, tries = 3) {
  let last;
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch('https://r.jina.ai/' + url, { headers: { 'User-Agent': UA, Accept: 'text/plain' } });
      if (res.status === 429) { await sleep(8000 * (i + 1)); last = new Error('429'); continue; }
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const text = await res.text();
      if (/Checking browser|hCaptcha/i.test(text.slice(0, 600)) && !/Custom CSS|Markdown Content/i.test(text)) throw new Error('captcha');
      return text;
    } catch (e) {
      last = e;
      await sleep(4000 * (i + 1));
    }
  }
  throw last;
}

function extractCss(md) {
  const i = md.search(/##\s*Custom CSS/i);
  if (i < 0) return '';
  const rest = md.slice(i);
  const m = rest.match(/```[^\n]*\n([\s\S]*?)```/);
  return m ? m[1].trim() : '';
}

function extractImages(md) {
  return [...new Set([...md.matchAll(/https?:\/\/[^\s"'()<>\]]+?\.(?:webp|png|jpe?g|gif)(?:\?[^\s"'()<>\]]*)?/gi)].map((m) => m[0]))];
}

function pickBanner(images, isCursor) {
  const score = (u) => {
    let s = 0;
    if (/play\.vsthemes\.org/.test(u)) s += 30;
    if (isCursor && /uploads\/install\//.test(u)) s += 25;
    if (/uploads\/posts\//.test(u)) s += 20;
    if (/\.webp(\?|$)/i.test(u)) s += 3;
    if (/logo|avatar|icon|smile|emoji/i.test(u)) s -= 15;
    return s;
  };
  return images.map((u) => [score(u), u]).sort((a, b) => b[0] - a[0])[0]?.[1] || '';
}

async function downloadBanner(url, slug) {
  const ext = (url.match(/\.(webp|png|jpe?g|gif)(?:\?|$)/i) || [, 'webp'])[1].toLowerCase();
  const file = path.join(bannerDir, `${slug}.${ext}`);
  if (!refresh && existsSync(file)) return `Backgrounds/VThemes/${slug}.${ext}`;
  const res = await fetch(url, { headers: { 'User-Agent': UA, Referer: 'https://vsthemes.org/' } });
  if (!res.ok) throw new Error('banner HTTP ' + res.status);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 800) throw new Error('banner vazio');
  await writeFile(file, buf);
  return `Backgrounds/VThemes/${slug}.${ext}`;
}

/* ------------------------------------------------------------------ */
/* Limpeza/migração: mantém cores, backgrounds e tipografia do CSS      */
/* original; descarta regras de layout do site.                        */
/* ------------------------------------------------------------------ */

const KEEP_PROP = /^(--|color$|background|border|outline|box-shadow$|text-shadow$|fill$|stroke|stop-color$|accent-color$|caret-color$|scrollbar-color$|backdrop-filter$|filter$|opacity$|mix-blend-mode$|font-family$|font$|letter-spacing$|text-transform$)/i;
const DROP_PROP = /^(width|height|min-|max-|top|right|bottom|left|inset|position|display|flex|grid|gap|margin|padding|transform|transition|animation|font-size|line-height|z-index|overflow|visibility|content|align-|justify-|order|float|clear|columns|white-space|text-overflow|pointer-events|user-select|cursor$)/i;

function keepDecl(decl) {
  const d = decl.trim();
  if (!d || !d.includes(':')) return false;
  const prop = d.slice(0, d.indexOf(':')).trim().toLowerCase();
  if (!prop) return false;
  if (prop.startsWith('--')) return true;
  if (DROP_PROP.test(prop)) return false;
  return KEEP_PROP.test(prop);
}

function filterDecls(body) {
  const decls = [];
  let depth = 0, start = 0;
  for (let i = 0; i < body.length; i++) {
    const c = body[i];
    if (c === '(') depth++;
    else if (c === ')') depth = Math.max(0, depth - 1);
    else if (c === ';' && depth === 0) { decls.push(body.slice(start, i)); start = i + 1; }
  }
  decls.push(body.slice(start));
  const kept = decls.filter(keepDecl).map((d) => d.trim().replace(/;$/, ''));
  return kept.length ? kept.join('; ') + ';' : '';
}

function cleanBlocks(css) {
  let out = '';
  let i = 0;
  while (i < css.length) {
    const open = css.indexOf('{', i);
    const close = css.indexOf('}', i);
    if (open < 0) break;
    if (close >= 0 && close < open) { i = close + 1; continue; }
    const prelude = css.slice(i, open).trim().replace(/^;+/, '');
    // acha o fechamento correspondente
    let depth = 1, j = open + 1;
    for (; j < css.length && depth > 0; j++) {
      if (css[j] === '{') depth++;
      else if (css[j] === '}') depth--;
    }
    const body = css.slice(open + 1, j - 1);
    if (/^@(media|supports|layer|container)/i.test(prelude)) {
      const inner = cleanBlocks(body);
      if (inner.trim()) out += `${prelude} {\n${inner}\n}\n`;
    } else if (!prelude.startsWith('@')) {
      const sel = prelude.replace(/\s+/g, ' ').trim();
      const decls = filterDecls(body);
      if (decls && sel && !/^(from|to|\d+%)/.test(sel)) out += `${sel} {\n  ${decls.replace(/; /g, ';\n  ')}\n}\n`;
    }
    i = j;
  }
  return out;
}

function mainBgUrl(css) {
  const urls = [...css.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/gi)].map((m) => m[1]);
  const score = (u) => {
    let s = 0;
    if (/\.(webp|png|jpe?g|gif)(\?|$)/i.test(u)) s += 4;
    if (/background|wallpaper|image/i.test(u)) s += 2;
    if (/font|\.ttf|\.woff/i.test(u)) s -= 20;
    return s;
  };
  return urls.map((u) => [score(u), u]).sort((a, b) => b[0] - a[0])[0]?.[1] || '';
}

function migrateCss({ css, name, author, domain, description, url }) {
  const original = css.replace(/\r\n/g, '\n');
  // remove @-moz-document do original (o escopo é reaplicado abaixo)
  const bodyRaw = original
    .replace(/@-moz-document[^{]*\{/gi, '')
    .replace(/@import[^;]*;/gi, '')
    .replace(/\/\*[\s\S]*?\*\//g, '\n');
  const cleaned = cleanBlocks(bodyRaw).trim();
  const bg = mainBgUrl(original);
  const accent = ([...original.matchAll(/#[0-9a-f]{6}\b/gi)].map((m) => m[0].toLowerCase())
    .filter((c) => !/^#(?:000000|ffffff)$/.test(c))[0]) || '#b51930';
  const withBg = bg ? cleaned.split(bg).join('/*[[bg]]*/') : cleaned;

  const meta = `/* ==UserStyle==
@name         ${name}
@namespace    hugao-extension
@author       ${author || 'VThemes'}
@version      1.0.0
@description  ${(description || '').replace(/\s+/g, ' ').slice(0, 300)}
@license      Ver página original no VThemes
@preprocessor uso

@advanced text   bg     "Background (URL)" "${bg}"
@advanced color  accent "Accent" "${accent}"
==/UserStyle== */

/* Migrado do VThemes: ${url}
   Original preservado em catalog/vthemes/original/. A regra de layout do site
   foi descartada; ficam cores, backgrounds, sombras e tipografia. */`;

  return `${meta}

@-moz-document domain("${domain}") {
${withBg}

  :root { --vst-accent: /*[[accent]]*/; }
  a, [role="link"], button[class*="link"] { color: var(--vst-accent) !important; }
  ::selection { background: var(--vst-accent) !important; color: #fff !important; }
}
`;
}

/* ------------------------------------------------------------------ */

async function main() {
  await mkdir(cacheDir, { recursive: true });
  await mkdir(origDir, { recursive: true });
  await mkdir(bannerDir, { recursive: true });
  const lines = (await readFile(curatedFile, 'utf8')).split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
  const urls = lines.filter((l) => /^https?:\/\//.test(l)).filter((u) => !only.size || [...only].some((s) => u.includes(s))).slice(0, limit);
  console.log(`importando ${urls.length} de ${lines.length} links`);
  const results = [];
  let failures = 0;
  for (let i = 0; i < urls.length; i += 2) {
    const batch = urls.slice(i, i + 2);
    await Promise.all(batch.map(async (url) => {
      const src = parseSource(url);
      try {
        const md = await cachedText(src.id, () => fetchMarkdown(url));
        const css = extractCss(md);
        const isCursor = src.section === 'cursors';
        const images = extractImages(md);
        const bannerUrl = pickBanner(images, isCursor);
        let previewImage = '';
        if (bannerUrl) {
          try { previewImage = await downloadBanner(bannerUrl, src.slug); } catch (e) { console.warn('  banner falhou', src.slug, e.message); }
        }
        const domain = src.sub === 'telegram' ? 'telegram.org' : 'discord.com';
        const name = titleFromSlug(src.slug);
        const kind = isCursor ? 'cursor' : src.sub === 'telegram' ? 'telegram-skin' : 'discord-skin';
        const item = {
          id: `vsthemes:${src.id}`,
          kind,
          group: isCursor ? 'Cursores' : src.sub === 'telegram' ? 'Telegram' : 'Discord',
          name,
          slug: src.slug,
          numId: src.numId,
          sourceUrl: url,
          source: 'vsthemes',
          domain: isCursor ? '' : domain,
          previewImage,
          hasCss: !!css,
          originalFile: `catalog/vthemes/original/${src.slug}.css`,
          installable: isCursor ? true : !!css,
        };
        if (css) {
          await writeFile(path.join(origDir, `${src.slug}.css`), css + '\n', 'utf8');
          const author = (css.match(/@author\s+([^\n*]+)/i) || [])[1]?.trim() || 'VThemes';
          const description = (css.match(/@description\s+([^\n*]+)/i) || [])[1]?.trim() || '';
          item.author = author;
          item.code = migrateCss({ css, name, author, domain, description, url });
          item.originalCode = css;
        }
        await writeFile(path.join(outDir, `${src.slug}.json`), JSON.stringify(item, null, 2) + '\n', 'utf8');
        results.push(item);
        console.log(`ok  ${src.slug} (${kind}) css=${css ? css.length : 0} banner=${previewImage || 'sem'}`);
      } catch (e) {
        failures++;
        console.warn(`err ${src.slug}: ${e.message}`);
      }
    }));
    await sleep(1200);
  }
  const files = (await readdir(outDir)).filter((f) => f.endsWith('.json'));
  const imported = (await Promise.all(files.map(async (f) => JSON.parse(await readFile(path.join(outDir, f), 'utf8')))));
  const byGroup = imported.reduce((acc, it) => { acc[it.group] = (acc[it.group] || 0) + 1; return acc; }, {});
  console.log(`\nimportados nesta execução: ${results.length} (falhas: ${failures})`);
  console.log(`total em catalog/vthemes: ${imported.length}`, byGroup);
  console.log(`sem banner: ${imported.filter((x) => !x.previewImage).map((x) => x.slug).join(', ') || 'nenhum'}`);
  console.log(`sem CSS: ${imported.filter((x) => x.kind !== 'cursor' && !x.hasCss).map((x) => x.slug).join(', ') || 'nenhum'}`);
}

await main();
