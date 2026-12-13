/**
 * Çizgi kurgusunun (src/scripts/lines.ts) siluet haritasını üretir:
 *
 *   src/assets/fx/city.webp
 *     R: pikselin belirdiği an (0 ilk bina, 1 son bina; her bina zeminden
 *        çatıya doğru)
 *     G: siluetin dış hattına işaretli uzaklık (çizgiler bu hattın
 *        çevresinde eş yükselti eğrileri gibi dolanır)
 *
 * Çalıştırma:  node tools/make-line-assets.mjs
 * Siluet görseli (src/assets/skyline/skyline.webp) değişirse BUILDINGS
 * listesini yeni yerleşime göre güncelleyip yeniden çalıştırın.
 */
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';

const OUT = 'src/assets/fx';
mkdirSync(OUT, { recursive: true });

/* Binalar, görselin yüzdesi olarak: [x0, x1, üst, alt, önde mi].
   Sıra, belirme sırasıdır (soldan sağa; arkadakiler öndekilerden önce).
   Çakışan yerde ön bina kazanır. */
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
const MW = 600;
const MH = 250;
const N = BUILDINGS.length;
const RISE = 2.4; // bir binanın yükselmesi kaç "sıra" sürer
/** Uzaklık alanının kapsadığı aralık (tuval yüksekliği = 1): içeride IN, dışarıda OUTER.
    lines.ts gölgelendiricisindeki `dS=mp.g*.4-.06` satırıyla eşleşmelidir (.4 = IN + OUTER). */
const IN = 0.06;
const OUTER = 0.34;

const time = new Uint8Array(MW * MH);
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
    const [, , y0, y1] = BUILDINGS[best];
    const up = Math.max(0, Math.min(1.4, (y1 - py) / (y1 - y0))); // 0 zemin, 1 çatı
    time[y * MW + x] = Math.round(Math.min(1, (best + up * RISE) / (N - 1 + RISE)) * 255);
  }

/** İkili maske → işaretli uzaklık (piksel; içeride artı) — iki geçişli 8SSEDT */
function sdf(mask, w, h) {
  const INF = 1e9;
  const pass = (inside) => {
    const dx = new Float32Array(w * h);
    const dy = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) dx[i] = dy[i] = mask[i] === inside ? 0 : INF;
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
        cmp(i, x, y, -1, 0);
        cmp(i, x, y, 0, -1);
        cmp(i, x, y, -1, -1);
        cmp(i, x, y, 1, -1);
      }
      for (let x = w - 1; x >= 0; x--) cmp(y * w + x, x, y, 1, 0);
    }
    for (let y = h - 1; y >= 0; y--) {
      for (let x = w - 1; x >= 0; x--) {
        const i = y * w + x;
        cmp(i, x, y, 1, 0);
        cmp(i, x, y, 0, 1);
        cmp(i, x, y, 1, 1);
        cmp(i, x, y, -1, 1);
      }
      for (let x = 0; x < w; x++) cmp(y * w + x, x, y, -1, 0);
    }
    const out = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) out[i] = Math.sqrt(d2(i));
    return out;
  };
  const toShape = pass(1);
  const toVoid = pass(0);
  const out = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) out[i] = mask[i] ? toVoid[i] - 0.5 : -(toShape[i] - 0.5);
  return out;
}

const alpha = await sharp('src/assets/skyline/skyline.webp').resize(MW, MH, { fit: 'fill' }).extractChannel(3).raw().toBuffer();
const mask = new Uint8Array(MW * MH);
for (let i = 0; i < mask.length; i++) mask[i] = alpha[i] > 110 ? 1 : 0;
const dist = sdf(mask, MW, MH);
const far = new Uint8Array(MW * MH);
for (let i = 0; i < far.length; i++) {
  const out = -dist[i] / MH; // dışarıda artı, tuval yüksekliği biriminde
  far[i] = Math.round(Math.max(0, Math.min(1, (out + IN) / (OUTER + IN))) * 255);
}

const one = { raw: { width: MW, height: MH, channels: 1 } };
const [r, g] = await Promise.all([
  // extractChannel: sharp bulanıklaştırınca tek kanalı üç kanala çevirir
  sharp(Buffer.from(time), one).blur(3).extractChannel(0).raw().toBuffer(),
  sharp(Buffer.from(far), one).blur(2.2).extractChannel(0).raw().toBuffer(),
]);
const map = Buffer.alloc(MW * MH * 3);
for (let i = 0; i < MW * MH; i++) {
  map[i * 3] = r[i];
  map[i * 3 + 1] = g[i];
}
await sharp(map, { raw: { width: MW, height: MH, channels: 3 } }).webp({ lossless: true, effort: 6 }).toFile(`${OUT}/city.webp`);
console.log('ok');
