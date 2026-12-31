import { afterEach, expect, jest, test } from '@jest/globals';
import { Alert, Linking } from 'react-native';

import { pamjaETerminit } from '@/components/terminet/statusi';
import { hapLidhjen, lidhjaEKalendarit } from '@/lib/lidhjet';
import { çelët, errët } from '@/theme/tokenat';

afterEach(() => { jest.restoreAllMocks(); });

test('kur adresa e parë nuk hapet, provohet e dyta pa mesazh gabimi', async () => {
  const hap = jest.spyOn(Linking, 'openURL').mockRejectedValueOnce(new Error('x')).mockResolvedValueOnce(undefined);
  const mesazhi = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await expect(hapLidhjen(['geo:1,2', 'https://harta'], 'Harta', 'Ndihma')).resolves.toBe(true);
  expect(hap).toHaveBeenLastCalledWith('https://harta');
  expect(mesazhi).not.toHaveBeenCalled();
});

test('kur asgjë nuk hapet, klientja e merr vesh', async () => {
  jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('x'));
  const mesazhi = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await expect(hapLidhjen(['tel:1'], 'Telefono: nuk u hap', 'Numri 1')).resolves.toBe(false);
  expect(mesazhi).toHaveBeenCalledWith('Telefono: nuk u hap', 'Numri 1');
});

test('lidhja e kalendarit e ka kohën në UTC dhe tekstin të koduar', () => {
  const u = new URL(lidhjaEKalendarit({
    titulli: 'Vetulla & qerpikë', vendi: 'Istog', fillimi: '2027-01-04T10:00:00+01:00', fundi: '2027-01-04T10:45:00+01:00',
  }));
  expect(u.searchParams.get('dates')).toBe('20270104T090000Z/20270104T094500Z');
  expect(u.searchParams.get('text')).toBe('Vetulla & qerpikë');
});

test('vetëm termini i konfirmuar që ka mbaruar del si i përfunduar', () => {
  const ends_at = '2027-01-04T10:00:00Z';
  const pas = Date.parse(ends_at) + 1;
  expect(pamjaETerminit({ status: 'konfirmuar', ends_at }, çelët, pas).teksti).toBe('I përfunduar');
  expect(pamjaETerminit({ status: 'konfirmuar', ends_at }, çelët, pas - 2).teksti).toBe('I konfirmuar');
  expect(pamjaETerminit({ status: 'anuluar', ends_at }, çelët, pas).teksti).toBe('I anuluar');
});

function ndricimi(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

test.each([['errët', errët], ['çelët', çelët]] as const)('tekstet lexohen në çdo sfond, tema %s', (_, n) => {
  for (const teksti of [n.teksti, n.tekstiDyte, n.tekstiZbehte, n.kryesorja]) {
    for (const sfondi of [n.sfondi, n.siperfaqja, n.siperfaqjaENgritur]) {
      const [a, b] = [ndricimi(teksti), ndricimi(sfondi)].sort((x, y) => y - x);
      expect((a + 0.05) / (b + 0.05)).toBeGreaterThanOrEqual(4.5);
    }
  }
});
