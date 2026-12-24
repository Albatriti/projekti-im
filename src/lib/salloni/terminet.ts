import type { Statusi } from '@/data/api';
import { mesnataESallonit, shtoDite } from '@/lib/oraSallonit';
import { supabase } from '@/lib/supabase';

export type TerminiISallonit = {
  id: number;
  service_id: number;
  service_name: string;
  category_id: number;
  starts_at: string;
  ends_at: string;
  status: Statusi;
  customer_name: string | null;
  created_at: string;
  sort_at: string;
  completed_at?: string | null;
  booked_price?: number | null;
};

export type Vendimi = 'konfirmuar' | 'refuzuar';
export type Filtrat = {
  kerkimi: string;
  data: string;
  kategoria: number | null;
  /** 'kryer' nuk është status në databazë: është termin i konfirmuar me completed_at. */
  statusi: Statusi | 'kryer' | null;
  renditja: Renditja;
};

export type Renditja = 'fillimi_asc' | 'fillimi_desc' | 'krijimi_asc' | 'krijimi_desc';
export type Kursori = { koha: string; id: number };

export const MADHESIA_E_FAQES = 50;

export function dataLokale(koha: string) {
  const d = new Date(koha);
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()]
    .map((pjese) => String(pjese).padStart(2, '0')).join('-');
}

export function kufijteEDites(data: string) {
  if (!data) return {};
  return { nga: mesnataESallonit(data), deri: mesnataESallonit(shtoDite(data, 1)) };
}

export function bashkoFaqen(terminet: TerminiISallonit[], faqja: TerminiISallonit[], shto: boolean, id?: number) {
  const iFundit = faqja.at(-1);
  return {
    terminet: shto ? [...terminet, ...faqja] : faqja,
    para: id === undefined && faqja.length === MADHESIA_E_FAQES && iFundit
      ? { koha: iFundit.sort_at, id: iFundit.id }
      : undefined,
  };
}

export async function merrTerminetESallonit(
  sinjali: AbortSignal, id?: number, para?: Kursori, filtrat?: Filtrat,
) {
  const { data, error } = await supabase.rpc('kerko_terminet_e_sallonit', {
    ...(id === undefined ? {} : { termini_id: id }),
    ...(para === undefined ? {} : { pas_koha: para.koha, pas_id: para.id }),
    ...(filtrat ? {
      kerkimi: filtrat.kerkimi.trim() || null,
      gjendja: filtrat.statusi,
      kategoria: filtrat.kategoria,
      renditja: filtrat.renditja,
      ...kufijteEDites(filtrat.data),
    } : {}),
  }).abortSignal(sinjali);
  if (error) throw error;
  if (!Array.isArray(data)) throw new Error('Unexpected appointment response');
  return data as TerminiISallonit[];
}

export async function merrNumrinNePritje(sinjali: AbortSignal) {
  const { data, error } = await supabase.rpc('numri_i_termineve_ne_pritje').abortSignal(sinjali);
  if (error) throw error;
  if (typeof data !== 'number' || !Number.isSafeInteger(data) || data < 0) {
    throw new Error('Unexpected pending count');
  }
  return data;
}

export function llojiIGabimit(e: unknown) {
  const kodi = e && typeof e === 'object' && 'code' in e ? e.code : '';
  if (kodi === 'PT409') return 'konflikt';
  if (kodi === '42501' || kodi === 'PGRST301' || kodi === 'PGRST302' ||
      kodi === 'PGRST303' || kodi === 'bad_jwt' || kodi === 'session_not_found') return 'qasja';
  return 'gabim';
}

export function arsyejaERefuzimit(arsyeja: string, shpjegimi: string) {
  return [arsyeja, shpjegimi.trim()].filter(Boolean).join(' — ');
}

export async function dergoVendimin(
  bllokimi: { current: boolean },
  id: number,
  vendimi: Vendimi,
  arsyeja?: string,
) {
  if (bllokimi.current) return false;
  bllokimi.current = true;
  try {
    const { data, error } = await supabase.rpc('vendos_per_terminin', {
      termini_id: id,
      vendimi,
      ...(arsyeja ? { arsyeja } : {}),
    });
    if (error) throw error;
    if (data !== vendimi) throw new Error('Unexpected decision response');
    return true;
  } finally {
    bllokimi.current = false;
  }
}
