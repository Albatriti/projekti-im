import { supabase } from '@/lib/supabase';

export async function oraretNgaServeri(sherbimet: number[], nga: string, dite: number) {
  if (sherbimet.length > 1) {
    // Vetëm orët kur të gjitha shërbimet kanë vend njëri pas tjetrit.
    const { data, error } = await supabase.rpc('oraret_e_vizites', { sherbimet, nga, dite });
    if (error?.code === 'PGRST202') throw new Error('Rezervimi i disa shërbimeve bashkë nuk është ende aktiv.');
    if (error) throw error;
    return data as { day: string; starts_at: string }[];
  }
  const sherbimi = sherbimet[0];
  const { data, error } = await supabase.rpc('oraret_e_rezervimit', { sherbimi, nga, dite });
  // A pre-scheduling deployment can still use its established booking flow.
  if (error?.code === 'PGRST202') return null;
  if (error) throw error;
  return data as { day: string; starts_at: string }[];
}
