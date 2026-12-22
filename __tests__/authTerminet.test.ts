import { afterEach, expect, jest, test } from '@jest/globals';
import { merrTerminetEMia } from '@/data/api';
import { krijoLlogari, hyr } from '@/lib/hyrja';
import { supabase } from '@/lib/supabase';

jest.mock('@/lib/supabase', () => ({
  supabase: {
    auth: { signInWithPassword: jest.fn(), signUp: jest.fn(), getSession: jest.fn() },
    from: jest.fn(),
  },
}));

const auth = jest.mocked(supabase.auth);
const nga = jest.mocked(supabase.from);
const hyrja = { email: 'test@example.com', password: 'synthetic-password' };

afterEach(() => { jest.resetAllMocks(); });

test('existing sign-in reuses Supabase password authentication for both roles', async () => {
  const rezultat = { data: { user: null, session: null }, error: null };
  auth.signInWithPassword.mockResolvedValue(rezultat as unknown as Awaited<ReturnType<typeof supabase.auth.signInWithPassword>>);

  await expect(hyr(hyrja.email, hyrja.password)).resolves.toBeUndefined();
  expect(auth.signInWithPassword).toHaveBeenCalledWith(hyrja);
});

test('ordinary signup still requests email confirmation without assigning privileges', async () => {
  auth.signUp.mockResolvedValue({ data: { session: null, user: null }, error: null });

  await expect(krijoLlogari(hyrja.email, hyrja.password)).resolves.toBe('konfirmo');
  expect(auth.signUp).toHaveBeenCalledWith(hyrja);
});

test('appointment reads select only the current customer UID explicitly', async () => {
  const sesioni = { user: { id: 'customer-a' } };
  auth.getSession.mockResolvedValue({
    data: { session: sesioni as NonNullable<Awaited<ReturnType<typeof supabase.auth.getSession>>['data']['session']> },
    error: null,
  });
  const order = jest.fn(async (_field: string, _options: { ascending: boolean }) => ({ data: [], error: null }));
  const eq = jest.fn().mockReturnValue({ order });
  const select = jest.fn().mockReturnValue({ eq });
  nga.mockReturnValue({ select } as unknown as ReturnType<typeof supabase.from>);

  await expect(merrTerminetEMia()).resolves.toEqual([]);
  expect(nga).toHaveBeenCalledWith('appointments');
  expect(eq).toHaveBeenCalledWith('klienti_id', 'customer-a');
  expect(order).toHaveBeenCalledWith('starts_at', { ascending: false });
});

test('signed-out appointment reads do not query the table', async () => {
  auth.getSession.mockResolvedValue({ data: { session: null }, error: null });

  await expect(merrTerminetEMia()).rejects.toThrow('Hyr përsëri');
  expect(nga).not.toHaveBeenCalled();
});
