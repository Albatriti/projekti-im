// Testet për kontrollin e formularit të hyrjes (src/lib/kontrolli.ts) dhe të anulimit.
import { describe, expect, test } from '@jest/globals';

import { mundTeAnulohet } from '@/components/terminet/statusi';
import { gabimIEmailit, gabimIEmrit, gabimIFjalekalimit, gabimITelefonit } from '@/lib/kontrolli';

describe('gabimIEmailit', () => {
  test('email i saktë (edhe me hapësira rreth tij)', () => {
    expect(gabimIEmailit('emri@gmail.com')).toBeNull();
    expect(gabimIEmailit('  emri.mbiemri@uni-pr.edu  ')).toBeNull();
  });

  test('bosh', () => {
    expect(gabimIEmailit('   ')).toBe('Shkruaj email-in.');
  });

  test.each(['emri', 'emri@', 'emri@gmail', '@gmail.com', 'emri @gmail.com'])('jo email: %s', (email) => {
    expect(gabimIEmailit(email)).toMatch(/nuk duket si email/);
  });
});

describe('gabimIFjalekalimit', () => {
  test('bosh', () => {
    expect(gabimIFjalekalimit('', 'hyr')).toBe('Shkruaj fjalëkalimin.');
  });

  test('te hyrja nuk kontrollohet gjatësia (e kontrollon serveri)', () => {
    expect(gabimIFjalekalimit('abc', 'hyr')).toBeNull();
  });

  test('te krijimi: të paktën 6 shenja', () => {
    expect(gabimIFjalekalimit('abc12', 'krijo')).toMatch(/të paktën 6/);
    expect(gabimIFjalekalimit('abc123', 'krijo')).toBeNull();
  });
});

describe('mundTeAnulohet', () => {
  const tani = Date.parse('2026-12-15T10:00:00Z');
  const neser = '2026-12-16T10:00:00Z';
  const dje = '2026-12-14T10:00:00Z';

  test('termin aktiv në të ardhmen: po', () => {
    expect(mundTeAnulohet('ne_pritje', neser, tani)).toBe(true);
    expect(mundTeAnulohet('konfirmuar', neser, tani)).toBe(true);
  });

  test('termin që ka kaluar: jo', () => {
    expect(mundTeAnulohet('konfirmuar', dje, tani)).toBe(false);
  });

  test('i anuluar ose i refuzuar: jo', () => {
    expect(mundTeAnulohet('anuluar', neser, tani)).toBe(false);
    expect(mundTeAnulohet('refuzuar', neser, tani)).toBe(false);
  });
});

describe('profili', () => {
  test('emri: të paktën 2 shkronja, pa hapësirat anash', () => {
    expect(gabimIEmrit('Arta Krasniqi')).toBeNull();
    expect(gabimIEmrit('  A ')).toMatch(/të paktën 2/);
    expect(gabimIEmrit('a'.repeat(61))).toMatch(/shumë i gjatë/);
  });

  test('telefoni: opsional, vetëm shifra, hapësira dhe + në fillim', () => {
    expect(gabimITelefonit('')).toBeNull();
    expect(gabimITelefonit('+383 44 123 456')).toBeNull();
    expect(gabimITelefonit('044123456')).toBeNull();
    expect(gabimITelefonit('044-123-456')).toMatch(/vetëm me shifra/);
    expect(gabimITelefonit('12345')).toMatch(/vetëm me shifra/);
  });
});
