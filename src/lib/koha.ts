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

/**
 * A është salloni hapur tani, dhe teksti për etiketën:
 * "Hapur tani · deri 19:00", "Hapet sot në 09:00", "Hapet nesër në 09:00", "Hapet të hënën në 09:00".
 */
export function statusiISallonit(tani: Date = new Date()): { hapur: boolean; teksti: string } {
  const punon = (d: number) => (salloni.diteTePunes as readonly number[]).includes(d);
  const oraTani = tani.getHours() + tani.getMinutes() / 60;
  const mbyllet = `${dyShifra(salloni.mbylletNe)}:00`;
  const hapet = `${dyShifra(salloni.hapetNe)}:00`;

  if (punon(tani.getDay()) && oraTani >= salloni.hapetNe && oraTani < salloni.mbylletNe) {
    return { hapur: true, teksti: `Hapur tani · deri ${mbyllet}` };
  }
  if (punon(tani.getDay()) && oraTani < salloni.hapetNe) {
    return { hapur: false, teksti: `Mbyllur · hapet sot në ${hapet}` };
  }
  // Dita e ardhshme e punës (brenda një jave)
  for (let i = 1; i <= 7; i++) {
    const d = (tani.getDay() + i) % 7;
    if (punon(d)) {
      const kur = i === 1 ? 'nesër' : DITET_KALLEZORE[d];
      return { hapur: false, teksti: `Mbyllur · hapet ${kur} në ${hapet}` };
    }
  }
  return { hapur: false, teksti: 'Mbyllur' };
}

// "të hënën", "të martën"... (për "hapet të hënën")
const DITET_KALLEZORE = ['të dielën', 'të hënën', 'të martën', 'të mërkurën', 'të enjten', 'të premten', 'të shtunën'];

/** "Mirëmëngjes" / "Mirëdita" / "Mirëmbrëma" sipas orës. */
export function pershendetja(tani: Date = new Date()): string {
  const h = tani.getHours();
  if (h >= 5 && h < 12) return 'Mirëmëngjes';
  if (h >= 12 && h < 18) return 'Mirëdita';
  return 'Mirëmbrëma';
}

/** Për kërkim: pa dallim shkronjash dhe pa ë/ç ("manikyr" gjen "Manikyr", "cmim" gjen "çmim"). */
export function normalizo(tekst: string): string {
  return tekst.toLowerCase().replace(/ë/g, 'e').replace(/ç/g, 'c').trim();
}

export type PjesaEDites = 'Paradite' | 'Pasdite' | 'Mbrëmje';

/** Paradite (para 12:00), Pasdite (12:00–16:59), Mbrëmje (17:00 e tutje). */
export function pjesaEDites(data: Date): PjesaEDites {
  const h = data.getHours();
  if (h < 12) return 'Paradite';
  if (h < 17) return 'Pasdite';
  return 'Mbrëmje';
}

/**
 * Kur kujtesa duhet të dalë: një ditë para; nëse kjo ka kaluar, dy orë para;
 * nëse edhe kjo ka kaluar, s'ka kujtesë. (E eksportuar që të testohet.)
 */
export function kohaEKujteses(fillimi: Date, tani: Date): { kur: Date; neser: boolean } | null {
  const ditePara = new Date(fillimi.getTime() - 24 * 60 * 60_000);
  if (ditePara > tani) return { kur: ditePara, neser: true };
  const dyOrePara = new Date(fillimi.getTime() - 2 * 60 * 60_000);
  if (dyOrePara > tani) return { kur: dyOrePara, neser: false };
  return null;
}
