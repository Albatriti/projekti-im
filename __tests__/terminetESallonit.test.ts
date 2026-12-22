import { ditaESallonit } from '@/lib/oraSallonit';
import { afterEach, expect, jest, test } from '@jest/globals';

import {
  arsyejaERefuzimit, bashkoFaqen, dergoVendimin, kufijteEDites,
  llojiIGabimit, merrTerminetESallonit, merrNumrinNePritje, type TerminiISallonit,
} from '@/lib/salloni/terminet';
import { supabase } from '@/lib/supabase';

jest.mock('@/lib/supabase', () => ({ supabase: { rpc: jest.fn() } }));
const rpc = jest.mocked(supabase.rpc);
const terminin: TerminiISallonit = {
  id: 72, service_id: 4, service_name: 'Prerje flokësh', category_id: 2,
  starts_at: '2030-06-02T10:00:00Z', ends_at: '2030-06-02T10:30:00Z', status: 'ne_pritje',
  customer_name: 'Ëra Çela', created_at: '2029-06-01T08:00:00Z', sort_at: '2029-06-01T08:00:00.123456Z',
};
afterEach(() => { jest.resetAllMocks(); });

test('name or service search sends date bounds, status, category and creation sorting to the server', async () => {
  const abortSignal = jest.fn(async () => ({ data: [terminin], error: null }));
  rpc.mockReturnValue({ abortSignal } as unknown as ReturnType<typeof supabase.rpc>);
  const filtrat = {
    kerkimi: ' Ëra Çela ', data: '2030-06-02', kategoria: 2,
    statusi: 'ne_pritje' as const, renditja: 'krijimi_desc' as const,
  };
  const kufijte = kufijteEDites(filtrat.data);
  expect(ditaESallonit(new Date(kufijte.nga!))).toBe('2030-06-02');
  expect(ditaESallonit(new Date(kufijte.deri!))).toBe('2030-06-03');
  await expect(merrTerminetESallonit(new AbortController().signal, undefined, undefined, filtrat))
    .resolves.toEqual([terminin]);
  expect(rpc).toHaveBeenCalledWith('kerko_terminet_e_sallonit', {
    kerkimi: 'Ëra Çela', gjendja: 'ne_pritje', kategoria: 2, renditja: 'krijimi_desc', ...kufijte,
  });
});

test('pagination preserves the exact timestamp and ID from the last server row', () => {
  const faqja = Array.from({ length: 50 }, (_, i) => ({ ...terminin, id: 100 - i }));
  expect(bashkoFaqen([], faqja, false).para).toEqual({ koha: terminin.sort_at, id: 51 });
  expect(bashkoFaqen(faqja, [{ ...terminin, id: 50 }], true)).toMatchObject({
    terminet: [...faqja, { ...terminin, id: 50 }], para: undefined,
  });
});

test('pending count is read independently of pagination and reflects a later server refresh', async () => {
  const abortSignal = jest.fn<(_signal: AbortSignal) => Promise<{ data: number; error: null }>>()
    .mockResolvedValueOnce({ data: 105, error: null }).mockResolvedValueOnce({ data: 103, error: null });
  rpc.mockReturnValue({ abortSignal } as unknown as ReturnType<typeof supabase.rpc>);
  const sinjali = new AbortController().signal;
  await expect(merrNumrinNePritje(sinjali)).resolves.toBe(105);
  await expect(merrNumrinNePritje(sinjali)).resolves.toBe(103);
  expect(rpc).toHaveBeenCalledWith('numri_i_termineve_ne_pritje');
});

test('list and detail send the server cursor or the appointment ID and propagate cancellation', async () => {
  const abortSignal = jest.fn(async (_signal: AbortSignal) => ({ data: [terminin], error: null }));
  rpc.mockReturnValue({ abortSignal } as unknown as ReturnType<typeof supabase.rpc>);
  const sinjali = new AbortController().signal;
  await expect(merrTerminetESallonit(sinjali, undefined, { koha: terminin.sort_at, id: 83 })).resolves.toEqual([terminin]);
  await expect(merrTerminetESallonit(sinjali, 72)).resolves.toEqual([terminin]);
  expect(rpc).toHaveBeenNthCalledWith(1, 'kerko_terminet_e_sallonit', { pas_koha: terminin.sort_at, pas_id: 83 });
  expect(rpc).toHaveBeenNthCalledWith(2, 'kerko_terminet_e_sallonit', { termini_id: 72 });
  expect(abortSignal).toHaveBeenCalledWith(sinjali);
});

test('an unauthorized read or count cannot expose customer details or a number', async () => {
  const error = { code: '42501' };
  const abortSignal = jest.fn(async () => ({ data: null, error }));
  rpc.mockReturnValue({ abortSignal } as unknown as ReturnType<typeof supabase.rpc>);
  const sinjali = new AbortController().signal;
  await expect(merrTerminetESallonit(sinjali, 72)).rejects.toBe(error);
  await expect(merrNumrinNePritje(sinjali)).rejects.toBe(error);
  expect(llojiIGabimit(error)).toBe('qasja');
});

test.each(['konfirmuar', 'refuzuar'] as const)('decision %s waits for backend success and blocks duplicate submission', async (vendimi) => {
  const bllokimi = { current: false };
  let pergjigju!: (value: unknown) => void;
  rpc.mockReturnValue(new Promise((resolve) => { pergjigju = resolve; }) as unknown as ReturnType<typeof supabase.rpc>);
  const arsyeja = vendimi === 'refuzuar' ? arsyejaERefuzimit('Arsye tjetër.', '  Ndryshim orari.  ') : undefined;
  const ePara = dergoVendimin(bllokimi, 72, vendimi, arsyeja);
  expect(bllokimi.current).toBe(true);
  await expect(dergoVendimin(bllokimi, 72, vendimi, arsyeja)).resolves.toBe(false);
  expect(rpc).toHaveBeenCalledTimes(1);
  expect(rpc).toHaveBeenCalledWith('vendos_per_terminin', {
    termini_id: 72, vendimi, ...(arsyeja ? { arsyeja: 'Arsye tjetër. — Ndryshim orari.' } : {}),
  });
  pergjigju({ data: vendimi, error: null });
  await expect(ePara).resolves.toBe(true);
  expect(bllokimi.current).toBe(false);
});

test.each([
  ['konfirmuar', 'PT409', 'konflikt'],
  ['refuzuar', '42501', 'qasja'],
  ['konfirmuar', 'PGRST301', 'qasja'],
  ['refuzuar', 'PGRST202', 'gabim'],
] as const)('decision %s fails closed for %s and releases the submission lock', async (vendimi, code, lloji) => {
  const bllokimi = { current: false };
  const error = { code };
  rpc.mockReturnValue(Promise.resolve({ data: null, error }) as unknown as ReturnType<typeof supabase.rpc>);
  await expect(dergoVendimin(bllokimi, 72, vendimi)).rejects.toBe(error);
  expect(llojiIGabimit(error)).toBe(lloji);
  expect(bllokimi.current).toBe(false);
});
