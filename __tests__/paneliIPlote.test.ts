import { beforeEach, expect, jest, test } from '@jest/globals';

import { merrNjoftimet } from '@/data/njoftimet';
import { brendaDites, kufijteEBoshtit, oraEPrekur, siMinuta, siOre, teLirat } from '@/lib/salloni/boshti';
import { krahasimi } from '@/lib/salloni/datat';
import type { Perioda, TerminiOperacional } from '@/lib/salloni/operacionet';
import { telefoniOk } from '@/lib/salloni/telefono';
import { supabase } from '@/lib/supabase';

jest.mock('expo-router', () => ({ useFocusEffect: () => {} }));
jest.mock('@/lib/njoftimet', () => ({ useSinjaliITermineve: () => 0 }));
jest.mock('@/lib/salloni/QasjaESallonit', () => ({ useQasjaESallonit: () => ({}) }));
jest.mock('@/lib/supabase', () => ({ supabase: { from: jest.fn(), rpc: jest.fn() } }));

// Janar: salloni është UTC+1.
const koha = (ora: string) => new Date(`2027-01-11T${ora}:00+01:00`).toISOString();
const perioda = (open: [string, string][], available = open): Perioda => ({
  day: '2027-01-11', category_id: 1, category_name: 'Flokë', blocked: [],
  open: open.map(([a, b]) => [koha(a), koha(b)]), available: available.map(([a, b]) => [koha(a), koha(b)]),
});

beforeEach(() => { jest.clearAllMocks(); });

test('orët kthehen në minuta dhe mbrapsht, edhe në fund të ditës', () => {
  expect(siMinuta('10:30:00')).toBe(630);
  expect(siMinuta('24:00')).toBe(1440);
  expect(siOre(545)).toBe('09:05');
  expect(brendaDites(koha('22:00'), '2027-01-11T23:00:00Z')).toEqual({ nga: 1320, deri: 1440 });
});

test('boshti mbulon orarin dhe një termin jashtë tij', () => {
  const t = { starts_at: koha('07:45'), ends_at: koha('08:30') } as TerminiOperacional;
  expect(kufijteEBoshtit([perioda([['09:30', '18:15']])], [t])).toEqual({ nga: 420, deri: 1140 });
  expect(kufijteEBoshtit([perioda([])], [])).toBeNull();
});

test('vendet e lira nuk ofrojnë orë që kanë kaluar', () => {
  const p = perioda([['09:00', '18:00']], [['09:00', '10:00'], ['11:00', '18:00']]);
  expect(teLirat(p, Date.parse(koha('12:10')))).toEqual([{ nga: 750, deri: 1080 }]);
  expect(teLirat(p, Date.parse('2027-01-10T12:00:00Z'))).toHaveLength(2);
  expect(teLirat(p, Date.parse('2027-01-12T12:00:00Z'))).toEqual([]);
});

test('prekja rrumbullakohet në gjysmë ore dhe nuk del nga intervali', () => {
  expect(oraEPrekur({ nga: 540, deri: 720 }, 44)).toBe(570);
  expect(oraEPrekur({ nga: 540, deri: 720 }, -5)).toBe(540);
  expect(oraEPrekur({ nga: 540, deri: 560 }, 90)).toBeLessThan(560);
});

test('krahasimi tregon ndryshimin në numër', () => {
  expect(krahasimi(12, 9)).toBe('+3 nga 9');
  expect(krahasimi(1, 3)).toBe('−2 nga 3');
  expect(krahasimi(4, 4)).toBe('njësoj si më parë (4)');
});

test('telefoni pranon të njëjtin format si databaza', () => {
  expect(telefoniOk('+383 44 123 456')).toBe(true);
  expect(telefoniOk('12345')).toBe(false);
  expect(telefoniOk('044-123-456')).toBe(false);
});

test('klientja dhe pronarja e lexojnë hollësinë e njoftimit', async () => {
  const kolonat: string[] = [];
  const q: Record<string, unknown> = {};
  for (const m of ['eq', 'order', 'limit', 'is', 'lt']) q[m] = () => q;
  q.abortSignal = async () => ({ data: [], count: 0, error: null });
  q.select = (k: string) => { kolonat.push(k); return q; };
  jest.mocked(supabase.from).mockReturnValue(q as never);
  const signal = new AbortController().signal;
  await merrNjoftimet({ id: 'k', audience: 'customer' }, null, signal);
  await merrNjoftimet({ id: 'p', audience: 'owner' }, null, signal);
  expect(kolonat[0]).toContain('note');
  expect(kolonat[2]).toContain('note');
});
