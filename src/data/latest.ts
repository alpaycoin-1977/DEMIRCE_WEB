/**
 * SON PROJELER — ana sayfadaki şerit. En yeni proje en solda (geniş panel).
 * Yeni proje eklemek için: görseli src/assets/latest/ klasörüne koyun ve
 * listenin BAŞINA bir satır ekleyin. Boş kalan yerler kesikli çerçeveli
 * "[PROJE GÖRSELİ]" yuvaları olarak görünür (toplam SLOTS yuva).
 *
 * Not: Şimdiki görseller tasarım ekran görüntüsünden kesildi (düşük
 * çözünürlük, 2–5 yalnızca şerit). Asıl görseller gelince değiştirin.
 */
import type { ImageMetadata } from 'astro';
import voyage from '~/assets/latest/01-the-voyage.webp';
import p2 from '~/assets/latest/02.webp';
import p3 from '~/assets/latest/03.webp';
import p4 from '~/assets/latest/04.webp';
import p5 from '~/assets/latest/05.webp';

export interface StripItem {
  title?: string;
  year?: number;
  image: ImageMetadata;
  /** Proje sayfası varsa slug'ı (src/data/projects.ts) */
  slug?: string;
}

export const SLOTS = 12;

export const latest: StripItem[] = [
  { title: 'The Voyage', image: voyage },
  { image: p2 },
  { image: p3 },
  { image: p4 },
  { image: p5 },
];
