#!/usr/bin/env node
// Gera catalog/store.json (loja unificada) a partir das fontes locais.
// - catalog/sources/vsthemes.txt  -> wallpapers, skins, cursores (link externo)
// - Themes-websites/*.txt         -> estilos de site prontos para instalar
import { readFile, writeFile, readdir, mkdir, copyFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourcesFile = path.join(root, 'catalog/sources/vsthemes.txt');
const themesDir = path.join(root, 'Themes-websites');
const outFile = path.join(root, 'catalog/store.json');

const TITLE_OVERRIDES = {
  'hatsune-miku': 'Hatsune Miku',
  'acheron-black-hole': 'Acheron — Black Hole',
  'floating-in-space': 'Floating in Space',
  'beyond-the-clouds': 'Beyond the Clouds',
  'tokyo-ghoul-kaneki-ken-sitting': 'Tokyo Ghoul — Kaneki Sitting',
  'genshin-impact-klee': 'Genshin Impact — Klee',
  'redanime': 'RedAnime',
  'roman-carax-cyberpunk-2': 'Roman Carax — Cyberpunk 2',
  'yuta-okkotsu-with-sword': 'Yuta Okkotsu with Sword',
  'take-your-arms': 'Take Your Arms',
  'yuno-gasai-future-diary': 'Yuno Gasai — Future Diary',
  'im-little-duck-im-in-puddle': 'I\'m Little Duck, I\'m in Puddle',
  'koi-carp': 'Koi Carp',
  'back-to-school': 'Back to School',
  'black-water-misty-sea': 'Black Water — Misty Sea',
  'snow-forest': 'Snow Forest',
  'itachi-uchiha-naruto': 'Itachi Uchiha — Naruto',
  'temnyj-zimnij-les': 'Temnyj Zimnij Les',
  'black-white-cherry-branch': 'Black & White Cherry Branch',
  'white-sword-on-a-black-background-n': 'White Sword on Black',
  'skypad-shiny-sora': 'Skypad — Shiny Sora',
  'furina-fontaine-genshin': 'Furina — Fontaine (Genshin)',
  'itachi': 'Itachi', 'itachi4k': 'Itachi 4K',
  'rias-gremory': 'Rias Gremory',
  'no-game-no-life-shiro': 'No Game No Life — Shiro',
  'sakuraschwepstheme': 'Sakura Schwepp',
  'gojo-satoru-2': 'Gojo Satoru 2',
  'kobayashi-san-chi-no-maid-dragon-ka': 'Kobayashi — Maid Dragon',
  'anime-blue-tyan': 'Anime Blue Tyan',
  'alone-with-the-stars': 'Alone with the Stars',
  'ascii-crystal': 'ASCII Crystal',
  'inquisitive-look': 'Inquisitive Look',
  'kitty-and-the-bee': 'Kitty and the Bee',
  'emotional-nikke-doro': 'Emotional Nikke — Doro',
  'windows-11-cursors-concept-v2': 'Windows 11 Cursors Concept v2',
  'the-elder-scrolls-5-skyrim': 'The Elder Scrolls V — Skyrim',
  'anya-forger': 'Anya Forger',
  'makima-chainsaw-man-upd': 'Makima — Chainsaw Man',
  'minimalistic': 'Minimalistic',
  'cute-duckie': 'Cute Duckie',
  'mavuika': 'Mavuika',
  'modest-light': 'Modest Light',
  'f2u-pink-paw': 'F2U Pink Paw',
  'columbina-genshin': 'Columbina — Genshin',
  'elysia-honkai': 'Elysia — Honkai',
  'glib-v3-rounded': 'Glib v3 Rounded',
  'red-loto': 'Red Loto (animado)',
  'outlier-lightsout': 'Outlier Lightsout',
  'sigma-rgb': 'Sigma RGB',
  'modest-dark': 'Modest Dark',
  'pando': 'Pando',
  'hornet-hollow-knight': 'Hornet — Hollow Knight',
  'glass-plane': 'Glass Plane',
  'kawaii-cute-hello-kitty': 'Kawaii Hello Kitty',
  'monolith': 'Monolith',
  'synthwave': 'Synthwave',
  'minimalistic-v3-operagx': 'Minimalistic v3 — Opera GX',
};

// cor de destaque por tag para os cards da loja (sem depender de thumb externa)
const TAG_ACCENTS = {
  anime: ['#ff4d8d', '#7c3aed'],
  games: ['#f59e0b', '#ef4444'],
  nature: ['#22c55e', '#0ea5e9'],
  space: ['#6366f1', '#06b6d4'],
  minimal: ['#e5e7eb', '#64748b'],
  memes: ['#facc15', '#f97316'],
  cartoons: ['#fb7185', '#f472b6'],
  static: ['#94a3b8', '#475569'],
  animated: ['#ef4444', '#f97316'],
  black: ['#111827', '#4b5563'],
  white: ['#f8fafc', '#cbd5e1'],
  colored: ['#a855f7', '#ec4899'],
  computer: ['#10b981', '#3b82f6'],
  animals: ['#fdba74', '#fb923c'],
  default: ['#6366f1', '#a855f7'],
};

const KIND_LABEL = {
  wallpaper: 'Wallpaper',
  'live-wallpaper': 'Wallpaper rotativo',
  'discord-skin': 'Skin Discord',
  cursor: 'Cursor',
  'site-theme': 'Tema de site',
};

function slugToTitle(slug) {
  if (TITLE_OVERRIDES[slug]) return TITLE_OVERRIDES[slug];
  return slug
    .replace(/-n$/, '')
    .split('-')
    .map((w) => (w.length <= 2 ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1)))
    .join(' ');
}

