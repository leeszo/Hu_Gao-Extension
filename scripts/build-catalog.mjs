#!/usr/bin/env node
// Gera catalog/store.json (loja unificada) a partir das fontes locais.
// - catalog/sources/vsthemes.txt  -> wallpapers, skins, cursores (link externo)
// - catalog/themes/*.user.css     -> Temas convertidos dos arquivos de Themes-websites/
//                                    para UserCSS global (sem @-moz-document): valem em todos os sites
import { readFile, writeFile, mkdir, copyFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cursorPackFor } from './cursor-visuals.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const importedDir = path.join(root, 'catalog/vthemes');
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
  'telegram-skin': 'Skin Telegram',
  cursor: 'Cursor pack',
  'site-theme': 'Temas públicos',
};

// Grupos da loja (tags), no estilo das categorias do VThemes.
const GROUP_ACCENTS = {
  Discord: ['#b51930', '#f6a13a'],
  Telegram: ['#2aabee', '#7dd3fc'],
  Cursores: ['#d2452a', '#ffb020'],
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
  'discord-xibata': ['#b51930', '#f6a13a'],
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

// Itens importados do VThemes (catalog/vthemes/*.json, gerados por
// scripts/vsthemes-import.mjs): o CSS original fica preservado e a versão
// migrada mantém só cores/backgrounds. Cursores entram com o pack completo.
async function buildImported() {
  if (!existsSync(importedDir)) return [];
  const files = (await readdir(importedDir)).filter((f) => f.endsWith('.json'));
  const items = [];
  for (const file of files) {
    const src = JSON.parse(await readFile(path.join(importedDir, file), 'utf8'));
    const isCursor = src.kind === 'cursor';
    const pack = isCursor ? cursorPackFor(src.slug) : null;
    const needsFinish = !isCursor && !src.code;
    const [c1, c2] = GROUP_ACCENTS[src.group] || TAG_ACCENTS.default;
    items.push({
      id: `vsthemes:${src.numId}`,
      kind: src.kind,
      kindLabel: KIND_LABEL[src.kind] || src.kind,
      group: src.group,
      name: src.name,
      slug: src.slug,
      tag: String(src.group || 'tema').toLowerCase(),
      tags: [String(src.group || '').toLowerCase(), ...(isCursor ? ['cursor', 'pack'] : ['usercss', src.domain].filter(Boolean))],
      section: String(src.group || '').toLowerCase(),
      accents: [c1, c2],
      previewImage: src.previewImage || '',
      source: 'vsthemes',
      description: isCursor
        ? `Pack de cursor ${src.name} (VThemes): 13 estados (normal, link, texto, ocupado, precisão, mover, redimensionar, proibido, ajuda) aplicados juntos. O banner mostra o pack inteiro.`
        : needsFinish
          ? `${src.name}: página do VThemes importada, mas o arquivo do tema não está acessível (o VThemes exige captcha). Precisa finalizar: baixar o arquivo manualmente ou colar o CSS no editor.`
          : `${src.name}: CSS do VThemes migrado para UserCSS. O layout do site foi descartado; ficam cores, backgrounds, sombras e tipografia. O CSS original está preservado.`,
      author: src.author || 'VThemes',
      postedBy: src.author || 'VThemes',
      handle: '@vsthemes',
      postedAt: '2026-12-22',
      likes: 0,
      installs: 0,
      postId: `post-vsthemes-${src.numId}`,
      badge: needsFinish ? 'Precisa finalizar' : isCursor ? 'Pack completo' : 'Migrado',
      publicPost: false,
      publicName: src.name,
      version: '1.0.0',
      domains: src.domain ? [src.domain] : [],
      scope: src.domain ? 'site' : 'global',
      global: !src.domain,
      originalScope: src.domain ? [`domain("${src.domain}") `] : [],
      originalFile: src.originalFile || '',
      code: src.code || '',
      originalCode: src.originalCode || '',
      sourceUrl: src.sourceUrl,
      installable: isCursor || !!src.code,
      needsFinish,
      license: 'Ver página original no VThemes',
      ...(isCursor ? { cursor: { ...pack[0], pack } } : {}),
    });
  }
  return items.sort((a, b) => String(a.group).localeCompare(String(b.group)) || a.name.localeCompare(b.name));
}

// Temas enviados (Themes-websites/) já convertidos para UserCSS global em
// catalog/themes/*.user.css (manifest.json lista os 16). Somente esses temas
// entram como "Temas públicos" — todos valem para qualquer site (sem @-moz-document)
// e carregam metadados de post (autor, data, curtidas, instalações, selo).
// Banner local de cada Tema do repositório (wallpaper usado pelo próprio CSS),
// para nenhum tema ficar sem print mesmo quando a imagem externa do CSS caiu.
const LOCAL_BANNERS = {
  'chatgpt': 'Love You.webp',
  'deepseek': 'Finding Warmth in Silence.webp',
  'discord': 'Jinx_and_Silco_Arcane.webp',
  'github': 'Waiting Under the Rain.webp',
  'instagram': 'Lost Girl in Quiet Time.webp',
  'instagram-dark': 'Stormbound.webp',
  'pinterest': 'Neon Solitude.webp',
  'pixel-dark-souls-roblox': 'Emberfall.webp',
  'roblox-spinning-icon': 'Final Percent.webp',
  'sala-do-futuro': 'High Heaven.webp',
  'telegram': 'Black Singularity.webp',
  'tik-tok': 'Shadow Serpent.webp',
  'whatsapp': 'Waiting in the Rain.webp',
  'youtube-cyberyadix': 'last_seraph.webp',
  'youtube-retrowave': 'Sailing Through Starlit Dreams.webp',
};

function bannerFor(t, code) {
  if (t.slug === 'discord-xibata') return 'Backgrounds/Videos/hu-tao.jpg';
  const local = LOCAL_BANNERS[t.slug];
  if (local && existsSync(path.join(root, 'extension/Backgrounds/Videos', local))) return 'Backgrounds/Videos/' + local;
  return previewImageFor(code);
}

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
      previewImage: bannerFor(t, code),
      source: 'repo',
      description: t.description,
      author: t.postedBy || t.author || '',
      postedBy: t.postedBy || t.author || 'Hu Gao Extension',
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

const imported = await buildImported();
const siteThemes = await buildSiteThemes();
const groups = [...new Set(imported.map((i) => i.group))].map((label) => ({
  id: String(label).toLowerCase(),
  label,
  count: imported.filter((i) => i.group === label).length,
}));
const needsFinish = imported.filter((i) => i.needsFinish).length;
const cursors = imported.filter((i) => i.kind === 'cursor').length;
const catalog = {
  name: 'Hu Gao Extension Store',
  version: 5,
  generatedAt: new Date().toISOString(),
  counts: {
    total: imported.length + siteThemes.length,
    vsthemes: imported.length,
    siteThemes: siteThemes.length,
    cursors,
    needsFinish,
  },
  groups,
  sections: {
    temas: 'Temas públicos',
    discord: 'Discord',
    telegram: 'Telegram',
    cursores: 'Cursores',
    'precisa-finalizar': 'Precisa finalizar',
  },
  items: [...siteThemes, ...imported],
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
    '\nwindow.UserCSS = { parseMetadata, parseBlocks, matchesUrl, applyVars, compileForUrl, normalizeUsercss, cursorCss, cursorPackCss };\n})();\n',
  'utf8'
);

console.log(`catalog/store.json -> ${catalog.counts.total} itens (${catalog.counts.siteThemes} Temas de catalog/themes, ${catalog.counts.vsthemes} importados do VThemes em catalog/vthemes, ${catalog.counts.cursors} cursor packs, ${catalog.counts.needsFinish} precisando finalizar)`);
