// Një vizitë: disa shërbime njëri pas tjetrit, në të njëjtin rezervim.

/** Sa shërbime pranon databaza në një rezervim (visit_services te migrimi 001400). */
export const SHERBIME_MAX = 5;

type Pjesa = { duration_min: number; price: number };

export function totaliIVizites(sherbimet: Pjesa[]): { minuta: number; cmimi: number } {
  return {
    minuta: sherbimet.reduce((s, x) => s + x.duration_min, 0),
    cmimi: sherbimet.reduce((s, x) => s + Number(x.price), 0),
  };
}

/** Fillimi dhe fundi i secilit shërbim, kur vizita nis në `fillimi`. */
export function oraretEPjeseve(sherbimet: Pjesa[], fillimi: Date): { fillimi: Date; fundi: Date }[] {
  let koha = fillimi.getTime();
  return sherbimet.map((s) => {
    const nga = koha;
    koha += s.duration_min * 60_000;
    return { fillimi: new Date(nga), fundi: new Date(koha) };
  });
}

/** Id-të nga adresa /rezervo/3 ose /rezervo/3-7, pa përsëritje. */
export function idETeSherbimeve(teksti: string | undefined): number[] {
  const numrat = (teksti ?? '').split('-').map(Number).filter((x) => Number.isSafeInteger(x) && x > 0);
  return [...new Set(numrat)].slice(0, SHERBIME_MAX);
}

/** Terminet e tjera aktive të së njëjtës vizitë. Ajo që salloni e zhvendosi në një ditë tjetër nuk është më bashkë. */
export function tjeratNeVizite<T extends { id: number; starts_at: string; visit_id?: string | null; status: string }>(t: T, terminet: T[]): T[] {
  if (!t.visit_id) return [];
  const dita = new Date(t.starts_at).toDateString();
  return terminet.filter((x) => x.id !== t.id && x.visit_id === t.visit_id && new Date(x.starts_at).toDateString() === dita && (x.status === 'ne_pritje' || x.status === 'konfirmuar'));
}
