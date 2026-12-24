import { expect, test } from '@jest/globals';

import { ditaMeFjale, ditaRelative, fillimiIJaves, pasSaKohe, qelizatEMuajit, shtoMuaj } from '@/lib/salloni/datat';

test('days read as words, with the year only when it is not the current one', () => {
  expect(ditaMeFjale('2026-12-24', '2026-12-24')).toBe('Sot, 24 dhj');
  expect(ditaMeFjale('2026-12-25', '2026-12-24')).toBe('Nesër, 25 dhj');
  expect(ditaMeFjale('2026-12-28', '2026-12-24')).toBe('E hënë, 28 dhj');
  expect(ditaMeFjale('2027-01-05', '2026-12-24')).toBe('E martë, 5 jan 2027');
  expect(ditaRelative('2026-12-31', '2027-01-01')).toBe('Dje');
});

test('weeks start on Monday, also for Sundays and across the year end', () => {
  expect(fillimiIJaves('2026-12-27')).toBe('2026-12-21');
  expect(fillimiIJaves('2026-12-21')).toBe('2026-12-21');
  expect(fillimiIJaves('2027-01-01')).toBe('2026-12-28');
});

test('the month grid places the first day under its weekday', () => {
  const shkurt = qelizatEMuajit('2028-02'); // vit i brishtë, 1 shkurti është e martë
  expect(shkurt.slice(0, 2)).toEqual([null, '2028-02-01']);
  expect(shkurt.at(-1)).toBe('2028-02-29');
  expect(shtoMuaj('2026-12', 1)).toBe('2027-01');
  expect(shtoMuaj('2027-01', -1)).toBe('2026-12');
});

test('countdown is short and disappears for past or distant appointments', () => {
  const tani = Date.parse('2026-12-24T10:00:00Z');
  expect(pasSaKohe('2026-12-24T10:25:00Z', tani)).toBe('pas 25 min');
  expect(pasSaKohe('2026-12-24T12:15:00Z', tani)).toBe('pas 2 orë 15 min');
  expect(pasSaKohe('2026-12-24T10:00:00Z', tani)).toBe('tani');
  expect(pasSaKohe('2026-12-24T09:00:00Z', tani)).toBeNull();
  expect(pasSaKohe('2026-12-25T10:00:00Z', tani)).toBeNull();
});
