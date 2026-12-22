import { supabase } from '@/lib/supabase';

export async function oraretNgaServeri(sherbimi: number, nga: string, dite: number) {
  const { data, error } = await supabase.rpc('oraret_e_rezervimit', { sherbimi, nga, dite });
  // A pre-scheduling deployment can still use its established booking flow.
  if (error?.code === 'PGRST202') return null;
  if (error) throw error;
  return data as { day: string; starts_at: string }[];
}
