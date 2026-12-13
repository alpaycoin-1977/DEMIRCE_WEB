/**
 * Duman animasyonunun (src/scripts/smoke.ts) iki dokusunu üretir:
 *
 *   src/assets/fx/shapes.png   kedi (oturan, yürüyen ×2) ve ağaç siluetlerinin
 *                              işaretli uzaklık alanları (SDF). Sol kare:
 *                              R oturan kedi, G yürüyüş 1, B yürüyüş 2.
 *                              Sağ kare: R ağaç.
 *   src/assets/fx/reveal.png   siluet için "ortaya çıkma" haritası.
 *                              R: pikselin belirdiği an (0 ilk, 1 son),
 *                              G: 0 uzak · 0.5 arka bina · 1 ön bina (geçen
 *                                 duman ön binaların arkasında kalır),
 *                              B: duman cephesinin zamanı (R'nin yumuşatılmışı).
 *
 * Çalıştırma:  node tools/make-smoke-assets.mjs
 * Siluet görseli (src/assets/skyline/skyline.webp) değişirse BUILDINGS
 * listesini yeni yerleşime göre güncelleyip yeniden çalıştırın.
 */
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';

const OUT = 'src/assets/fx';
mkdirSync(OUT, { recursive: true });

/* ------------------------------------------------------------------ */
/* 1. Siluetler (512 × 512 kare, zemin çizgisi y = 470)                 */
/* ------------------------------------------------------------------ */
const BOX = 512;
const GROUND = 470;
const svg = (body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${BOX}" height="${BOX}" viewBox="0 0 ${BOX} ${BOX}"><rect width="100%" height="100%" fill="#000"/><g fill="#fff" stroke="#fff" stroke-linecap="round" stroke-linejoin="round" stroke-width="0">${body}</g></svg>`;
const stroke = (d, w) => `<path d="${d}" fill="none" stroke-width="${w}"/>`;

const catSit = svg(`
  <ellipse cx="212" cy="388" rx="96" ry="84"/>
  <ellipse cx="268" cy="335" rx="60" ry="118" transform="rotate(10 268 335)"/>
  <ellipse cx="294" cy="246" rx="38" ry="52"/>
  <ellipse cx="306" cy="188" rx="55" ry="48"/>
  <path d="M258 178 C 254 150 256 126 262 108 C 276 122 292 136 306 150 Z"/>
  <path d="M308 150 C 320 134 332 120 346 108 C 352 128 356 152 354 178 Z"/>
  <ellipse cx="350" cy="204" rx="17" ry="13"/>
  <rect x="290" y="330" width="36" height="140" rx="17"/>
  <ellipse cx="320" cy="461" rx="30" ry="11"/>
  <ellipse cx="246" cy="459" rx="54" ry="13"/>
  ${stroke('M150 446 C 64 458 52 362 104 330 C 132 314 152 330 140 348', 25)}
`);

/* Yürüyen kedi: gövde ortak, bacaklar iki adımda yer değiştirir */
const leg = (hip, knee, paw, w) =>
  stroke(`M${hip} Q ${knee} ${paw}`, w) + `<ellipse cx="${Number(paw.split(' ')[0]) + 9}" cy="462" rx="17" ry="8"/>`;
const catBody = `
  <path d="M112 300 C 108 258 150 244 206 250 C 262 256 312 246 352 250 C 392 254 408 286 396 322 C 384 350 340 352 296 344 C 252 336 214 344 178 350 C 140 356 116 338 112 300 Z"/>
  <ellipse cx="384" cy="274" rx="40" ry="36"/>
  <ellipse cx="426" cy="252" rx="42" ry="38"/>
  <path d="M392 236 C 390 214 394 196 400 184 C 410 196 420 208 428 220 Z"/>
  <path d="M430 220 C 438 206 448 194 458 186 C 462 202 464 222 462 240 Z"/>
  <ellipse cx="462" cy="266" rx="14" ry="11"/>
  ${stroke('M120 290 C 70 286 44 244 52 196 C 56 170 76 154 92 166', 21)}
`;
const catWalk1 = svg(`${catBody}
  ${leg('364 318', '388 380', '396 458', 27)}
  ${leg('338 326', '322 392', '296 458', 27)}
  ${leg('176 330', '222 384', '204 458', 30)}
  ${leg('146 330', '120 392', '98 458', 30)}
`);
const catWalk2 = svg(`${catBody}
  ${leg('364 318', '358 392', '332 458', 27)}
  ${leg('338 326', '372 384', '404 456', 27)}
  ${leg('176 330', '156 396', '124 458', 30)}
  ${leg('148 330', '196 388', '222 458', 30)}
`);

/** Ağaç: dallanan gövde ve dal uçlarında yaprak kümeleri */
function tree() {
  let seed = 1999;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const parts = [];
  const leaves = [];
  const grow = (x, y, ang, len, w, depth) => {
    const x2 = x + Math.cos(ang) * len;
    const y2 = y + Math.sin(ang) * len;
    const bend = (rnd() - 0.5) * len * (depth === 5 ? 0.06 : 0.3);
    const mx = (x + x2) / 2 + Math.cos(ang + Math.PI / 2) * bend;
    const my = (y + y2) / 2 + Math.sin(ang + Math.PI / 2) * bend;
    parts.push(stroke(`M${x.toFixed(1)} ${y.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`, w.toFixed(1)));
    if (depth <= 3) leaves.push([x2, y2, (depth === 3 ? 20 : 15) + rnd() * 15]);
    if (depth <= 2) leaves.push([mx, my, 13 + rnd() * 12]);
    if (depth === 0) return;
    const n = depth === 5 ? 3 : 2 + (rnd() < 0.35 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const base = depth === 5 ? 0.62 : 0.5;
      const spread = (i - (n - 1) / 2) * (base + rnd() * 0.22) + (rnd() - 0.5) * 0.18;
      // Dallar yukarı doğru toparlanır: taç yuvarlak kalır
      const a = ang + spread;
      const up = -Math.PI / 2;
      grow(x2, y2, a + (up - a) * 0.12, len * (0.66 + rnd() * 0.1), Math.max(3, w * 0.6), depth - 1);
    }
  };
  grow(256, GROUND, -Math.PI / 2 + 0.03, 124, 32, 5);
  const crown = leaves
    .filter(([x, y]) => x > 30 && x < BOX - 30 && y > 30)
    .map(([x, y, r]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}"/>`)
    .join('');
  const roots = `<path d="M232 ${GROUND} C 244 ${GROUND - 10} 240 ${GROUND - 40} 240 ${GROUND - 70} L 274 ${GROUND - 70} C 274 ${GROUND - 40} 270 ${GROUND - 10} 284 ${GROUND} Z"/>`;
  return svg(parts.join('') + roots + crown);
}

/** İkili maske → işaretli uzaklık (piksel; içeride artı) — iki geçişli 8SSEDT */
function sdf(mask, w, h) {
  const INF = 1e9;
  const pass = (inside) => {
    const dx = new Float32Array(w * h);
    const dy = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) {
      const on = mask[i] === inside;
      dx[i] = on ? 0 : INF;
      dy[i] = on ? 0 : INF;
    }
    const d2 = (i) => dx[i] * dx[i] + dy[i] * dy[i];
    const cmp = (i, x, y, ox, oy) => {
      const nx = x + ox;
      const ny = y + oy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) return;
      const j = ny * w + nx;
      const cx = dx[j] + Math.abs(ox);
      const cy = dy[j] + Math.abs(oy);
      if (cx * cx + cy * cy < d2(i)) {
        dx[i] = cx;
        dy[i] = cy;
      }
    };
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        cmp(i, x, y, -1, 0); cmp(i, x, y, 0, -1); cmp(i, x, y, -1, -1); cmp(i, x, y, 1, -1);
      }
      for (let x = w - 1; x >= 0; x--) cmp(y * w + x, x, y, 1, 0);
    }
    for (let y = h - 1; y >= 0; y--) {
      for (let x = w - 1; x >= 0; x--) {
        const i = y * w + x;
        cmp(i, x, y, 1, 0); cmp(i, x, y, 0, 1); cmp(i, x, y, 1, 1); cmp(i, x, y, -1, 1);
      }
      for (let x = 0; x < w; x++) cmp(y * w + x, x, y, -1, 0);
    }
    const out = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) out[i] = Math.sqrt(d2(i));
    return out;
  };
  const toShape = pass(1); // dışarıdaki piksel için şekle uzaklık
  const toVoid = pass(0); // içerideki piksel için kenara uzaklık
  const out = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) out[i] = mask[i] ? toVoid[i] - 0.5 : -(toShape[i] - 0.5);
  return out;
}

