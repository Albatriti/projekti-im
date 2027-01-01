import type { EmriIkones } from '@/components/Ikona';
import type { Statusi } from '@/data/api';
import type { Ngjyrat } from '@/theme/tokenat';

// Pamja e statusit të një termini. Kuptohet edhe pa ngjyrë: ka gjithmonë tekst dhe ikonë.
export function pamjaEStatusit(
  s: Statusi,
  n: Ngjyrat,
): { teksti: string; ngjyra: string; sfondi: string; ikona: EmriIkones; shpjegimi: string } {
  switch (s) {
    case 'ne_pritje':
      return {
        teksti: 'Në pritje',
        ngjyra: n.pritje,
        sfondi: n.pritjeSfondi,
        ikona: 'pritje',
        shpjegimi: 'Salloni ende s’e ka konfirmuar. Statusi ndryshon këtu sapo ta konfirmojë.',
      };
    case 'konfirmuar':
      return {
        teksti: 'I konfirmuar',
        ngjyra: n.sukses,
        sfondi: n.suksesSfondi,
        ikona: 'ok',
        shpjegimi: 'Salloni të pret. Nëse s’mund të vish, anuloje sa më herët.',
      };
    case 'refuzuar':
      return {
        teksti: 'I refuzuar',
        ngjyra: n.gabim,
        sfondi: n.gabimSfondi,
        ikona: 'x',
        shpjegimi: 'Salloni nuk mund ta pranojë këtë orë. Provo një ditë ose orë tjetër.',
      };
    case 'anuluar':
      return {
        teksti: 'I anuluar',
        ngjyra: n.neutral,
        sfondi: n.neutralSfondi,
        ikona: 'x',
        shpjegimi: 'Ky termin u anulua.',
      };
  }
}

/** Si statusi, por një termin i konfirmuar që ka mbaruar i shfaqet klientes si i përfunduar. */
export function pamjaETerminit(t: { status: Statusi; ends_at: string }, n: Ngjyrat, tani: number) {
  if (t.status !== 'konfirmuar' || tani === 0 || Date.parse(t.ends_at) > tani) return pamjaEStatusit(t.status, n);
  return {
    teksti: 'I përfunduar',
    ngjyra: n.kryesorja,
    sfondi: n.kryesorjaEButë,
    ikona: 'shkendija' as EmriIkones,
    shpjegimi: 'Ky termin ka kaluar. Mund ta rezervosh përsëri kur të duash.',
  };
}

/** Termini mund të anulohet vetëm kur është aktiv dhe ende s'ka filluar. */
export function mundTeAnulohet(status: Statusi, fillimi: string, tani: number): boolean {
  return (status === 'ne_pritje' || status === 'konfirmuar') && Date.parse(fillimi) > tani;
}