function accentFor(tags, kind) {
  for (const t of tags) if (TAG_ACCENTS[t]) return TAG_ACCENTS[t];
  if (kind === 'cursor') return ['#f472b6', '#8b5cf6'];
  if (kind === 'discord-skin') return ['#5865f2', '#a855f7'];
  if (kind === 'live-wallpaper') return ['#14b8a6', '#6366f1'];
  return TAG_ACCENTS.default;
}

async function buildVsthemes() {
  const raw = await readFile(sourcesFile, 'utf8');
  const items = [];
  const seen = new Set();
  for (const line of raw.split(/\r?\n/)) {
    const clean = line.trim();
    if (!clean || clean.startsWith('#')) continue;
    const [kind, section, url] = clean.split(';').map((s) => s.trim());
    if (!kind || !section || !url) throw new Error(`linha inválida: ${clean}`);
    if (seen.has(url)) continue;
    seen.add(url);

    const u = new URL(url);
    const parts = u.pathname.split('/').filter(Boolean); // en, wallpapers, anime, 867-hatsune-miku.html
    const tag = parts[2] || 'default';
    const file = parts[3] || '';
    const idPart = file.replace(/\.html$/, '');
    const m = idPart.match(/^(\d+)-(.+)$/);
    const slug = m ? m[2] : idPart;
    const tags = [tag, kind === 'live-wallpaper' ? 'animated' : null].filter(Boolean);
    const [c1, c2] = accentFor(tags, kind);

    items.push({
      id: `${kind}:${idPart}`,
      kind,
      kindLabel: KIND_LABEL[kind] || kind,
      name: slugToTitle(slug),
      slug,
      tag,
      tags,
      section,
      accents: [c1, c2],
      source: 'vsthemes',
      sourceUrl: url,
      installable: false, // link externo: assets pertencem ao vsthemes
      license: 'Ver página original no VThemes',
    });
  }
  return items;
}

