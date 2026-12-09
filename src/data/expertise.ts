/**
 * UZMANLIK — sektör sayfaları ve "Yatırım öncesi" hizmeti.
 * Metinler kısa ve iddialıdır; yayından önce gözden geçirin.
 * Sektör sayfasındaki işler, projelerin kategorisinden otomatik gelir.
 */
import type { Lang } from '~/i18n/ui';
import { u } from '~/i18n/ui';
import type { Category } from '~/data/projects';

type L<T = string> = Record<Lang, T>;

export interface Sector {
  key: string;
  slug: L;
  category: Category;
  title: L;
  /** Tek cümlelik iddia */
  claim: L;
  body: L<string[]>;
  /** "Ne yapıyoruz" — kısa maddeler */
  points: L<string[]>;
}

export const sectors: Sector[] = [
  {
    key: 'otel',
    slug: { tr: 'otel', en: 'hospitality' },
    category: 'hotel',
    title: { tr: 'Otel', en: 'Hospitality' },
    claim: { tr: 'Otel bir bina değil, hatırlanan bir gecedir.', en: 'A hotel is not a building. It is a night someone remembers.' },
    body: {
      tr: [
        'Odanın planından lobinin ışığına, işletmenin akışından cephenin gölgesine kadar her kararı tek bir konsept altında veririz.',
        'Yeni yapı, dönüşüm ve iç mekân. Mevcut bir yapıya ikinci bir hayat vermek de, sıfırdan bir otel kurmak da aynı soruyla başlar: Misafir burada neyi hatırlayacak?',
      ],
      en: [
        'From the plan of a room to the light in the lobby, from the flow of operations to the shade on the façade, every decision sits under one concept.',
        'New build, conversion and interiors. Giving an existing building a second life and starting a hotel from scratch begin with the same question: what will the guest remember?',
      ],
    },
    points: {
      tr: ['Konsept ve mimari proje', 'Oda ve genel mekân iç mimarisi', 'Mevcut yapının otele dönüşümü', 'Spa ve wellness alanları'],
      en: ['Concept and architecture', 'Guest room and public area interiors', 'Converting existing buildings', 'Spa and wellness areas'],
    },
  },
  {
    key: 'konut',
    slug: { tr: 'konut', en: 'housing' },
    category: 'residence',
    title: { tr: 'Konut', en: 'Housing' },
    claim: { tr: 'Yoğunluk ile konfor aynı planda.', en: 'Density and comfort, on the same plan.' },
    body: {
      tr: [
        'Büyük ölçekli konutta ölçütümüz tek: orada yaşayacak insanın konforu. Güneş, hâkim rüzgâr, avlu ve mahremiyet ilk çizgiden itibaren hesaptadır.',
        'Bir kentsel dönüşüm adasından tek bir apartmana kadar aynı titizlik. Ölçek değişir, soru değişmez.',
      ],
      en: [
        'In large-scale housing we have one measure: the comfort of the people who will live there. Sun, prevailing wind, courtyard and privacy are in the drawing from the first line.',
        'The same care from an urban regeneration block to a single apartment building. The scale changes; the question does not.',
      ],
    },
    points: {
      tr: ['Kentsel dönüşüm ve ada ölçeği', 'Çok katlı ve az katlı konut', 'Avlu, peyzaj ve ortak alanlar', 'Örnek daire ve iç mekân'],
      en: ['Urban regeneration at block scale', 'High-rise and low-rise housing', 'Courtyards, landscape and shared spaces', 'Show flats and interiors'],
    },
  },
  {
    key: 'karma',
    slug: { tr: 'karma-kullanim', en: 'mixed-use' },
    category: 'mixed',
    title: { tr: 'Karma kullanım', en: 'Mixed use' },
    claim: { tr: 'Konut, otel, ticaret: tek zeminde, tek fikirle.', en: 'Housing, hotel, retail: one ground, one idea.' },
    body: {
      tr: [
        'Karma kullanımlı bir yatırımın değerini çoğu zaman cephe değil, program belirler. Hangi işlev, ne kadar, kimin için?',
        'Borncity’de rezidansın ne olduğunu, Coordinat Bornova’da bir öğrencinin eve mi otele mi ihtiyacı olduğunu yeniden sorduk. Cevap, projenin kendisi oldu.',
      ],
      en: [
        'The value of a mixed-use investment is usually set by the brief, not the façade. Which use, how much, and for whom?',
        'At Borncity we asked again what a residence really is; at Coordinat Bornova, whether a student needs a home or a hotel. The answer became the project.',
      ],
    },
    points: {
      tr: ['Program ve işlev karması', 'Rezidans, otel ve ticaretin tek yapıda kurgusu', 'Zemin kat ve kentle ilişki', 'Mimari ve iç mekânın birlikte tasarımı'],
      en: ['Brief and mix of uses', 'Residence, hotel and retail in one building', 'Ground floor and the city', 'Architecture and interiors designed together'],
    },
  },
];

export const expertiseUrl = (lang: Lang) => u(lang === 'tr' ? '/uzmanlik/' : '/en/expertise/');
export const sectorUrl = (s: Sector, lang: Lang) => `${expertiseUrl(lang)}${s.slug[lang]}/`;
export const preInvestUrl = (lang: Lang) => `${expertiseUrl(lang)}${lang === 'tr' ? 'yatirim-oncesi' : 'pre-investment'}/`;

/** YATIRIM ÖNCESİ — arsa okuması ve program */
export const preInvest = {
  title: { tr: 'Yatırım öncesi', en: 'Before the investment' } as L,
  claim: { tr: 'Bu arsada ne kadar, ne ve kimin için yapılmalı?', en: 'How much, what, and for whom should be built here?' } as L,
  body: {
    tr: [
      'En pahalı hata, yanlış soruya verilen doğru cevaptır. Bu yüzden çizmeden önce sorarız.',
      'Arsa alınmadan ya da proje başlamadan önce imar koşullarını, kütle seçeneklerini ve işlev programını birlikte ele alırız. Amaç bir rapor değil, karardır.',
    ],
    en: [
      'The most expensive mistake is the right answer to the wrong question. So we ask before we draw.',
      'Before a plot is bought or a project begins, we look at zoning, massing options and the functional brief together. The aim is not a report. It is a decision.',
    ],
  } as L<string[]>,
  steps: [
    {
      title: { tr: 'Arsa okuması', en: 'Reading the site' },
      body: { tr: 'İmar koşulları, topoğrafya, güneş, hâkim rüzgâr, manzara ve komşuluk.', en: 'Zoning, topography, sun, prevailing wind, view and neighbours.' },
    },
    {
      title: { tr: 'Kütle seçenekleri', en: 'Massing options' },
      body: { tr: 'Aynı emsalin farklı yerleşimleri: yoğunluk, açıklık ve gölge yan yana karşılaştırılır.', en: 'Different layouts of the same floor area: density, openness and shade compared side by side.' },
    },
    {
      title: { tr: 'İşlev programı', en: 'The brief' },
      body: { tr: 'Ne, ne kadar ve kimin için. Konut, otel, ticaret ve ortak alanların oranı.', en: 'What, how much, and for whom. The ratio of housing, hotel, retail and shared space.' },
    },
    {
      title: { tr: 'Karar', en: 'The decision' },
      body: { tr: 'Seçenekler yatırımcıyla birlikte değerlendirilir; seçilen yol mimari projenin başlangıcı olur.', en: 'The options are weighed with the investor; the chosen path becomes the start of the architectural project.' },
    },
  ] as { title: L; body: L }[],
  example: 'borncity',
};
