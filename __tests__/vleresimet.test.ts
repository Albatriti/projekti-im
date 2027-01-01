import { afterEach, expect, jest, test } from '@jest/globals';

import { merrVleresimet, merrVleresimetEMia, vleresoTerminin } from '@/data/vleresimet';
import { supabase } from '@/lib/supabase';

jest.mock('@/lib/supabase', () => ({ supabase: { rpc: jest.fn() } }));
const rpc = jest.mocked(supabase.rpc);
const kthe = (data: unknown, error: unknown = null) => rpc.mockReturnValue(Promise.resolve({ data, error }) as never);
afterEach(() => { jest.resetAllMocks(); });

test('pa migrimin, vlerësimet fshihen pa gabim', async () => {
  kthe(null, { code: 'PGRST202' });
  await expect(merrVleresimet()).resolves.toBeNull();
  await expect(merrVleresimetEMia()).resolves.toBeNull();
});

test('gabimet e tjera arrijnë te ekrani; filtri dhe faqja dërgohen', async () => {
  kthe(null, { code: '500', message: 'x' });
  await expect(merrVleresimet()).rejects.toMatchObject({ code: '500' });
  await expect(vleresoTerminin(1, 5, '')).rejects.toMatchObject({ code: '500' });
  kthe({ count: 0, average: null, list: [] });
  await merrVleresimet({ sherbimi: 3, para: 9, sa: 2 });
  expect(rpc).toHaveBeenLastCalledWith('vleresimet_publike', { sherbimi: 3, para: 9, sa: 2 });
});
