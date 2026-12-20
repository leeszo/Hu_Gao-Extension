#!/usr/bin/env node
// Gera os ícones PNG (extensão e app) sem dependências externas.
import { deflateSync } from 'node:zlib';
import { writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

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

function inPoly(x, y, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

const ARROW = [[0.26, 0.16], [0.26, 0.82], [0.43, 0.66], [0.56, 0.93], [0.69, 0.87], [0.56, 0.60], [0.78, 0.60]];

function makePng(size) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const r = size * 0.22;
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const u = x / size, v = y / size;
      // canto arredondado
      let alpha = 255;
      const cx = Math.min(Math.max(x, r), size - r), cy = Math.min(Math.max(y, r), size - r);
      const d = Math.hypot(x - cx, y - cy);
      if (d > r) alpha = 0;
      else if (d > r - 1) alpha = Math.round(255 * (r - d));

      // gradiente diagonal roxo -> azul -> ciano
      const t = (u + v) / 2;
      const t2 = Math.min(1, Math.max(0, (u * 0.6 + (1 - v) * 0.4)));
      let R = Math.round(124 + (34 - 124) * t);
      let G = Math.round(58 + (211 - 58) * t);
      let B = Math.round(237 + (238 - 237) * t);
      // brilho no canto superior direito
      const glow = Math.max(0, 1 - Math.hypot(u - 0.82, v - 0.12) * 1.7) * 0.35;
      R = Math.min(255, Math.round(R + 255 * glow));
      G = Math.min(255, Math.round(G + 255 * glow));
      B = Math.min(255, Math.round(B + 255 * glow));
      void t2;

      if (inPoly(u, v, ARROW)) { R = 255; G = 255; B = 255; }
      const o = y * (size * 4 + 1) + 1 + x * 4;
      raw[o] = R; raw[o + 1] = G; raw[o + 2] = B; raw[o + 3] = alpha;
    }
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

const targets = [
  ['extension/icons/icon16.png', 16],
  ['extension/icons/icon48.png', 48],
  ['extension/icons/icon128.png', 128],
  ['app/icons/icon192.png', 192],
  ['app/icons/icon512.png', 512],
];

for (const [rel, size] of targets) {
  const out = path.join(root, rel);
  await mkdir(path.dirname(out), { recursive: true });
  await writeFile(out, makePng(size));
  console.log(`gerado ${rel} (${size}x${size})`);
}
