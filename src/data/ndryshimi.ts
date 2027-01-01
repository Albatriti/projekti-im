// Ndryshimi i orës nga klientja dhe shënimi i saj (supabase/migrations/20270101001600_shenimi_dhe_ndryshimi.sql).
import { supabase } from '@/lib/supabase';

export const SHENIMI_MAX = 300;
export type ShenimiIm = { appointment_id: number; note: string };

/** null kur migrimi nuk është ekzekutuar ose nuk dihet: atëherë as ndryshimi i orës nuk ofrohet. */
export async function merrShenimetEMia(signal?: AbortSignal): Promise<ShenimiIm[] | null> {
  const query = supabase.rpc('shenimet_e_mia');
  const { data, error } = await (signal ? query.abortSignal(signal) : query);
  return error ? null : data as ShenimiIm[];
}

export async function merrOraretPerNdryshim(termini: number, nga: string, dite: number) {
  const { data, error } = await supabase.rpc('oraret_per_ndryshim', { termini, nga, dite });
  if (error) throw error;
  return data as { day: string; starts_at: string }[];
}

export async function ndryshoTerminin(termini: number, fillimi_i_pare: string, fillimi_i_ri: string): Promise<void> {
  const { error } = await supabase.rpc('ndrysho_terminin_tim', { termini, fillimi_i_pare, fillimi_i_ri });
  if (error?.code === '23P01' || error?.code === 'PT422') throw new Error('Kjo orë sapo u zu. Zgjidh një orë tjetër.');
  if (error) throw error;
}
