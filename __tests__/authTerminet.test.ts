import { afterEach, expect, jest, test } from '@jest/globals';
import { merrTerminetEMia } from '@/data/api';
import { dergoKodinEKonfirmimit, hyr, konfirmoEmailin, krijoLlogari } from '@/lib/hyrja';
import { supabase } from '@/lib/supabase';

jest.mock('@react-native-async-storage/async-storage', () => ({ __esModule: true, default: { getItem: jest.fn() } }));
jest.mock('@/lib/supabase', () => ({
  supabase: {
    auth: { signInWithPassword: jest.fn(), signUp: jest.fn(), verifyOtp: jest.fn(), resend: jest.fn(), getSession: jest.fn() },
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

test('email-i që ka llogari: mesazh, jo pritje për një kod që nuk vjen', async () => {
  auth.signUp.mockResolvedValue({ data: { session: null, user: { id: 'x', identities: [] } }, error: null } as never);
  await expect(krijoLlogari(hyrja.email, hyrja.password)).rejects.toThrow('User already registered');
});

test('konfirmimi: kodi verifikohet, mund të dërgohet përsëri dhe gabimet arrijnë te ekrani', async () => {
  auth.verifyOtp.mockResolvedValueOnce({ error: null } as never).mockResolvedValueOnce({ error: { message: 'Token has expired or is invalid' } } as never);
  auth.resend.mockResolvedValue({ error: null } as never);
  await konfirmoEmailin(hyrja.email, '123456');
  expect(auth.verifyOtp).toHaveBeenCalledWith({ email: hyrja.email, token: '123456', type: 'email' });
  await expect(konfirmoEmailin(hyrja.email, '000000')).rejects.toThrow('Token has expired');
  await dergoKodinEKonfirmimit(hyrja.email);
  expect(auth.resend).toHaveBeenCalledWith({ type: 'signup', email: hyrja.email });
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


test('legacy schemas retry the customer projection and continue to include current service price', async () => {
  const session = { user: { id: 'customer-a' } };
  auth.getSession.mockResolvedValue({
    data: { session: session as NonNullable<Awaited<ReturnType<typeof supabase.auth.getSession>>['data']['session']> },
    error: null,
  });
  const row = { id: 4, services: { name: 'Test', price: 0, categories: null } };
  const order = jest.fn()
    .mockReturnValueOnce(Promise.resolve({ data: null, error: { code: '42703' } }))
    .mockReturnValueOnce(Promise.resolve({ data: null, error: { code: '42703' } }))
    .mockReturnValueOnce(Promise.resolve({ data: [row], error: null }));
  const select = jest.fn().mockReturnValue({ eq: () => ({ order }) });
  nga.mockReturnValue({ select } as unknown as ReturnType<typeof supabase.from>);
  await expect(merrTerminetEMia()).resolves.toEqual([row]);
  expect(select).toHaveBeenNthCalledWith(1, expect.stringContaining('booked_price, visit_id'));
  expect(select).toHaveBeenNthCalledWith(2, expect.not.stringContaining('visit_id'));
  expect(select).toHaveBeenNthCalledWith(2, expect.stringContaining('booked_price'));
  expect(select).toHaveBeenNthCalledWith(3, expect.stringContaining('services(name, price, categories(name))'));
  expect(select.mock.calls[2][0]).not.toContain('booked_price');
});
