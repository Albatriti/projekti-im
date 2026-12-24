import type { MbylljaETerminit } from '@/data/api';

// Salloni zgjedh arsye të gatshme të shkruara nga këndvështrimi i tij; klientes i drejtohemi me "ti".
const PER_KLIENTEN: Record<string, string> = {
  'Klientja nuk erdhi.': 'Nuk erdhe në termin.',
  'U dakordua me klienten.': 'U dakordove me sallonin.',
  'Arsye tjetër.': '',
};

/** Arsyeja siç i shfaqet klientes, ose null kur s'ka çfarë t'i tregohet. */
export function arsyejaPerKlienten(arsyeja: string | null): string | null {
  if (!arsyeja) return null;
  const [zgjedhur, ...shpjegimi] = arsyeja.split(' — ');
  return [PER_KLIENTEN[zgjedhur] ?? zgjedhur, shpjegimi.join(' — ')].filter(Boolean).join(' ') || null;
}

/** Kush e mbylli terminin. Pa të dhëna mbetet teksti i përgjithshëm i statusit. */
export function shpjegimiIMbylljes(m: MbylljaETerminit | undefined, status: string): string | null {
  if (!m || status !== 'anuluar') return null;
  if (m.actor === 'klientja') return 'E anulove ti.';
  if (m.actor === 'skadoi') return 'Salloni nuk u përgjigj para orës së terminit, prandaj kërkesa u mbyll.';
  return 'Salloni e anuloi këtë termin.';
}
