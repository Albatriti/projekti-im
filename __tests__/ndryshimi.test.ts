import { afterEach, expect, jest, test } from '@jest/globals';

import { rezervoViziten } from '@/data/api';
import { merrShenimetEMia, ndryshoTerminin } from '@/data/ndryshimi';
import { supabase } from '@/lib/supabase';

jest.mock('@/lib/supabase', () => ({ supabase: { rpc: jest.fn() } }));
const rpc = jest.mocked(supabase.rpc);
const kthe = (error: unknown) => rpc.mockReturnValue(Promise.resolve({ data: null, error }) as never);
afterEach(() => { jest.resetAllMocks(); });

test('pa migrimin, ndryshimi i orës nuk ofrohet', async () => {
  kthe({ code: 'PGRST202' });
  await expect(merrShenimetEMia()).resolves.toBeNull();
});

test('ora e zënë dhe kufijtë e sallonit dalin në shqip', async () => {
  kthe({ code: '23P01', message: 'conflict' });
  await expect(ndryshoTerminin(1, 'a', 'b')).rejects.toThrow('Kjo orë sapo u zu');
  kthe({ code: 'PT429', message: 'Termini i konfirmuar ndryshohet deri në 6 orë para.' });
  await expect(ndryshoTerminin(1, 'a', 'b')).rejects.toMatchObject({ code: 'PT429' });
});

test('shënimi dërgohet vetëm kur është shkruar', async () => {
  kthe(null);
  const fillimi = new Date('2027-01-05T09:00:00Z');
  await rezervoViziten([3, 7], fillimi);
  expect(rpc).toHaveBeenLastCalledWith('rezervo_viziten', { sherbimet: [3, 7], fillimi: fillimi.toISOString() });
  await rezervoViziten([3], fillimi, 'Alergji');
  expect(rpc).toHaveBeenLastCalledWith('rezervo_viziten', { sherbimet: [3], fillimi: fillimi.toISOString(), shenimi: 'Alergji' });
});
