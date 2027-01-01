import { expect, test } from '@jest/globals';

import { idETeSherbimeve, oraretEPjeseve, tjeratNeVizite, totaliIVizites } from '@/lib/vizita';

const flok = { duration_min: 30, price: 12.5 };
const grim = { duration_min: 45, price: 30 };

test('totali mbledh minutat dhe çmimet', () => {
  expect(totaliIVizites([flok, grim])).toEqual({ minuta: 75, cmimi: 42.5 });
});

test('shërbimet vijnë njëri pas tjetrit', () => {
  const p = oraretEPjeseve([flok, grim], new Date('2027-01-04T09:00:00Z'));
  expect(p.map((x) => x.fillimi.toISOString().slice(11, 16) + '-' + x.fundi.toISOString().slice(11, 16))).toEqual(['09:00-09:30', '09:30-10:15']);
});

test('adresa: një, disa, përsëritje dhe vlera të pavlefshme', () => {
  expect(idETeSherbimeve('3')).toEqual([3]);
  expect(idETeSherbimeve('3-7-3')).toEqual([3, 7]);
  expect(idETeSherbimeve('abc')).toEqual([]);
  expect(idETeSherbimeve(undefined)).toEqual([]);
  expect(idETeSherbimeve('1-2-3-4-5-6')).toHaveLength(5);
});

test('vizita: vetëm terminet aktive me të njëjtin visit_id, në të njëjtën ditë', () => {
  const t = (id: number, visit_id: string | null, status = 'ne_pritje', dita = '04') => ({ id, visit_id, status, starts_at: `2027-01-${dita}T10:00:00Z` });
  const te = [t(1, 'a'), t(2, 'a'), t(3, 'a', 'anuluar'), t(4, 'b'), t(5, null), t(6, null), t(7, 'a', 'konfirmuar', '05')];
  expect(tjeratNeVizite(te[0], te).map((x) => x.id)).toEqual([2]);
  expect(tjeratNeVizite(te[4], te)).toEqual([]);
});
