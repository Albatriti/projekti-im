// Hyrja me Google (src/lib/hyrjaGoogle.ts) dhe kthimi në aplikacion (app/+native-intent.ts).
import { beforeEach, expect, jest, test } from '@jest/globals';
import { isRunningInExpoGo } from 'expo';
import Constants from 'expo-constants';
import * as WebBrowser from 'expo-web-browser';

import { redirectSystemPath } from '@/app/+native-intent';
import { hyrMeGoogle } from '@/lib/hyrjaGoogle';
import { krijoKlientTePerkohshem, supabase } from '@/lib/supabase';

jest.mock('expo', () => ({ isRunningInExpoGo: jest.fn(), getExpoGoProjectConfig: () => null }));
jest.mock('expo-constants', () => ({ __esModule: true, default: { expoConfig: {} } }));
jest.mock('expo-web-browser', () => ({ openAuthSessionAsync: jest.fn() }));
jest.mock('expo-linking', () => ({ createURL: (p: string) => `projektiim://${p}`, addEventListener: () => ({ remove: () => {} }) }));
jest.mock('@/lib/supabase', () => ({ supabase: { auth: { setSession: jest.fn() } }, krijoKlientTePerkohshem: jest.fn() }));

const mock = () => jest.fn<(...a: unknown[]) => Promise<unknown>>();
const setSession = supabase.auth.setSession as unknown as ReturnType<typeof mock>;
const hap = WebBrowser.openAuthSessionAsync as unknown as ReturnType<typeof mock>;
const upsert = mock();
const nga = jest.fn(() => ({ upsert }));
const auth = { signInWithOAuth: mock(), exchangeCodeForSession: mock() };

function perdoruesi(emri?: string) {
  return {
    data: { user: { id: 'u1', user_metadata: { full_name: emri } }, session: { access_token: 'a', refresh_token: 'r' } },
    error: null,
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(isRunningInExpoGo).mockReturnValue(false);
  jest.mocked(krijoKlientTePerkohshem).mockReturnValue({ auth, from: nga } as never);
  auth.signInWithOAuth.mockResolvedValue({ data: { url: 'https://google' }, error: null });
  auth.exchangeCodeForSession.mockResolvedValue(perdoruesi('Arta Krasniqi'));
  setSession.mockResolvedValue({ error: null });
  upsert.mockResolvedValue({ error: null });
  hap.mockResolvedValue({ type: 'success', url: 'projektiim://hyrja-google?code=k%2B1' });
});

test('shkëmben kodin dhe hap sesionin', async () => {
  await expect(hyrMeGoogle()).resolves.toBe(true);
  expect(hap).toHaveBeenCalledWith('https://google', 'projektiim://hyrja-google');
  expect(auth.exchangeCodeForSession).toHaveBeenCalledWith('k+1');
  expect(setSession).toHaveBeenCalledWith({ access_token: 'a', refresh_token: 'r' });
});

test('emri nga Google nuk e zëvendëson emrin ekzistues', async () => {
  await hyrMeGoogle();
  expect(upsert).toHaveBeenCalledWith({ id: 'u1', emri: 'Arta Krasniqi' }, { onConflict: 'id', ignoreDuplicates: true });
});

test('pa emër, ose kur emri nuk ruhet, hyrja vazhdon', async () => {
  auth.exchangeCodeForSession.mockResolvedValueOnce(perdoruesi());
  await expect(hyrMeGoogle()).resolves.toBe(true);
  expect(upsert).not.toHaveBeenCalled();
  upsert.mockRejectedValueOnce(new Error('rrjeti'));
  await expect(hyrMeGoogle()).resolves.toBe(true);
});

test.each([
  { type: 'cancel' },
  { type: 'dismiss' },
  { type: 'success', url: 'projektiim://hyrja-google?error=access_denied&error_description=x' },
])('kur klientja heq dorë nuk ka gabim dhe nuk hyhet: %j', async (rezultati) => {
  hap.mockResolvedValue(rezultati);
  await expect(hyrMeGoogle()).resolves.toBe(false);
  expect(setSession).not.toHaveBeenCalled();
});

test('gabim nga serveri, edhe pas "#": mesazh në shqip', async () => {
  hap.mockResolvedValue({ type: 'success', url: 'projektiim://hyrja-google#error=server_error' });
  await expect(hyrMeGoogle()).rejects.toThrow('Hyrja me Google nuk u krye');
});

test('Expo Go me tunel: kthimi është te Expo Go, jo te APK-ja', async () => {
  jest.mocked(isRunningInExpoGo).mockReturnValue(true);
  Constants.expoConfig!.hostUri = 'c-abc.on.expo.app';
  await hyrMeGoogle();
  expect(hap).toHaveBeenCalledWith('https://google', 'exps://c-abc.on.expo.app/--/hyrja-google');
});

test.each(['192.168.0.38:8081', 'localhost:8081', undefined])('Expo Go me %s: mesazh, pa hapur Google', async (serveri) => {
  jest.mocked(isRunningInExpoGo).mockReturnValue(true);
  Constants.expoConfig!.hostUri = serveri;
  await expect(hyrMeGoogle()).rejects.toThrow('Hyr me email');
  expect(hap).not.toHaveBeenCalled();
});

test('kthimi nga Google nuk e ndërron ekranin; lidhjet e tjera po', () => {
  expect(redirectSystemPath({ path: 'projektiim://hyrja-google?code=1', initial: false })).toBeNull();
  expect(redirectSystemPath({ path: '/hyrja-google?code=1', initial: true })).toBe('/hyrja');
  expect(redirectSystemPath({ path: '/terminet', initial: false })).toBe('/terminet');
});
