// Llogaritjet e kalendarit me orë: gjithçka në minuta nga mesnata, sipas orës së sallonit.
import { ditaESallonit, oraESallonit, type Perioda, type TerminiOperacional } from './operacionet';

export const HAPI = 30;
type Interval = { nga: number; deri: number };

/** "10:30" ose "10:30:00" → 630; "24:00" → 1440. */
export const siMinuta = (ora: string) => Number(ora.slice(0, 2)) * 60 + Number(ora.slice(3, 5));
export const siOre = (minuta: number) => `${String(Math.floor(minuta / 60)).padStart(2, '0')}:${String(minuta % 60).padStart(2, '0')}`;

/** Fillimi dhe fundi i një intervali brenda ditës. Një fund në mesnatë lexohet si 24:00. */
export function brendaDites(nga: string, deri: string): Interval {
  const fundi = siMinuta(oraESallonit(deri));
  return { nga: siMinuta(oraESallonit(nga)), deri: fundi === 0 ? 1440 : fundi };
}

/** Orët që tregon boshti: nga hapja më e hershme te mbyllja më e vonshme, të rrumbullakuara në orë të plota. */
export function kufijteEBoshtit(periudhat: Perioda[], terminet: TerminiOperacional[]): Interval | null {
  const teGjitha = [
    ...periudhat.flatMap((p) => p.open.map(([a, b]) => brendaDites(a, b))),
    ...terminet.map((t) => brendaDites(t.starts_at, t.ends_at)),
  ];
  if (!teGjitha.length) return null;
  return {
    nga: Math.floor(Math.min(...teGjitha.map((x) => x.nga)) / 60) * 60,
    deri: Math.ceil(Math.max(...teGjitha.map((x) => x.deri)) / 60) * 60,
  };
}

/** Intervalet e lira që mund të preken: pa ato që kanë kaluar. */
export function teLirat(periudha: Perioda, tani: number): Interval[] {
  const sot = ditaESallonit(new Date(tani));
  if (periudha.day < sot) return [];
  const tashti = periudha.day === sot ? siMinuta(oraESallonit(new Date(tani).toISOString())) : -1;
  return periudha.available.map(([a, b]) => brendaDites(a, b))
    .map((x) => ({ nga: x.nga > tashti ? x.nga : Math.ceil((tashti + 1) / HAPI) * HAPI, deri: x.deri }))
    .filter((x) => x.nga < x.deri);
}

/** Ora që u prek brenda një intervali të lirë, e rrumbullakuar poshtë në gjysmë ore. */
export function oraEPrekur(interval: Interval, minutaNgaFillimi: number): number {
  const m = interval.nga + Math.floor(Math.max(0, minutaNgaFillimi) / HAPI) * HAPI;
  return Math.min(m, interval.deri - 1);
}
