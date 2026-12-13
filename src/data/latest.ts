/**
 * MASAÜSTÜ PROJELERİ — ana sayfadaki akordiyon. Sayfa genişliğini kullanır,
 * slayt gibi kendiliğinden ilerler; açık panel renkli, şeritler gridir.
 * Yeni proje eklemek için: görseli src/assets/latest/ klasörüne koyun ve
 * listeye bir satır ekleyin (sıra, akış sırasıdır).
 *
 * Görsel: RENKLİ ve yatay olmalı (yaklaşık 3:2, uzun kenar 1800 px ve üzeri).
 * Site gri tonlamayı kendisi uygular; açılan panelde rengi geri verir.
 *
 * Not: Şimdiki görseller tasarım ekran görüntüsünden kesildi (gri, düşük
 * çözünürlük, 2–5 yalnızca dar kesit). Asıl görseller gelince değiştirin.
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

export const latest: StripItem[] = [
  { title: 'The Voyage', image: voyage },
  { image: p2 },
  { image: p3 },
  { image: p4 },
  { image: p5 },
];
