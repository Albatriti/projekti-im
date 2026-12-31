import { expect, test } from '@jest/globals';
import { readdirSync, readFileSync } from 'fs';
import { join } from 'path';

import { hapesira, ikona, tipografia } from '@/theme/tokenat';

// Mban të njëjta ikonat dhe hapësirat te ekranet e klientes (sugjerim i testueses T1).
const rrenja = join(__dirname, '..', 'src');
const skedaret = ['app', 'components'].flatMap((d) =>
  readdirSync(join(rrenja, d), { recursive: true, encoding: 'utf8' })
    .map((f) => join(d, f).replace(/\\/g, '/'))
    .filter((f) => f.endsWith('.tsx') && !f.includes('salloni/')),
);

function gjej(shprehja, lejohet) {
  return skedaret.flatMap((f) =>
    [...readFileSync(join(rrenja, f), 'utf8').matchAll(shprehja)]
      .filter((m) => !lejohet(Number(m[1])))
      .map((m) => `${f}: ${m[0]}`),
  );
}

test('ikonat përdorin vetëm madhësitë e sistemit (mbi 28 janë dekor)', () => {
  expect(skedaret.length).toBeGreaterThan(20);
  const lejuara = Object.values(ikona);
  expect(gjej(/<Ikona\b[^>]*?madhesia=\{(\d+)\}/g, (v) => v > ikona.shume_e_madhe || lejuara.includes(v))).toEqual([]);
});

test('hapësirat përdorin vetëm shkallën e sistemit', () => {
  const lejuara = Object.values(hapesira);
  expect(gjej(/\b(?:gap|(?:padding|margin)[A-Za-z]*): (\d+)(?=[,\s}])(?! \+)/g, (v) => v === 0 || lejuara.includes(v))).toEqual([]);
});

test('madhësitë e shkronjave vijnë nga shkalla e sistemit', () => {
  const lejuara = Object.values(tipografia).map((t) => t.fontSize);
  expect(gjej(/fontSize: ([\d.]+)(?=[,\s}])/g, (v) => lejuara.includes(v))).toEqual([]);
});

test('ekranet e klientes nuk përdorin useRuaj, që lejon vetëm pronaren', () => {
  expect(skedaret.filter((f) => readFileSync(join(rrenja, f), 'utf8').includes('useRuaj'))).toEqual([]);
});