/** Uzaklık alanının kutu boyuna oranla kapsadığı aralık (± RANGE) */
const RANGE = 0.12;
const TILE = 128;

async function shapeField(markup) {
  const { data } = await sharp(Buffer.from(markup)).greyscale().raw().toBuffer({ resolveWithObject: true });
  const mask = new Uint8Array(BOX * BOX);
  for (let i = 0; i < mask.length; i++) mask[i] = data[i] > 127 ? 1 : 0;
  const d = sdf(mask, BOX, BOX);
  const out = new Uint8Array(TILE * TILE);
  const k = BOX / TILE;
  for (let y = 0; y < TILE; y++)
    for (let x = 0; x < TILE; x++) {
      let s = 0;
      for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) s += d[(y * k + j) * BOX + x * k + i];
      const v = s / (k * k) / BOX; // kutu birimi
      out[y * TILE + x] = Math.max(0, Math.min(255, Math.round((0.5 + v / (2 * RANGE)) * 255)));
    }
  return out;
}

const fields = await Promise.all([catSit, catWalk1, catWalk2, tree()].map(shapeField));
const atlas = Buffer.alloc(TILE * 2 * TILE * 3);
for (let y = 0; y < TILE; y++)
  for (let x = 0; x < TILE; x++) {
    const i = y * TILE + x;
    const l = (y * TILE * 2 + x) * 3;
    atlas[l] = fields[0][i];
    atlas[l + 1] = fields[1][i];
    atlas[l + 2] = fields[2][i];
    const r = (y * TILE * 2 + x + TILE) * 3;
    atlas[r] = fields[3][i];
  }
