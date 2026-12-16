import type { EmriIkones } from '@/components/Ikona';

import type { Tema } from './tokenat';

// Çdo kategori ka ikonën dhe një ngjyrë të butë të vetën (sipas emrit në tabelën categories).
// Ngjyrat janë të zbehura me qëllim: kategoritë dallohen, por nuk e kthejnë ekranin në ylber.
export type PamjaEKategorise = { ikona: EmriIkones; ngjyra: string; sfondi: string };

type Ngjyra = { errët: string; çelët: string };

const KATEGORITE: Record<string, { ikona: EmriIkones; ngjyra: Ngjyra }> = {
  Flokë: { ikona: 'flokë', ngjyra: { errët: '#E2B6BF', çelët: '#A2566D' } }, // trëndafil
  Grim: { ikona: 'grim', ngjyra: { errët: '#E6C48A', çelët: '#86621A' } }, // ar i butë
  Thonj: { ikona: 'thonj', ngjyra: { errët: '#C3A6F4', çelët: '#72459B' } }, // lavandë
  'Vetulla & qerpikë': { ikona: 'vetulla', ngjyra: { errët: '#A8CDB9', çelët: '#3D7357' } }, // sherebelë
};

const PARAZGJEDHUR = { ikona: 'shkendija' as EmriIkones, ngjyra: { errët: '#C3A6F4', çelët: '#72459B' } };

/** Hex → rgba me tejdukshmëri, për sfondin e ikonës. */
function meTejdukshmeri(hex: string, alfa: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alfa})`;
}

export function pamjaEKategorise(emri: string | undefined, tema: Tema): PamjaEKategorise {
  const k = (emri && KATEGORITE[emri]) || PARAZGJEDHUR;
  const ngjyra = k.ngjyra[tema.emri];
  return { ikona: k.ikona, ngjyra, sfondi: meTejdukshmeri(ngjyra, tema.emri === 'errët' ? 0.14 : 0.1) };
}
