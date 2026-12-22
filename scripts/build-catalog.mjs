#!/usr/bin/env node
// Gera catalog/store.json (loja unificada) a partir das fontes locais.
// - catalog/sources/vsthemes.txt  -> wallpapers, skins, cursores (link externo)
// - catalog/themes/*.user.css     -> Temas convertidos dos arquivos de Themes-websites/
//                                    para UserCSS global (sem @-moz-document): valem em todos os sites
import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cursorVisualFor } from './cursor-visuals.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourcesFile = path.join(root, 'catalog/sources/vsthemes.txt');
const themesDir = path.join(root, 'catalog/themes');
const themesManifest = path.join(themesDir, 'manifest.json');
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
  anime: ['#d4ff3f', '#39f0ff'],
  games: ['#ffb020', '#ff4d6d'],
  nature: ['#6dff9e', '#39f0ff'],
  space: ['#39f0ff', '#8b8cff'],
  minimal: ['#f4f2e9', '#9a9a8f'],
  memes: ['#ffe066', '#ffb020'],
  cartoons: ['#ff7aa2', '#ffb020'],
  static: ['#b9b9ad', '#6f6f68'],
  animated: ['#ff4d6d', '#ffb020'],
  black: ['#d4ff3f', '#5a5a52'],
  white: ['#f4f2e9', '#c9c7bd'],
  colored: ['#39f0ff', '#d4ff3f'],
  computer: ['#6dff9e', '#39f0ff'],
  animals: ['#ffb020', '#ff7aa2'],
  default: ['#d4ff3f', '#39f0ff'],
};

const KIND_LABEL = {
  wallpaper: 'Wallpaper',
  'live-wallpaper': 'Wallpaper rotativo',
  'discord-skin': 'Skin Discord',
  cursor: 'Cursor',
  'site-theme': 'Temas públicos',
};

function slugToTitle(slug) {
  if (TITLE_OVERRIDES[slug]) return TITLE_OVERRIDES[slug];
  return slug
    .replace(/-n$/, '')
    .split('-')
    .map((w) => (w.length <= 2 ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1)))
    .join(' ');
}

// Paleta de destaque de cada Tema (usada nos cards da loja e no app).
const THEME_ACCENTS = {
  'chatgpt': ['#10a37f', '#8be9c4'],
  'deepseek': ['#2563eb', '#93c5fd'],
  'discord': ['#5865f2', '#a855f7'],
  'discord-xibata': ['#487572', '#d4ff3f'],
  'github': ['#30363d', '#8b949e'],
  'instagram-dark': ['#1f1f1f', '#f59e0b'],
  'instagram': ['#f59e0b', '#ec4899'],
  'pinterest': ['#e11d48', '#fb7185'],
  'pixel-dark-souls-roblox': ['#ff7a18', '#1a0d08'],
  'roblox-spinning-icon': ['#e2231a', '#f59e0b'],
  'sala-do-futuro': ['#7c3aed', '#22d3ee'],
  'telegram': ['#0284c7', '#7dd3fc'],
  'tik-tok': ['#25f4ee', '#fe2c55'],
  'whatsapp': ['#16a34a', '#4ade80'],
  'youtube-cyberyadix': ['#ff003c', '#00f0ff'],
  'youtube-retrowave': ['#ff71ce', '#01cdfe'],
};

function accentFor(tags, kind) {
  for (const t of tags) if (TAG_ACCENTS[t]) return TAG_ACCENTS[t];
  if (kind === 'cursor') return ['#39f0ff', '#d4ff3f'];
  if (kind === 'discord-skin') return ['#d4ff3f', '#39f0ff'];
  if (kind === 'live-wallpaper') return ['#6dff9e', '#39f0ff'];
  return TAG_ACCENTS.default;
}

// Banner do card = imagem real usada pelo CSS do Tema (wallpaper/background),
// em vez de um gradiente com "cores que combinam". Se o CSS não tiver imagem
// (ex.: tema só de fonte), o app desenha uma prévia ao vivo do próprio CSS.
function previewImageFor(code) {
  const urls = [...new Set([...String(code || '').matchAll(/https?:\/\/[^\s"'()<>]+/g)]
    .map((m) => m[0].replace(/[),;]+$/, '')))];
  const score = (u) => {
    let s = 0;
    if (/\.(webp|png|jpe?g|gif|avif)(\?|$)/i.test(u)) s += 10;
    if (/\.gif(\?|$)/i.test(u)) s += 2;
    if (/background|wallpaper|videos?|images?/i.test(u)) s += 5;
    if (/branding|logo|favicon/i.test(u)) s -= 8;
    if (/fonts\.(googleapis|gstatic)\.com|woff2?|\.ttf(\?|$)/i.test(u)) s -= 30;
    if (/discord\.gg|userstyles\.org|github\.com\/[^/]+\/[^/]+$/i.test(u)) s -= 20;
    if (/example|dummy/i.test(u)) s -= 10;
    if (/imgur\.com\/[A-Za-z0-9]+\.(png|jpe?g)/i.test(u)) s += 2;
    return s;
  };
  const best = urls.map((u) => [score(u), u]).sort((a, b) => b[0] - a[0])[0];
  return best && best[0] >= 5 ? best[1] : '';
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
      ...(kind === 'cursor' ? { cursor: cursorVisualFor(slug) } : {}),
    });
  }
  return items;
}

