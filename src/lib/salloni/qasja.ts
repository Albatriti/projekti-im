import { supabase } from '@/lib/supabase';

export type GjendjaEQasjes = 'dukeKontrolluar' | 'pronari' | 'paLeje' | 'paSesion' | 'gabim';

export async function verifikoQasjenEPronarit(
  perdoruesiId: string,
  sinjali: AbortSignal,
): Promise<GjendjaEQasjes> {
  if (process.env.EXPO_PUBLIC_OFFLINE === '1') return 'paLeje';

  const { data, error } = await supabase.rpc('identiteti_i_pronarit').abortSignal(sinjali);
  if (error) return 'gabim';
  return data === perdoruesiId ? 'pronari' : 'paLeje';
}
