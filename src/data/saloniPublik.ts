import type { OrariPublik } from '@/lib/orariPublik';
import { supabase } from '@/lib/supabase';

export type InfoSalloni = { name: string; description: string; address: string };
export type FotoSalloni = { path: string; position: number; url: string };

export async function merrInfoSalloni(signal?: AbortSignal): Promise<InfoSalloni | null> {
  const query = supabase.from('salon_information').select('name,description,address');
  const { data, error } = await (signal ? query.abortSignal(signal) : query).maybeSingle();
  if (error?.code === 'PGRST205') return null;
  if (error) throw error;
  return data;
}

export async function merrOrarinPublik(signal: AbortSignal): Promise<OrariPublik | null> {
  const { data, error } = await supabase.rpc('orari_publik_i_sallonit').abortSignal(signal);
  if (error?.code === 'PGRST202') return null;
  if (error) throw error;
  return data;
}

export const GALERIA = 'salon-gallery';
export async function merrFotot(signal?: AbortSignal): Promise<FotoSalloni[]> {
  const query = supabase.from('salon_gallery').select('path,position').order('position');
  const { data, error } = await (signal ? query.abortSignal(signal) : query);
  if (error?.code === 'PGRST205') return [];
  if (error) throw error;
  if (!data.length) return [];
  const { data: signed, error: gabim } = await supabase.storage.from(GALERIA)
    .createSignedUrls(data.map((r) => r.path), 3600);
  if (gabim) throw gabim;
  const urls = new Map(signed.map((r) => [r.path, r.signedUrl]));
  return data.flatMap((r) => {
    const url = urls.get(r.path);
    return url ? [{ ...r, url }] : [];
  });
}
