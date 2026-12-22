#!/usr/bin/env node
// Gera os ícones do app, da extensão e o .ico do executável — sem dependências externas.
// Marca: "S" em fita neon ácida sobre placa AMOLED, com estrela ciano e aro de energia.
import { deflateSync } from 'node:zlib';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const C = Math.SQRT1_2;
const ACID = [200, 255, 46];
const ACID_HOT = [242, 255, 176];
const CYAN = [61, 245, 255];

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

function gradient(stops, t) {
  t = clamp(t, stops[0][0], stops[stops.length - 1][0]);
  if (t <= stops[0][0]) return stops[0][1].slice();
  for (let i = 1; i < stops.length; i++) {
    const [t0, c0] = stops[i - 1];
    const [t1, c1] = stops[i];
    if (t <= t1) return mix(c0, c1, (t - t0) / (t1 - t0));
  }
  return stops[stops.length - 1][1].slice();
}

/* ---------- SDFs e primitivas vetoriais (espaço normalizado 0..1) ---------- */

function sdRoundRect(x, y, cx, cy, hx, hy, r) {
  const qx = Math.abs(x - cx) - (hx - r);
  const qy = Math.abs(y - cy) - (hy - r);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

function segDist(px, py, ax, ay, bx, by) {
  const vx = bx - ax, vy = by - ay;
  const wx = px - ax, wy = py - ay;
  const t = clamp((wx * vx + wy * vy) / (vx * vx + vy * vy));
  return Math.hypot(px - (ax + vx * t), py - (ay + vy * t));
}

function arcDist(px, py, cx, cy, r, a0, a1) {
  const dx = px - cx, dy = py - cy;
  const ang = Math.atan2(dy, dx) * 180 / Math.PI;
  if (ang >= a0 && ang <= a1) return Math.abs(Math.hypot(dx, dy) - r);
  const p0 = [cx + r * Math.cos(a0 * Math.PI / 180), cy + r * Math.sin(a0 * Math.PI / 180)];
  const p1 = [cx + r * Math.cos(a1 * Math.PI / 180), cy + r * Math.sin(a1 * Math.PI / 180)];
  return Math.min(Math.hypot(px - p0[0], py - p0[1]), Math.hypot(px - p1[0], py - p1[1]));
}

function inPoly(x, y, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

// Letra "S" em fita: traço de 140px (raio 70) com cantos arredondados e pontas redondas.
function sdS(X, Y) {
  let d = Infinity;
  d = Math.min(d, segDist(X, Y, 750, 300, 380, 300));
  d = Math.min(d, arcDist(X, Y, 380, 380, 80, -180, -90));
  d = Math.min(d, segDist(X, Y, 300, 380, 300, 432));
  d = Math.min(d, arcDist(X, Y, 380, 432, 80, 90, 180));
  d = Math.min(d, segDist(X, Y, 380, 512, 644, 512));
  d = Math.min(d, arcDist(X, Y, 644, 592, 80, -90, 0));
  d = Math.min(d, segDist(X, Y, 724, 592, 724, 644));
  d = Math.min(d, arcDist(X, Y, 644, 644, 80, 0, 90));
  d = Math.min(d, segDist(X, Y, 644, 724, 274, 724));
  return d - 70;
}

const STAR = [[846, 168], [866, 228], [926, 248], [866, 268], [846, 328], [826, 268], [766, 248], [826, 228]];

const BG_STOPS = [[0, [23, 33, 11]], [0.48, [7, 11, 3]], [1, [2, 3, 2]]];
const S_STOPS = [[0, [242, 255, 176]], [0.32, [214, 255, 74]], [0.68, [166, 240, 0]], [1, [108, 197, 0]]];
const EDGE_STOPS = [[0, [238, 255, 154]], [0.32, [200, 255, 46]], [0.68, [75, 133, 0]], [1, [20, 31, 4]]];
const STAR_STOPS = [[0, [184, 253, 255]], [1, [32, 199, 255]]];

/* ---------- pintura por amostra ---------- */

function sample(x, y) {
  // placa com cantos bem arredondados (alpha fora = transparente)
  if (sdRoundRect(x, y, 0.5, 0.5, 0.5, 0.5, 0.225) > 0) return null;

  const X = x * 1024, Y = y * 1024;
  let c = gradient(BG_STOPS, (x + y) / 2);

  // grade diagonal discreta (linhas a cada 72px, traço de 3px)
  const phase = ((Y - X) * C / 72) % 1;
  const u = phase < 0 ? phase + 1 : phase;
  const lineDist = Math.min(u, 1 - u) * 72;
  if (lineDist <= 1.5) c = mix(c, ACID, 0.055);

  // brilho ácido central (dá profundidade à placa)
  const rg = Math.hypot(x - 0.5, y - 0.46) / 0.52;
  if (rg < 1) {
    let a;
    if (rg <= 0.58) a = lerp(0.34, 0.11, rg / 0.58);
    else a = lerp(0.11, 0, (rg - 0.58) / 0.42);
    c = mix(c, ACID, a);
  }

  // névoa ciano no canto inferior direito
  const cd = Math.hypot(x - 0.8535, y - 0.8262) / 0.244;
  if (cd < 1.35) c = mix(c, CYAN, 0.13 * (1 - sstep(0.15, 1.35, cd)));

  // halo suave em volta do S
  const dS = sdS(X, Y);
  if (dS > 0) {
    const halo = 0.42 * Math.exp(-dS / 46) + 0.10 * Math.exp(-dS / 125);
    c = [c[0] + ACID[0] * halo, c[1] + ACID[1] * halo, c[2] + ACID[2] * halo];
  }

  // halo da estrela ciano
  const sdg = Math.hypot(X - 846, Y - 248);
  const sh = 0.42 * Math.exp(-((sdg / 34) ** 2));
  c = [c[0] + CYAN[0] * sh, c[1] + CYAN[1] * sh, c[2] + CYAN[2] * sh];

  // fita "S" com gradiente vertical
  if (dS <= 0) c = gradient(S_STOPS, (Y - 230) / 564);

  // estrela de quatro pontas
  if (inPoly(X, Y, STAR)) c = gradient(STAR_STOPS, ((X - 766) + (Y - 168)) / 320);

  // aro externo com gradiente ácido -> ciano escuro
  const dEdge = Math.abs(sdRoundRect(X, Y, 512, 512, 480, 480, 224)) - 10;
  if (dEdge <= 0) c = gradient(EDGE_STOPS, (x + y) / 2);

  // fio interno claro
  const dWire = Math.abs(sdRoundRect(X, Y, 512, 512, 460, 460, 206)) - 2;
  if (dWire <= 0) c = mix(c, [255, 255, 255], 0.08);

  return [clamp(c[0], 0, 255), clamp(c[1], 0, 255), clamp(c[2], 0, 255)];
}

function renderRgba(size) {
  const K = size <= 24 ? 10 : size <= 32 ? 8 : size <= 64 ? 6 : size <= 128 ? 4 : 3;
  const px = Buffer.alloc(size * size * 4);
  const samples = K * K;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0, n = 0;
      for (let sy = 0; sy < K; sy++) {
        for (let sx = 0; sx < K; sx++) {
          const col = sample((x + (sx + 0.5) / K) / size, (y + (sy + 0.5) / K) / size);
          if (!col) continue;
          r += col[0]; g += col[1]; b += col[2]; n++;
        }
      }
      const o = (y * size + x) * 4;
      if (n > 0) {
        px[o] = Math.round(r / n);
        px[o + 1] = Math.round(g / n);
        px[o + 2] = Math.round(b / n);
        px[o + 3] = Math.round((n / samples) * 255);
      }
    }
  }
  return px;
}

