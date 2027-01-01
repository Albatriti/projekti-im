// Vlerësimet: vetëm nga klientet që e kanë kryer terminin (supabase/migrations/20261231001500_vleresimet.sql).
import { supabase } from '@/lib/supabase';

export const KOMENTI_MAX = 500;

export type VleresimiPublik = {
  id: number; stars: number; comment: string | null; service_name: string; day: string; customer_name: string | null;
};
export type Vleresimet = { count: number; average: number | null; list: VleresimiPublik[] };
export type VleresimiIm = { appointment_id: number; stars: number; comment: string | null };

/** null kur vlerësimet nuk janë ende aktive në databazë. */
export async function merrVleresimet(f: { sherbimi?: number; para?: number; sa?: number } = {}): Promise<Vleresimet | null> {
  const { data, error } = await supabase.rpc('vleresimet_publike', {
    sherbimi: f.sherbimi ?? null, para: f.para ?? null, sa: f.sa ?? 20,
  });
  if (error?.code === 'PGRST202') return null;
  if (error) throw error;
  return data as Vleresimet;
}

/** null kur nuk dihet (p.sh. pa internet): atëherë butoni "Vlerëso" nuk shfaqet. */
export async function merrVleresimetEMia(signal?: AbortSignal): Promise<VleresimiIm[] | null> {
  const query = supabase.rpc('vleresimet_e_mia');
  const { data, error } = await (signal ? query.abortSignal(signal) : query);
  return error ? null : data as VleresimiIm[];
}

export async function vleresoTerminin(termini: number, yje: number, komenti: string): Promise<void> {
  const { error } = await supabase.rpc('vlereso_terminin', { termini, yje, komenti });
  if (error) throw error;
}

export async function hiqVleresimin(termini: number): Promise<void> {
  const { error } = await supabase.rpc('hiq_vleresimin', { termini });
  if (error) throw error;
}
