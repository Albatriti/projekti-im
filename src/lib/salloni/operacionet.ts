import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { useSinjaliITermineve } from '@/lib/njoftimet';
import { supabase } from '@/lib/supabase';
import { useQasjaESallonit } from './QasjaESallonit';
import { llojiIGabimit, type TerminiISallonit } from './terminet';

export { ditaESallonit, oraESallonit, shtoDite } from '@/lib/oraSallonit';

export type TerminiOperacional = TerminiISallonit & { completed_at: string | null };
export type Permbledhja = {
  day: string; pending: number; free_hours: number;
  counts: { total: number; confirmed: number; completed: number; cancelled: number; rejected: number };
  next: TerminiOperacional | null; timeline: TerminiOperacional[]; recent: TerminiOperacional[];
};
export type Perioda = {
  day: string; category_id: number; category_name: string;
  open: [string, string][]; available: [string, string][];
  blocked: { kind: string; opens: string; closes: string }[];
};
export type Kalendari = { appointments: TerminiOperacional[]; periods: Perioda[] };
export type Rregulli = {
  id: number; kind: string; category_id: number | null; day: string | null;
  weekday: number | null; opens: string; closes: string;
};
export type OraELire = { day: string; starts_at: string };

export async function rpcSalloni<T>(name: string, args: Record<string, unknown> = {}, signal?: AbortSignal): Promise<T> {
  const query = supabase.rpc(name, args);
  const { data, error } = await (signal ? query.abortSignal(signal) : query);
  if (error) throw error;
  return data as T;
}

export function gabimiISallonit(e: unknown) {
  if (e instanceof Error && e.message === 'invalid_image') return 'Zgjidh një foto JPG, PNG ose WebP deri në 5 MB.';
  const code = e && typeof e === 'object' && 'code' in e ? e.code : null;
  if (code === 'PT422' || code === '23P01') return 'Ora nuk është më e lirë ose është jashtë orarit.';
  if (code === 'PT409') return 'Veprimi bie ndesh me gjendjen aktuale ose me një termin aktiv.';
  if (code === '23505') return 'Ky rregull ekziston. Hape nga lista për ta ndryshuar.';
  if (['22023', '22007', '23514', '23502'].includes(String(code))) return 'Kontrollo datën, orën dhe të dhënat e kërkuara.';
  return 'Kërkesa nuk u krye. Kontrollo lidhjen dhe provo përsëri.';
}

export function useLeximSalloni<T>(lexo: (signal: AbortSignal) => Promise<T>, live = false) {
  const version = useSinjaliITermineve();
  const ndryshimi = live ? version : 0;
  const [data, setData] = useState<T>();
  const [duke, setDuke] = useState(true);
  const [gabim, setGabim] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const kerkesaEFundit = useRef(lexo);
  const { provoPerseri } = useQasjaESallonit();
  const rifresko = useCallback(async () => {
    controller.current?.abort();
    const kerkesa = new AbortController();
    controller.current = kerkesa;
    setDuke(true);
    setGabim(false);
    try {
      const rezultati = await lexo(kerkesa.signal);
      if (!kerkesa.signal.aborted) setData(rezultati);
    } catch (e) {
      if (kerkesa.signal.aborted) return;
      if (llojiIGabimit(e) === 'qasja') { setData(undefined); provoPerseri(); }
      else setGabim(true);
    } finally {
      if (!kerkesa.signal.aborted) setDuke(false);
    }
  }, [lexo, provoPerseri]);
  useFocusEffect(useCallback(() => {
    // Each notification revision invalidates the focused query.
    void ndryshimi;
    if (kerkesaEFundit.current !== lexo) setData(undefined);
    kerkesaEFundit.current = lexo;
    void rifresko();
    return () => controller.current?.abort();
  }, [lexo, rifresko, ndryshimi]));
  return { data, duke, gabim, rifresko };
}