/* ---------- PNG ---------- */

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}

function encodePng(size, rgba) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/* ---------- ICO (DIB 32-bit para tamanhos pequenos + PNG para 256) ---------- */

function dibFromRgba(size, rgba) {
  const andRow = Math.ceil(size / 32) * 4;
  const info = Buffer.alloc(40);
  info.writeUInt32LE(40, 0);
  info.writeInt32LE(size, 4);
  info.writeInt32LE(size * 2, 8);
  info.writeUInt16LE(1, 12);
  info.writeUInt16LE(32, 14);
  info.writeUInt32LE(0, 16);
  info.writeUInt32LE(size * size * 4 + andRow * size, 20);

  const color = Buffer.alloc(size * size * 4);
  const mask = Buffer.alloc(andRow * size);
  for (let y = 0; y < size; y++) {
    const dstRow = size - 1 - y;
    for (let x = 0; x < size; x++) {
      const s = (y * size + x) * 4;
      const d = (dstRow * size + x) * 4;
      color[d] = rgba[s + 2];
      color[d + 1] = rgba[s + 1];
      color[d + 2] = rgba[s];
      color[d + 3] = rgba[s + 3];
      if (rgba[s + 3] < 128) mask[dstRow * andRow + (x >> 3)] |= 0x80 >> (x & 7);
    }
  }
  return Buffer.concat([info, color, mask]);
}

function buildIco(entries) {
  const dir = Buffer.alloc(16 * entries.length);
  const chunks = [];
  let offset = 6 + dir.length;
  entries.forEach((e, i) => {
    const data = e.size >= 256 ? encodePng(e.size, e.rgba) : dibFromRgba(e.size, e.rgba);
    const o = i * 16;
    dir[o] = e.size >= 256 ? 0 : e.size;
    dir[o + 1] = e.size >= 256 ? 0 : e.size;
    dir[o + 2] = 0;
    dir[o + 3] = 0;
    dir.writeUInt16LE(1, o + 4);
    dir.writeUInt16LE(32, o + 6);
    dir.writeUInt32LE(data.length, o + 8);
    dir.writeUInt32LE(offset, o + 12);
    chunks.push(data);
    offset += data.length;
  });
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(entries.length, 4);
  return Buffer.concat([header, dir, ...chunks]);
}

/* ---------- geração ---------- */

const cache = new Map();
function pixels(size) {
  if (!cache.has(size)) cache.set(size, renderRgba(size));
  return cache.get(size);
}

async function writePng(rel, size) {
  const out = path.join(root, rel);
  await mkdir(path.dirname(out), { recursive: true });
  await writeFile(out, encodePng(size, pixels(size)));
  console.log(`gerado ${rel} (${size}x${size})`);
}

for (const [rel, size] of [
  ['extension/icons/icon16.png', 16],
  ['extension/icons/icon48.png', 48],
  ['extension/icons/icon128.png', 128],
  ['extension/app/icons/icon192.png', 192],
  ['extension/app/icons/icon512.png', 512],
]) {
  await writePng(rel, size);
}

const icoSizes = [16, 24, 32, 48, 64, 128, 256];
const ico = buildIco(icoSizes.map((size) => ({ size, rgba: pixels(size) })));
const icoPath = path.join(root, 'desktop/app.ico');
await mkdir(path.dirname(icoPath), { recursive: true });
await writeFile(icoPath, ico);
console.log(`gerado desktop/app.ico (${icoSizes.join(', ')}px — ${ico.length} bytes)`);