await sharp(atlas, { raw: { width: TILE * 2, height: TILE, channels: 3 } }).png({ compressionLevel: 9 }).toFile(`${OUT}/shapes.png`);

/* ------------------------------------------------------------------ */
/* 2. Siluetin ortaya çıkma haritası                                    */
/* ------------------------------------------------------------------ */
/* Binalar, görselin yüzdesi olarak: [x0, x1, üst, alt, önde mi].
   Sıra, belirme sırasıdır (soldan sağa; arkadakiler öndekilerden önce).
   Çakışan yerde listede SONRA gelen ön bina kazanır. */
const BUILDINGS = [
  [0, 9.2, 3, 72, 0], // sol kule
  [8, 14.2, 36, 72, 0], // ikinci kule
  [5, 20.2, 61, 96, 1], // teraslı blok
  [0, 5.6, 71, 94, 1], // sol alt blok
  [21.5, 35.6, 44, 71, 0], // açık renkli konut
  [35, 43.6, 51, 79, 0], // gri blok
  [20, 40.2, 68, 96, 1], // koyu, geniş blok
  [47.4, 55, 55, 81, 0], // orta kule
  [40, 54.2, 70, 95, 1], // palmiyeli alçak yapı
  [54, 65.8, 45, 95, 1], // eğik cam blok
  [65, 69.2, 71, 93, 0], // küçük kule
  [78, 85.2, 56, 76, 0], // yeşil teraslı blok
  [68.4, 85, 66, 96, 1], // sağ alçak blok
  [84, 100, 42, 96, 0], // sağ kuleler
  [84, 97, 68, 96, 1], // eğri cepheli ön blok
];
const MW = 420;
const MH = 175;
const N = BUILDINGS.length;
const RISE = 2.4; // bir binanın yükselmesi kaç "sıra" sürer
const map = Buffer.alloc(MW * MH * 3);
for (let y = 0; y < MH; y++)
  for (let x = 0; x < MW; x++) {
    const px = ((x + 0.5) / MW) * 100;
    const py = ((y + 0.5) / MH) * 100;
    let best = -1;
    let bestD = 1e9;
    BUILDINGS.forEach(([x0, x1, y0, y1, front], i) => {
      const dx = Math.max(x0 - px, 0, px - x1);
      const dy = Math.max(y0 - py, 0, py - y1) * (MH / MW);
      const d = Math.hypot(dx, dy) - (dx === 0 && dy === 0 ? (front ? 2 : 1) : 0);
      if (d < bestD || (d === bestD && i > best)) {
        bestD = d;
        best = i;
      }
    });
    const [, , y0, y1, front] = BUILDINGS[best];
    const up = Math.max(0, Math.min(1.4, (y1 - py) / (y1 - y0))); // 0 zemin, 1 çatı
    const t = (best + up * RISE) / (N - 1 + RISE);
    const o = (y * MW + x) * 3;
    map[o] = Math.round(Math.min(1, t) * 255);
    map[o + 1] = front ? 255 : 0;
  }
