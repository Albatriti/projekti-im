import { ditaESallonit, oraESallonit } from './oraSallonit';

type Intervali = { fillimi: string; fundi: string };
export type OrariPublik = {
  dita: string;
  kategorite: { emri: string; java: Intervali[][]; sot: Intervali[]; orarIndryshem: boolean }[];
};
const ditet = ['Hën', 'Mar', 'Mër', 'Enj', 'Pre', 'Sht', 'Die'];

function teksti(windows: Intervali[]) {
  return windows.map(({ fillimi, fundi }) =>
    oraESallonit(fillimi) + '–' + (ditaESallonit(new Date(fundi)) !== ditaESallonit(new Date(fillimi))
      ? '24:00' : oraESallonit(fundi))).join(', ') || 'Mbyllur';
}

export function pershkruajOrarin(orari: OrariPublik | null, dita: string) {
  if (!orari?.kategorite.length) return 'Orari i padisponueshëm';
  const kategorite = orari.kategorite.map(({ emri, java, sot, orarIndryshem }) => {
    const grupet = new Map<string, string[]>();
    java.forEach((windows, i) => {
      const oret = teksti(windows);
      grupet.set(oret, [...(grupet.get(oret) ?? []), ditet[i]]);
    });
    const javor = [...grupet].map(([oret, days]) => days.join(', ') + ' ' + oret).join(' · ');
    const sotTeksti = orari.dita === dita && orarIndryshem ? '\nSot (orar i ndryshuar): ' + teksti(sot) : '';
    return { emri, pershkrimi: javor + sotTeksti };
  });
  if (kategorite.every((x) => x.pershkrimi === kategorite[0].pershkrimi)) return kategorite[0].pershkrimi;
  return kategorite.map(({ emri, pershkrimi }) => emri + ': ' + pershkrimi).join('\n');
}

export function statusiOraritPublik(orari: OrariPublik | null, tani: Date) {
  if (!orari?.kategorite.length || orari.dita !== ditaESallonit(tani)) {
    return { hapur: false, teksti: 'Orari i padisponueshëm' };
  }
  const hapur = orari.kategorite.filter(({ sot }) =>
    sot.some(({ fillimi, fundi }) => Date.parse(fillimi) <= +tani && +tani < Date.parse(fundi))).length;
  return { hapur: hapur > 0, teksti: !hapur ? 'Mbyllur' :
    hapur === orari.kategorite.length ? 'Hapur tani' : 'Hapur për disa kategori' };
}
