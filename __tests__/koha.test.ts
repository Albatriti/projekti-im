// Testet për oraret e sallonit (src/lib/koha.ts).
// Orari nga konfigurimi: e hënë–e shtunë, 09:00–18:00, terminet çdo 30 minuta.
// Datat: 14 dhj 2026 = e hënë, 15 = e martë, 19 = e shtunë, 20 = e diel.
import { afterEach, beforeEach, describe, expect, jest, test } from '@jest/globals';

import {
  ditetEPunes,
  kohetEKujteses,
  kohezgjatja,
  normalizo,
  oraretELira,
  pershendetja,
  pjesaEDites,
  statusiISallonit,
} from '@/lib/koha';

/** Data lokale: koha(15, 10, 30) = 15 dhjetor 2026, 10:30 */
const koha = (dita: number, ora = 0, minuta = 0) => new Date(2026, 11, dita, ora, minuta);
const oraTekst = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
const intervali = (nga: Date, deri: Date) => ({ starts_at: nga.toISOString(), ends_at: deri.toISOString() });

beforeEach(() => {
  jest.useFakeTimers();
  // "Tani" është e hëna 14 dhjetor, ora 08:00, që e marta të jetë krejt në të ardhmen.
  jest.setSystemTime(koha(14, 8));
});
afterEach(() => {
  jest.useRealTimers();
});

describe('oraretELira', () => {
  test('ditë e lirë: nga 09:00 deri në orën e fundit që mbaron para 18:00', () => {
    const lira = oraretELira(koha(15), 60, []);
    expect(oraTekst(lira[0])).toBe('09:00');
    expect(oraTekst(lira[lira.length - 1])).toBe('17:00'); // 17:00–18:00 mbaron saktë në mbyllje
    expect(lira).toHaveLength(17); // 09:00, 09:30, … 17:00
  });

  test('shërbimi i gjatë nuk kalon orën e mbylljes', () => {
    const lira = oraretELira(koha(15), 180, []); // Balayage, 3 orë
    expect(oraTekst(lira[lira.length - 1])).toBe('15:00');
  });

  test('nuk mbivendoset me një termin të zënë', () => {
    const zene = [intervali(koha(15, 10), koha(15, 11))]; // 10:00–11:00 e zënë
    const oret = oraretELira(koha(15), 60, zene).map(oraTekst);
    expect(oret).toContain('09:00'); // 09:00–10:00 mbaron kur fillon tjetri: lejohet
    expect(oret).not.toContain('09:30'); // 09:30–10:30 do ta prekte
    expect(oret).not.toContain('10:00');
    expect(oret).not.toContain('10:30');
    expect(oret).toContain('11:00'); // fillon kur mbaron tjetri: lejohet
  });

  test('oraret që kanë kaluar sot nuk ofrohen', () => {
    jest.setSystemTime(koha(15, 12, 10));
    const lira = oraretELira(koha(15), 30, []);
    expect(oraTekst(lira[0])).toBe('12:30');
  });

  test('ditë plot: asnjë orë e lirë', () => {
    const zene = [intervali(koha(15, 9), koha(15, 18))];
    expect(oraretELira(koha(15), 30, zene)).toEqual([]);
  });
});

describe('statusiISallonit', () => {
  test('brenda orarit: hapur', () => {
    expect(statusiISallonit(koha(15, 10))).toEqual({ hapur: true, teksti: 'Hapur tani · deri 18:00' });
  });

  test('para hapjes: hapet sot', () => {
    expect(statusiISallonit(koha(15, 7)).teksti).toBe('Mbyllur · hapet sot në 09:00');
  });

  test('pas mbylljes: hapet nesër', () => {
    expect(statusiISallonit(koha(15, 20)).teksti).toBe('Mbyllur · hapet nesër në 09:00');
  });

  test('ora 18:00 saktë: mbyllur', () => {
    expect(statusiISallonit(koha(15, 18)).hapur).toBe(false);
  });

  test('e shtunë mbrëma: e diela s’punon, hapet të hënën', () => {
    expect(statusiISallonit(koha(19, 20)).teksti).toBe('Mbyllur · hapet të hënën në 09:00');
  });

  test('e diel: hapet nesër (e hëna)', () => {
    expect(statusiISallonit(koha(20, 12)).teksti).toBe('Mbyllur · hapet nesër në 09:00');
  });
});

describe('ditetEPunes', () => {
  test('14 ditë përpara, pa të dielat', () => {
    const ditet = ditetEPunes();
    expect(ditet.every((d) => d.getDay() !== 0)).toBe(true);
    expect(ditet[0].getDate()).toBe(14); // sot (e hënë)
    expect(ditet).toHaveLength(12); // 14 ditë − 2 të diela
  });
});

describe('ndihmësit e tekstit', () => {
  test('pershendetja sipas orës', () => {
    expect(pershendetja(koha(15, 8))).toBe('Mirëmëngjes');
    expect(pershendetja(koha(15, 14))).toBe('Mirëdita');
    expect(pershendetja(koha(15, 21))).toBe('Mirëmbrëma');
  });

  test('pjesaEDites', () => {
    expect(pjesaEDites(koha(15, 11, 30))).toBe('Paradite');
    expect(pjesaEDites(koha(15, 12))).toBe('Pasdite');
    expect(pjesaEDites(koha(15, 17))).toBe('Mbrëmje');
  });

  test('kohezgjatja', () => {
    expect(kohezgjatja(45)).toBe('45 min');
    expect(kohezgjatja(120)).toBe('2 orë');
    expect(kohezgjatja(90)).toBe('1 orë 30 min');
  });

  test('normalizo: kërkimi pa ë/ç dhe pa shkronja të mëdha', () => {
    expect(normalizo('  Ngjyrosje Flokësh ')).toBe('ngjyrosje flokesh');
    expect(normalizo('Çmimi')).toBe('cmimi');
    expect(normalizo('Grim nusërie').includes(normalizo('NUSERI'))).toBe(true);
  });
});

describe('kohetEKujteses', () => {
  test('termin pas disa ditësh: 24 orë dhe 2 orë para', () => {
    expect(kohetEKujteses(koha(17, 10), koha(14, 8))).toEqual([
      { kur: koha(16, 10), orePara: 24 },
      { kur: koha(17, 8), orePara: 2 },
    ]);
  });

  test('termin brenda 24 orësh: vetëm 2 orë para', () => {
    expect(kohetEKujteses(koha(14, 18), koha(14, 8))).toEqual([{ kur: koha(14, 16), orePara: 2 }]);
  });

  test('termin pas më pak se dy orësh: pa kujtesë', () => {
    expect(kohetEKujteses(koha(14, 9), koha(14, 8))).toEqual([]);
  });
});
