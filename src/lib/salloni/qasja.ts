import { supabase } from '@/lib/supabase';

export type GjendjaEQasjes = 'dukeKontrolluar' | 'pronari' | 'paLeje' | 'paSesion' | 'gabim';

export async function verifikoQasjenEPronarit(
  perdoruesiId: string,
  sinjali: AbortSignal,
): Promise<GjendjaEQasjes> {
  if (process.env.EXPO_PUBLIC_OFFLINE === '1') return 'paLeje';

  const { data, error, status } = await supabase.rpc('identiteti_i_pronarit').abortSignal(sinjali);
  if (status === 401 || status === 403 || error?.code === '42501' ||
      error?.code === 'PGRST301' || error?.code === 'PGRST303') return 'paLeje';
  if (error) return 'gabim';
  return data === perdoruesiId ? 'pronari' : 'paLeje';
}
