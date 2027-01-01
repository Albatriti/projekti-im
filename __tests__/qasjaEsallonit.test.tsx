import { afterEach, expect, jest, test } from '@jest/globals';
import { Stack } from 'expo-router';
import type { ReactElement } from 'react';

import NavigimiISallonit from '@/components/salloni/NavigimiISallonit';
import { verifikoQasjenEPronarit, type GjendjaEQasjes } from '@/lib/salloni/qasja';
import { supabase } from '@/lib/supabase';

jest.mock('@/lib/supabase', () => ({ supabase: { rpc: jest.fn() } }));
jest.mock('expo-router', () => ({
  Stack: Object.assign(() => null, { Screen: () => null, Protected: () => null }),
}));

const rpc = jest.mocked(supabase.rpc);
const sinjali = new AbortController().signal;
const variabliOrigjinal = process.env.EXPO_PUBLIC_OFFLINE;

afterEach(() => {
  jest.clearAllMocks();
  if (variabliOrigjinal === undefined) delete process.env.EXPO_PUBLIC_OFFLINE;
  else process.env.EXPO_PUBLIC_OFFLINE = variabliOrigjinal;
});

function pergjigjja(data: unknown, error: unknown = null) {
  const abortSignal = jest.fn(async (_signal: AbortSignal) => ({ data, error }));
  rpc.mockReturnValue({ abortSignal } as unknown as ReturnType<typeof supabase.rpc>);
  return abortSignal;
}

test('role verification requires a successful, UID-matched response', async () => {
  const abortSignal = pergjigjja('owner-id');

  await expect(verifikoQasjenEPronarit('owner-id', sinjali)).resolves.toBe('pronari');
  expect(rpc).toHaveBeenCalledWith('identiteti_i_pronarit');
  expect(abortSignal).toHaveBeenCalledWith(sinjali);
});

test.each([null, 'another-user', true, undefined])('missing or invalid owner response %p is denied', async (data) => {
  pergjigjja(data);

  await expect(verifikoQasjenEPronarit('owner-id', sinjali)).resolves.toBe('paLeje');
});

test('an expired or rejected session cannot verify owner status', async () => {
  pergjigjja('owner-id', { code: 'PGRST301', message: 'JWT expired' });

  await expect(verifikoQasjenEPronarit('owner-id', sinjali)).resolves.toBe('paLeje');
});

test('the offline demo session cannot enter the owner area', async () => {
  process.env.EXPO_PUBLIC_OFFLINE = '1';

  await expect(verifikoQasjenEPronarit('owner-id', sinjali)).resolves.toBe('paLeje');
  expect(rpc).not.toHaveBeenCalled();
});

// This verifies route registration with a mocked Stack. Deep-link dispatch needs a device smoke test.
test.each<GjendjaEQasjes>(['paSesion', 'paLeje', 'gabim', 'dukeKontrolluar', 'pronari'])(
  'the protected deep-link destination is available only for a verified owner (%s)',
  (qasja) => {
    const stack = NavigimiISallonit({ qasja }) as ReactElement<{
      children: [ReactElement<{ name: string }>, ReactElement<{
        guard: boolean;
        children: ReactElement<{ name: string }>[];
      }>];
    }>;
    const [hyrja, mbrojtja] = stack.props.children;

    expect(hyrja.props.name).toBe('index');
    expect(mbrojtja.type).toBe(Stack.Protected);
    expect(mbrojtja.props.children.map((ekrani) => ekrani.props.name)).toEqual(['(pronari)', 'menaxhimi', 'sherbimet', 'orari', 'rregullat', 'manual', 'galeria', 'informacioni', 'klientet', 'statistikat', 'njoftimet', 'pritja', 'vleresimet', 'termini/[id]']);
    expect(mbrojtja.props.guard).toBe(qasja === 'pronari');
  },
);
