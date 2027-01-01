// Rikuperimi i fjalëkalimit (src/lib/rikuperimi.ts) dhe mesazhet e tij.
import { beforeEach, expect, jest, test } from '@jest/globals';

import { neShqip } from '@/lib/gabimet';
import { gabimIKodit } from '@/lib/kontrolli';
import { kerkoKodin, ndryshoFjalekalimin } from '@/lib/rikuperimi';
import { krijoKlientTePerkohshem, supabase } from '@/lib/supabase';

jest.mock('@/lib/supabase', () => ({
  supabase: { auth: { resetPasswordForEmail: jest.fn(), verifyOtp: jest.fn(), updateUser: jest.fn() } },
  krijoKlientTePerkohshem: jest.fn(),
}));

type Pergjigjja = { error: { message: string } | null };
const pergjigju = () => jest.fn<(...a: unknown[]) => Promise<Pergjigjja>>().mockResolvedValue({ error: null });
let auth = { verifyOtp: pergjigju(), updateUser: pergjigju(), signOut: pergjigju() };
const dergo = supabase.auth.resetPasswordForEmail as unknown as ReturnType<typeof pergjigju>;

beforeEach(async () => {
  auth = { verifyOtp: pergjigju(), updateUser: pergjigju(), signOut: pergjigju() };
  jest.mocked(krijoKlientTePerkohshem).mockReset().mockReturnValue({ auth } as never);
  dergo.mockReset().mockResolvedValue({ error: null });
  await kerkoKodin('a@b.com');
});

test('verifikon kodin, ruan fjalëkalimin dhe mbyll hyrjet e vjetra, pa prekur sesionin e aplikacionit', async () => {
  await ndryshoFjalekalimin('a@b.com', '123456', 'i-ri-123');
  expect(auth.verifyOtp).toHaveBeenCalledWith({ email: 'a@b.com', token: '123456', type: 'recovery' });
  expect(auth.updateUser).toHaveBeenCalledWith({ password: 'i-ri-123' });
  expect(auth.signOut).toHaveBeenCalledWith({ scope: 'global' });
  expect(supabase.auth.verifyOtp).not.toHaveBeenCalled();
});

test('kod i gabuar: fjalëkalimi nuk preket', async () => {
  auth.verifyOtp.mockResolvedValue({ error: { message: 'Token has expired or is invalid' } });
  await expect(ndryshoFjalekalimin('a@b.com', '000000', 'i-ri-123')).rejects.toThrow('Token has expired');
  expect(auth.updateUser).not.toHaveBeenCalled();
});

test('kur fjalëkalimi refuzohet, prova tjetër nuk e përdor kodin përsëri', async () => {
  auth.updateUser.mockResolvedValueOnce({ error: { message: 'New password should be different from the old password.' } });
  await expect(ndryshoFjalekalimin('a@b.com', '123456', 'i-vjeter')).rejects.toThrow();
  await ndryshoFjalekalimin('a@b.com', '123456', 'i-ri-123');
  expect(auth.verifyOtp).toHaveBeenCalledTimes(1);
  expect(auth.updateUser).toHaveBeenCalledTimes(2);
});

test('gabimi i dërgimit arrin te ekrani', async () => {
  dergo.mockResolvedValue({ error: { message: 'email rate limit exceeded' } });
  await expect(kerkoKodin('a@b.com')).rejects.toThrow('rate limit');
});

test('mesazhet janë për kodin, jo për email-in', () => {
  expect(neShqip(new Error('Token has expired or is invalid'))).toMatch(/^Kodi është i gabuar/);
  expect(neShqip(new Error('New password should be different from the old password.'))).toMatch(/fjalëkalimi i vjetër/);
  expect(neShqip(new Error('Email address "a@b.com" cannot be used as it is not authorized'))).toMatch(/nuk u dërgua dot/);
});

test('kodi: 6 deri 10 shifra', () => {
  expect(gabimIKodit('')).toMatch(/Shkruaj kodin/);
  expect(gabimIKodit('12345')).toMatch(/nuk është i plotë/);
  expect(gabimIKodit('123456')).toBeNull();
  expect(gabimIKodit('12345678')).toBeNull();
});