// G: 0 yapılardan uzak · 0.5 arkadaki bina (ve çevresi) · 1 öndeki bina
// B: duman cephesinin zamanı — R'nin çok yumuşatılmış hâli (binalar arasında
//    köşeli boşluk kalmasın)
const raw = { raw: { width: MW, height: MH, channels: 3 } };
const near = await sharp('src/assets/skyline/skyline.webp').resize(MW, MH, { fit: 'fill' }).extractChannel(3).blur(5).raw().toBuffer();
for (let i = 0; i < MW * MH; i++) {
  map[i * 3 + 2] = map[i * 3];
  map[i * 3 + 1] = near[i] > 14 ? (map[i * 3 + 1] ? 255 : 128) : 0;
}
const [r, g, bl] = await Promise.all(
  [2.4, 2.2, 11].map((sigma, c) => sharp(Buffer.from(map), raw).extractChannel(c).blur(sigma).raw().toBuffer()),
);
for (let i = 0; i < MW * MH; i++) {
  map[i * 3] = r[i];
  map[i * 3 + 1] = g[i];
  map[i * 3 + 2] = bl[i];
}
await sharp(map, raw).png({ compressionLevel: 9 }).toFile(`${OUT}/reveal.png`);

/* Önizleme (yalnızca kontrol için): node tools/make-smoke-assets.mjs <klasör> */
if (process.argv[2]) {
  const names = ['kedi-oturan', 'kedi-yuruyus-1', 'kedi-yuruyus-2', 'agac'];
  const marks = [catSit, catWalk1, catWalk2, tree()];
  await Promise.all(marks.map((m, i) => sharp(Buffer.from(m)).png().toFile(`${process.argv[2]}/${names[i]}.png`)));
  await sharp({ create: { width: BOX * 4, height: BOX, channels: 3, background: '#000' } })
    .composite(marks.map((m, i) => ({ input: Buffer.from(m), left: i * BOX, top: 0 })))
    .png()
    .toFile(`${process.argv[2]}/siluetler.png`);
}
console.log('ok', (await sharp(`${OUT}/shapes.png`).metadata()).size, (await sharp(`${OUT}/reveal.png`).metadata()).size);
