// Testet për përkthimin e gabimeve në shqip (src/lib/gabimet.ts).
import { describe, expect, jest, test } from '@jest/globals';

import { neShqip } from '@/lib/gabimet';

describe('neShqip', () => {
  test('gabim i hyrjes nga Supabase (Error)', () => {
    expect(neShqip(new Error('Invalid login credentials'))).toBe('Email-i ose fjalëkalimi është gabim.');
  });

  test('gabim si objekt i thjeshtë (pa internet)', () => {
    expect(neShqip({ message: 'TypeError: Network request failed' })).toBe(
      'Nuk ka lidhje me internetin. Kontrollo internetin dhe provo sërish.',
    );
  });

  test('lexon edhe "details" të objektit', () => {
    expect(neShqip({ message: 'Error', details: 'JWT expired' })).toBe('Sesioni ka skaduar. Dil dhe hyr sërish.');
  });

  test('mesazhi që e shkruajmë vetë në shqip kalon i pandryshuar', () => {
    expect(neShqip(new Error('Kjo orë sapo u zu. Zgjidh një orë tjetër.'))).toBe(
      'Kjo orë sapo u zu. Zgjidh një orë tjetër.',
    );
  });

  test('gabim i panjohur: mesazh i përgjithshëm, origjinali në konsolë', () => {
    const konsola = jest.spyOn(console, 'warn').mockImplementation(() => {});
    expect(neShqip(new Error('Something unexpected'))).toBe('Diçka shkoi keq. Provo sërish.');
    expect(neShqip(null, 'Rezervë')).toBe('Rezervë');
    expect(konsola).toHaveBeenCalled();
    konsola.mockRestore();
  });
});