// Temas enviados (Themes-websites/) já convertidos para UserCSS global em
// catalog/themes/*.user.css (manifest.json lista os 16). Somente esses temas
// entram como "Temas públicos" — todos valem para qualquer site (sem @-moz-document)
// e carregam metadados de post (autor, data, curtidas, instalações, selo).
async function buildSiteThemes() {
  if (!existsSync(themesManifest)) throw new Error('catalog/themes/manifest.json ausente');
  const manifest = JSON.parse(await readFile(themesManifest, 'utf8'));
  const items = [];
  for (const t of manifest.themes || []) {
    const code = await readFile(path.join(themesDir, t.file), 'utf8');
    if (/@-moz-document/i.test(code)) throw new Error(`tema ainda restrito por @-moz-document: ${t.file}`);
    const tags = Array.isArray(t.tags) && t.tags.length
      ? t.tags
      : ['css', 'usercss', 'tema', 'global', 'todos os sites'];
    items.push({
      id: `site-theme:${t.slug}`,
      kind: 'site-theme',
      kindLabel: KIND_LABEL['site-theme'],
      name: t.name,
      slug: t.slug,
      tag: 'tema',
      tags,
      section: 'temas',
      accents: THEME_ACCENTS[t.slug] || TAG_ACCENTS.default,
      previewImage: previewImageFor(code),
      source: 'repo',
      description: t.description,
      author: t.postedBy || t.author || '',
      postedBy: t.postedBy || t.author || 'Looni Extension',
      handle: t.handle || '',
      postedAt: t.postedAt || '',
      likes: Number.isFinite(Number(t.likes)) ? Number(t.likes) : 0,
      installs: Number.isFinite(Number(t.installs)) ? Number(t.installs) : 0,
      postId: t.postId || `post-${t.slug}`,
      badge: t.badge || '',
      publicPost: t.public !== false,
      publicName: t.publicName || t.name,
      version: t.version || '',
      domains: [],
      scope: 'global',
      global: true,
      originalScope: t.originalScope || [],
      originalFile: 'Themes-websites/' + t.originalFile,
      code,
      sourceUrl: 'catalog/themes/' + t.file,
      installable: true,
      license: 'Uso livre no repositório',
    });
  }
  return items;
}

const vsthemes = await buildVsthemes();
const siteThemes = await buildSiteThemes();
const catalog = {
  name: 'Looni Extension Store',
  version: 4,
  generatedAt: new Date().toISOString(),
  counts: {
    total: vsthemes.length + siteThemes.length,
    vsthemes: vsthemes.length,
    siteThemes: siteThemes.length,
  },
  sections: {
    temas: 'Temas públicos',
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

// app autocontido dentro da extensão: catálogo + parser em extension/app/
// (o app não existe mais separado; abre em options.html#app ou direto no .exe)
const appData = path.join(root, 'extension/app');
await mkdir(path.join(appData, 'lib'), { recursive: true });
await writeFile(path.join(appData, 'store.json'), JSON.stringify(catalog, null, 2) + '\n', 'utf8');
await copyFile(path.join(root, 'extension/lib/usercss.js'), path.join(appData, 'lib/usercss.js'));

// versões em script clássico: o app abre direto do disco (file://) e dentro do .exe,
// sem servidor e sem depender de import/fetch bloqueados pelo navegador.
await writeFile(
  path.join(appData, 'store.js'),
  '/* gerado por scripts/build-catalog.mjs — não editar */\n' +
    'window.LUNYS_STORE = ' + JSON.stringify(catalog) + ';\n',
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

const cursorCount = catalog.items.filter((i) => i.kind === 'cursor').length;
console.log(`catalog/store.json -> ${catalog.counts.total} itens (${catalog.counts.siteThemes} Temas globais de catalog/themes, ${catalog.counts.vsthemes} VThemes de catalog/sources/vsthemes.txt, ${cursorCount} cursores com SVG próprio)`);
