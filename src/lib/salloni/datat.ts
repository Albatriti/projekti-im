// Ditët e sallonit si tekst "VVVV-MM-DD" → fjalë që lexohen. Pronarja nuk sheh dhe nuk shkruan kurrë formatin teknik.
import { dataShkurt, emriDites, muajiDheViti } from '@/lib/koha';
import { ditaESallonit, shtoDite } from '@/lib/oraSallonit';

/** Mesdita lokale e asaj dite: e sigurt për emrin e ditës dhe datën, pavarësisht zonës orare. */
export function siData(dita: string): Date {
  return new Date(dita + 'T12:00:00');
}

/** "Sot", "Nesër", "Dje" ose null. */
export function ditaRelative(dita: string, sot = ditaESallonit()): string | null {
  if (dita === sot) return 'Sot';
  if (dita === shtoDite(sot, 1)) return 'Nesër';
  if (dita === shtoDite(sot, -1)) return 'Dje';
  return null;
}

/** "Sot, 24 dhj" · "E premte, 25 dhj" · "E premte, 1 jan 2027" (viti vetëm kur nuk është ky vit). */
export function ditaMeFjale(dita: string, sot = ditaESallonit()): string {
  const d = siData(dita);
  const viti = dita.slice(0, 4) === sot.slice(0, 4) ? '' : ` ${dita.slice(0, 4)}`;
  return `${ditaRelative(dita, sot) ?? emriDites(d)}, ${dataShkurt(d)}${viti}`;
}

/** E hëna e javës së kësaj dite. */
export function fillimiIJaves(dita: string): string {
  return shtoDite(dita, -((siData(dita).getDay() + 6) % 7));
}

export function muajiMeFjale(dita: string): string {
  return muajiDheViti(siData(dita));
}

/** Muaji "VVVV-MM" i zhvendosur me `sa` muaj. */
export function shtoMuaj(muaji: string, sa: number): string {
  const [viti, m] = muaji.split('-').map(Number);
  return new Date(Date.UTC(viti, m - 1 + sa, 1)).toISOString().slice(0, 7);
}

/** Qelizat e një muaji, nga e hëna; null = vend bosh para datës 1. */
export function qelizatEMuajit(muaji: string): (string | null)[] {
  const [viti, m] = muaji.split('-').map(Number);
  const bosh = (siData(`${muaji}-01`).getDay() + 6) % 7;
  const dite = new Date(Date.UTC(viti, m, 0)).getUTCDate();
  return [
    ...Array.from({ length: bosh }, () => null),
    ...Array.from({ length: dite }, (_, i) => `${muaji}-${String(i + 1).padStart(2, '0')}`),
  ];
}

/** "pas 25 min", "pas 2 orë", "tani"; null kur është më shumë se 12 orë larg. */
export function pasSaKohe(fillimi: string, tani: number): string | null {
  const minuta = Math.round((Date.parse(fillimi) - tani) / 60_000);
  if (minuta < 0 || minuta > 12 * 60) return null;
  if (minuta === 0) return 'tani';
  if (minuta < 60) return `pas ${minuta} min`;
  const ore = Math.floor(minuta / 60);
  return minuta % 60 ? `pas ${ore} orë ${minuta % 60} min` : `pas ${ore} orë`;
}

/** "+3 nga 12", "−2 nga 12" ose "njësoj": ndryshimi në numër, sepse përqindja gënjen kur numrat janë të vegjël. */
export function krahasimi(tani: number, para: number): string {
  if (tani === para) return `njësoj si më parë (${para})`;
  return `${tani > para ? '+' : '−'}${Math.abs(tani - para)} nga ${para}`;
}
