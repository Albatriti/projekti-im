// Ndihmës për ditët dhe oraret, me emra shqip.
// Nuk përdorim Intl/toLocaleDateString, sepse në telefon shqipja nuk del gjithmonë.
import { salloni } from '@/constants/salloni';

const DITET = ['E diel', 'E hënë', 'E martë', 'E mërkurë', 'E enjte', 'E premte', 'E shtunë'];
const MUAJT = ['jan', 'shk', 'mar', 'pri', 'maj', 'qer', 'kor', 'gus', 'sht', 'tet', 'nën', 'dhj'];

const dyShifra = (n: number) => String(n).padStart(2, '0');

/** "14:30" */
export function ora(data: Date): string {
  return `${dyShifra(data.getHours())}:${dyShifra(data.getMinutes())}`;
}

/** "E martë" */
export function emriDites(data: Date): string {
  return DITET[data.getDay()];
}

/** "16 dhj" */
export function dataShkurt(data: Date): string {
  return `${data.getDate()} ${MUAJT[data.getMonth()]}`;
}

/** "E martë, 16 dhj · 14:30" */
export function dataEPlote(data: Date): string {
  return `${emriDites(data)}, ${dataShkurt(data)} · ${ora(data)}`;
}

/** Ditët kur salloni punon, duke filluar nga sot. */
export function ditetEPunes(): Date[] {
  const ditet: Date[] = [];
  const sot = new Date();
  sot.setHours(0, 0, 0, 0);
  for (let i = 0; i < salloni.diteParaprakisht; i++) {
    const dita = new Date(sot);
    dita.setDate(sot.getDate() + i);
    if ((salloni.diteTePunes as readonly number[]).includes(dita.getDay())) ditet.push(dita);
  }
  return ditet;
}

/** Fillimi dhe fundi i orarit të punës për një ditë. */
export function orariIDites(dita: Date): { hapet: Date; mbyllet: Date } {
  const hapet = new Date(dita);
  hapet.setHours(salloni.hapetNe, 0, 0, 0);
  const mbyllet = new Date(dita);
  mbyllet.setHours(salloni.mbylletNe, 0, 0, 0);
  return { hapet, mbyllet };
}

export type Intervali = { starts_at: string; ends_at: string };

/**
 * Oraret e lira për një shërbim që zgjat `minuta`:
 * çdo 30 min nga hapja, shërbimi duhet të mbarojë para mbylljes,
 * nuk mund të jetë në të kaluarën dhe nuk mund të prekë një termin të zënë.
 */
export function oraretELira(dita: Date, minuta: number, teZena: Intervali[]): Date[] {
  const { hapet, mbyllet } = orariIDites(dita);
  const tani = Date.now();
  const zena = teZena.map((z) => ({ nga: Date.parse(z.starts_at), deri: Date.parse(z.ends_at) }));
  const lira: Date[] = [];

  for (let t = hapet.getTime(); t + minuta * 60_000 <= mbyllet.getTime(); t += salloni.hapiMinuta * 60_000) {
    const fund = t + minuta * 60_000;
    if (t <= tani) continue;
    const mbivendoset = zena.some((z) => t < z.deri && fund > z.nga);
    if (!mbivendoset) lira.push(new Date(t));
  }
  return lira;
}

const DITET_SHKURT = ['Die', 'Hën', 'Mar', 'Mër', 'Enj', 'Pre', 'Sht'];
const MUAJT_PLOTE = [
  'Janar', 'Shkurt', 'Mars', 'Prill', 'Maj', 'Qershor',
  'Korrik', 'Gusht', 'Shtator', 'Tetor', 'Nëntor', 'Dhjetor',
];

/** "Enj" */
export function ditaShkurt(data: Date): string {
  return DITET_SHKURT[data.getDay()];
}

/** "Dhjetor 2026" */
export function muajiDheViti(data: Date): string {
  return `${MUAJT_PLOTE[data.getMonth()]} ${data.getFullYear()}`;
}

/** 45 → "45 min", 120 → "2 orë", 90 → "1 orë 30 min" */
export function kohezgjatja(minuta: number): string {
  const ore = Math.floor(minuta / 60);
  const min = minuta % 60;
  if (ore === 0) return `${min} min`;
  return min === 0 ? `${ore} orë` : `${ore} orë ${min} min`;
}

/** A është salloni hapur tani, dhe teksti për etiketën ("Hapur tani · deri 19:00"). */
export function statusiISallonit(): { hapur: boolean; teksti: string } {
  const tani = new Date();
  const punon = (salloni.diteTePunes as readonly number[]).includes(tani.getDay());
  const ora = tani.getHours() + tani.getMinutes() / 60;
  const mbyllet = `${dyShifra(salloni.mbylletNe)}:00`;
  const hapet = `${dyShifra(salloni.hapetNe)}:00`;
  if (punon && ora >= salloni.hapetNe && ora < salloni.mbylletNe) {
    return { hapur: true, teksti: `Hapur tani · deri ${mbyllet}` };
  }
  return { hapur: false, teksti: `Mbyllur · hapet në ${hapet}` };
}
