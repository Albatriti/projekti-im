import { expect, test } from '@jest/globals';
import { cmimiTerminit, formatoEuro } from '@/lib/cmimiTerminit';
import { pershkruajOrarin, statusiOraritPublik, type OrariPublik } from '@/lib/orariPublik';

test.each([
  [25, 70, 'Çmimi i rezervuar', 25],
  [0, 25, 'Çmimi i rezervuar', 0],
  [null, 70, 'Çmimi aktual', 70],
  [undefined, 0, 'Çmimi aktual', 0],
  [undefined, null, 'Çmimi i padisponueshëm', null],
] as const)('appointment price uses the authorized source (%s, %s)', (historical, current, etiketa, amount) => {
  expect(cmimiTerminit(historical, current)).toEqual({ etiketa, vlera: amount === null ? null : formatoEuro(amount) });
});

test.each([[0, '0 €'], [15, '15 €'], [12.5, '12,50 €'], [1640.5, '1 640,50 €']])('çmimi %s shkruhet %s', (vlera, teksti) => {
  expect(formatoEuro(vlera).replace(/\u00a0/g, ' ')).toBe(teksti);
});

const intervali = (from: string, to: string) => ({
  fillimi: '2027-01-04T' + from + ':00Z', fundi: '2027-01-04T' + to + ':00Z',
});

test('regular and exceptional windows are distinguished per category in salon time', () => {
  const dita = '2027-01-04';
  const java = [[intervali('08:00','17:00')], [], [], [], [], [], []];
  const orari: OrariPublik = { dita, kategorite: [
    { emri: 'Flokë', java, sot: [intervali('08:00','11:00'), intervali('12:00','17:00')], orarIndryshem: true },
    { emri: 'Grim', java, sot: [], orarIndryshem: true },
  ] };
  expect(pershkruajOrarin(orari, dita)).toContain('Sot (orar i ndryshuar): 09:00–12:00, 13:00–18:00');
  expect(pershkruajOrarin(orari, dita)).toContain('Sot (orar i ndryshuar): Mbyllur');
  expect(pershkruajOrarin(orari, '2027-01-05')).not.toContain('Sot');
  expect(statusiOraritPublik(orari, new Date('2027-01-04T13:00Z')).teksti).toBe('Hapur për disa kategori');
  expect(statusiOraritPublik(orari, new Date('2027-01-04T11:30Z')).teksti).toBe('Mbyllur');
  expect(pershkruajOrarin(null, dita)).toBe('Orari i padisponueshëm');
});
