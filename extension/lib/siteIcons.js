// Ícones dos sites: favicons locais quando disponíveis + fallback letra/gradiente.
export const SITE_ICON_FILES = {
  'chat.deepseek.com': 'chat-deepseek-com.png',
  'chatgpt.com': 'chatgpt-com.png',
  'discord.com': 'discord-com.png',
  'github.com': 'github-com.png',
  'instagram.com': 'instagram-com.png',
  'pinterest.com': 'pinterest-com.png',
  'saladofuturo.educacao.sp.gov.br': 'saladofuturo-educacao-sp-gov-br.png',
  'telegram.org': 'telegram-org.png',
  'telegram.me': 'telegram-org.png',
  'tiktok.com': 'tiktok-com.png',
  'web.whatsapp.com': 'whatsapp-com.png',
  'whatsapp.com': 'whatsapp-com.png',
  'youtube.com': 'youtube-com.png',
};

export function normalizeHost(value) {
  const raw = String(value || '').trim();
  if (!raw) return '';
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : 'https://' + raw);
    return u.hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return raw.toLowerCase().replace(/^www\./, '').replace(/[/?#].*$/, '');
  }
}

export function siteHostForItem(item) {
  for (const raw of item?.domains || []) {
    const d = normalizeHost(String(raw || '').replace(/^\*\./, ''));
    if (/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(d)) return d;
  }
  return '';
}

export function hostFromStyle(style) {
  if (style?.host) {
    const h = normalizeHost(style.host);
    if (/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(h)) return h;
  }
  const match = String(style?.code || '').match(/domain\(\s*["']?([^"')]+)["']?\s*\)/i);
  if (!match) return '';
  const h = normalizeHost(match[1]);
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(h) ? h : '';
}

export function siteIconUrl(host) {
  const h = normalizeHost(host);
  if (!h) return '';
  const keys = Object.keys(SITE_ICON_FILES).sort((a, b) => b.length - a.length);
  const key = SITE_ICON_FILES[h] ? h : keys.find((k) => h === k || h.endsWith('.' + k));
  if (key) return chrome.runtime.getURL('icons/sites/' + SITE_ICON_FILES[key]);
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(h)) return '';
  return 'https://www.google.com/s2/favicons?domain=' + encodeURIComponent(h) + '&sz=64';
}

export function siteIconEl(host, fallback = '?', className = '', colors = {}) {
  const el = document.createElement('span');
  el.className = 'site-ico' + (className ? ' ' + className : '');
  const h = normalizeHost(host);
  const ch = String(fallback || h || '?').trim().slice(0, 1).toUpperCase() || '?';
  el.style.setProperty('--c1', colors.c1 || '#8b5cf6');
  el.style.setProperty('--c2', colors.c2 || '#22d3ee');
  const b = document.createElement('b');
  b.textContent = ch;
  el.append(b);
  const src = siteIconUrl(h);
  if (src) {
    const img = document.createElement('img');
    img.alt = '';
    img.decoding = 'async';
    img.referrerPolicy = 'no-referrer';
    img.addEventListener('load', () => { b.style.visibility = 'hidden'; });
    img.addEventListener('error', () => img.remove());
    img.src = src;
    el.append(img);
  }
  return el;
}
