import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { degjoSesionin } from '@/lib/hyrja';
import { supabase } from '@/lib/supabase';

jest.mock('@react-native-async-storage/async-storage', () => ({ __esModule: true, default: { getItem: jest.fn() } }));
jest.mock('@/lib/supabase', () => ({
  CELESI_I_SESIONIT: 'sb-prove-auth-token',
  supabase: { auth: { onAuthStateChange: jest.fn() } },
}));

const PRITJA_E_SESIONIT_MS = 2500; // si te hyrja.ts
const lexo = jest.mocked(AsyncStorage.getItem);
const ruajtur = JSON.stringify({ user: { id: 'a', email: 'a@example.test' } });
let ngjarja: (e: string, s: unknown) => void;
const ec = async (ms: number) => { await jest.advanceTimersByTimeAsync(ms); };

beforeEach(() => {
  jest.useFakeTimers();
  jest.mocked(supabase.auth.onAuthStateChange).mockImplementation(((f: typeof ngjarja) => {
    ngjarja = f;
    return { data: { subscription: { unsubscribe: jest.fn() } } };
  }) as never);
});
afterEach(() => { jest.useRealTimers(); jest.resetAllMocks(); });

test('pa internet nuk pret rinovimin: hapet me llogarinë e ruajtur në telefon', async () => {
  lexo.mockResolvedValue(ruajtur);
  const ndryshoi = jest.fn();
  degjoSesionin(ndryshoi);
  await ec(PRITJA_E_SESIONIT_MS - 1);
  expect(ndryshoi).not.toHaveBeenCalled();
  await ec(1);
  expect(ndryshoi).toHaveBeenLastCalledWith({ id: 'a', email: 'a@example.test' });
  // Rinovimi dështoi pas pak, por hyrja është ende në telefon.
  ngjarja('INITIAL_SESSION', null);
  await ec(0);
  expect(ndryshoi).toHaveBeenLastCalledWith({ id: 'a', email: 'a@example.test' });
});

test('dalja e vërtetë dhe vizitorja pa llogari mbeten pa përdorues', async () => {
  lexo.mockResolvedValue(null);
  const ndryshoi = jest.fn();
  degjoSesionin(ndryshoi);
  ngjarja('INITIAL_SESSION', null);
  await ec(0);
  expect(ndryshoi).toHaveBeenLastCalledWith(null);
  lexo.mockResolvedValue(ruajtur);
  ngjarja('SIGNED_OUT', null);
  await ec(PRITJA_E_SESIONIT_MS);
  expect(ndryshoi).toHaveBeenLastCalledWith(null);
});

test('leximi i ngadaltë nga telefoni nuk e mbishkruan një ngjarje më të re', async () => {
  let kthe!: (v: string) => void;
  lexo.mockReturnValue(new Promise((r) => { kthe = r; }));
  const ndryshoi = jest.fn();
  degjoSesionin(ndryshoi);
  ngjarja('INITIAL_SESSION', null);
  ngjarja('SIGNED_IN', { user: { id: 'b', email: 'b@example.test' } });
  kthe(ruajtur);
  await ec(0);
  expect(ndryshoi).toHaveBeenLastCalledWith({ id: 'b', email: 'b@example.test' });
  expect(ndryshoi).toHaveBeenCalledTimes(1);
});
