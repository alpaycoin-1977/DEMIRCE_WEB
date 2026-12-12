import type { APIRoute } from 'astro';
import { SITE } from '~/data/site';
import { projects, placeLabel } from '~/data/projects';
import { sectors } from '~/data/expertise';
import { logical, projectUrl } from '~/i18n/ui';
import { sectorUrl, preInvestUrl, expertiseUrl } from '~/data/expertise';

/**
 * llms.txt — yapay zekâ asistanları için sitenin kısa, olgusal özeti.
 * Bilgiler veri dosyalarından üretilir; elle yazılmış iddia içermez.
 * Adresler her zaman gerçek alan adını gösterir.
 */
const abs = (path: string) => new URL(logical(path), SITE.url).href;

export const GET: APIRoute = () => {
  const lines: string[] = [];
  lines.push(`# ${SITE.name}`);
  lines.push('');
  lines.push(
    `> ${SITE.shortName}, İzmir merkezli bir mimarlık ofisidir. Otel, konut ve karma kullanım projelerinde mimarlık ve iç mimarlık hizmeti verir. Mimari yolculuğu ${SITE.founded} yılında başlamıştır.`,
  );
  lines.push('');
  lines.push(`${SITE.shortName} is an architecture office based in İzmir, Türkiye. It designs hotels, housing and mixed-use projects and provides architecture and interior architecture services. Its architectural journey began in ${SITE.founded}.`);
  lines.push('');
  lines.push('## Kurucu / Founder');
  lines.push('- Alpay Demirci, mimar. Dokuz Eylül Üniversitesi Mimarlık Fakültesi Mimarlık Bölümü, 2001 mezunu. İlk işini 1999’da öğrenciyken aldı. İlk ödülü: Archiprix, 2001.');
  lines.push('- Alpay Demirci, architect. Graduated from Dokuz Eylül University, Department of Architecture, in 2001. Took on his first commission in 1999 as a student. First award: Archiprix, 2001.');
  lines.push('');
  lines.push('## İletişim / Contact');
  lines.push(`- Adres: ${SITE.address.street}, ${SITE.address.district}, ${SITE.address.city}, ${SITE.address.countryName.tr}`);
  lines.push(`- Telefon: ${SITE.phone}`);
  lines.push(`- E-posta: ${SITE.email}`);
  lines.push(`- Web: ${SITE.url}`);
  lines.push('');
  lines.push('## Yaklaşım / Approach');
  lines.push(`- [Yaklaşım ve manifesto](${abs('/yaklasim/')}): Önce yer okunur. Topoğrafya, güneş, rüzgâr ve komşuluk ilk tasarım kararlarıdır.`);
  lines.push(`- [Approach and manifesto](${abs('/en/approach/')}): First, the place is read.`);
  lines.push(`- [Ofis](${abs('/ofis/')}) · [Studio](${abs('/en/studio/')})`);
  lines.push('');
  lines.push('## Uzmanlık / Expertise');
  lines.push(`- [Uzmanlık](${abs(expertiseUrl('tr'))})`);
  for (const s of sectors) lines.push(`- [${s.title.tr}](${abs(sectorUrl(s, 'tr'))}): ${s.claim.tr}`);
  lines.push(`- [Yatırım öncesi: arsa okuması ve program](${abs(preInvestUrl('tr'))})`);
  lines.push('');
  lines.push('## Projeler / Projects');
  for (const p of projects) {
    const where = placeLabel(p, 'tr');
    const meta = [where === '—' ? '' : where, p.year].filter(Boolean).join(', ');
    lines.push(`- [${p.title.tr}](${abs(projectUrl(p.slug, 'tr'))})${meta ? ` (${meta})` : ''}: ${p.summary.tr}`);
  }
  lines.push('');
  lines.push('## Diğer / Other');
  lines.push(`- [Notlar](${abs('/gunluk/')}) · [Journal](${abs('/en/journal/')})`);
  lines.push(`- [İletişim ve ön görüşme](${abs('/iletisim/')}) · [Contact](${abs('/en/contact/')})`);
  lines.push('');
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