async function buildSiteThemes() {
  const entries = await readdir(themesDir);
  const items = [];
  for (const file of entries.filter((f) => f.toLowerCase().endsWith('.txt')).sort()) {
    const full = path.join(themesDir, file);
    const code = (await readFile(full, 'utf8')).replace(/^\uFEFF/, '');
    const base = file.replace(/\.txt$/i, '');
    const urlOnly = /^\s*https?:\/\/\S+\s*$/.test(code);

    let name = base.replace(/\s*\[.*?\]\s*/g, ' ').replace(/\s+/g, ' ').trim();
    let domains = [];
    let description = '';
    let author = '';
    let version = '';
    if (!urlOnly) {
      const meta = code.match(/\/\*\s*==UserStyle==([\s\S]*?)==\/UserStyle==\s*\*\//);
      if (meta) {
        const get = (k) => meta[1].match(new RegExp(`@${k}\\s+([^\\r\\n]+)`))?.[1]?.trim() || '';
        name = get('name') || name;
        description = get('description');
        author = get('author') || get('namespace');
        version = get('version');
      }
      const domRe = /@-moz-document[^{]*(?:domain|url-prefix|url)\(\s*["']?([^"')]+)["']?\s*\)/g;
      let d;
      while ((d = domRe.exec(code))) {
        try {
          domains.push(new URL('https://' + d[1].replace(/^https?:\/\//, '')).hostname.replace(/^www\./, ''));
        } catch { /* ignora */ }
      }
      domains = [...new Set(domains)];
    } else {
      const link = code.trim();
      const host = link.match(/usercss\/(\d+)/)?.[1] || '';
      description = `Importável por URL (${host ? 'user.css #' + host : 'fonte externa'})`;
      domains = ['(via URL)'];
    }

    const id = 'site-theme:' + base.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const section = ['Chatgpt', 'Deepseek', 'Discord', 'Github', 'Instagram', 'Pinterest', 'Whatsapp', 'Youtube'].some((k) => base.toLowerCase().startsWith(k.toLowerCase()))
      ? 'principais' : 'loja';

    items.push({
      id,
      kind: 'site-theme',
      kindLabel: KIND_LABEL['site-theme'],
      name,
      slug: name.toLowerCase().replace(/\s+/g, '-'),
      tag: domains[0] && domains[0] !== '(via URL)' ? domains[0].replace(/\..+/, '') : 'externo',
      tags: ['css', 'usercss', section === 'principais' ? 'destaque' : 'comunidade'],
      section,
      accents: ['#22d3ee', '#8b5cf6'],
      source: 'repo',
      description,
      author,
      version,
      domains,
      urlOnly,
      code: urlOnly ? undefined : code,
      sourceUrl: urlOnly ? code.trim() : `Themes-websites/${file}`,
      installable: true,
      license: 'Uso livre no repositório',
    });
  }
  return items;
}

const vsthemes = await buildVsthemes();
const siteThemes = await buildSiteThemes();
const catalog = {
  name: 'Stylus Themes Store',
  version: 1,
  generatedAt: new Date().toISOString(),
  counts: {
    total: vsthemes.length + siteThemes.length,
    vsthemes: vsthemes.length,
    siteThemes: siteThemes.length,
  },
  sections: {
    principais: 'Principais',
    loja: 'Loja',
    rotativos: 'Rotativos com interação',
    'cursors-principais': 'Cursores principais',
    'cursors-loja': 'Cursores da loja',
  },
  items: [...siteThemes, ...vsthemes],
};

if (!existsSync(path.join(root, 'catalog'))) throw new Error('pasta catalog ausente');
await writeFile(outFile, JSON.stringify(catalog, null, 2) + '\n', 'utf8');

// cópia embutida na extensão (service worker e options leem via chrome.runtime.getURL)
const extData = path.join(root, 'extension/data');
await mkdir(extData, { recursive: true });
await writeFile(path.join(extData, 'catalog.json'), JSON.stringify(catalog, null, 2) + '\n', 'utf8');

// app autocontido: catálogo + parser dentro de app/ (funciona hospedado em qualquer subpasta)
const appData = path.join(root, 'app');
await mkdir(path.join(appData, 'lib'), { recursive: true });
await writeFile(path.join(appData, 'store.json'), JSON.stringify(catalog, null, 2) + '\n', 'utf8');
await copyFile(path.join(root, 'extension/lib/usercss.js'), path.join(appData, 'lib/usercss.js'));

// versões em script clássico: o app abre direto do disco (file://) e dentro do .exe,
// sem servidor e sem depender de import/fetch bloqueados pelo navegador.
await writeFile(
  path.join(appData, 'store.js'),
  '/* gerado por scripts/build-catalog.mjs — não editar */\n' +
    'window.STYLUS_STORE = ' + JSON.stringify(catalog) + ';\n',
  'utf8'
);
const parserSrc = await readFile(path.join(appData, 'lib/usercss.js'), 'utf8');
await writeFile(
  path.join(appData, 'lib/usercss.global.js'),
  '/* gerado por scripts/build-catalog.mjs — não editar */\n(function () {\n' +
    parserSrc.replace(/^export /gm, '') +
    '\nwindow.UserCSS = { parseMetadata, parseBlocks, matchesUrl, applyVars, compileForUrl, normalizeUsercss, cursorCss };\n})();\n',
  'utf8'
);

console.log(`catalog/store.json -> ${catalog.counts.total} itens (${catalog.counts.siteThemes} temas de site, ${catalog.counts.vsthemes} VThemes)`);
