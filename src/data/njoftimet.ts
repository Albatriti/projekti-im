import { supabase } from '@/lib/supabase';

export type Njoftimi = {
  id: number;
  kind: string;
  appointment_id: number | null;
  created_at: string;
  read_at: string | null;
  /** Hollësia e njoftimit, p.sh. shërbimi dhe ora e parë e lirë. */
  note?: string | null;
};

export type KutiaENjoftimeve = { id: string; audience: 'owner' | 'customer' };
export const MADHESIA_E_FAQES_SE_NJOFTIMEVE = 40;

export async function merrNjoftimet(kutia: KutiaENjoftimeve, pas: number | null, signal: AbortSignal) {
  const { id, audience } = kutia;
  const page = supabase.from('salon_notifications')
    .select('id,kind,appointment_id,created_at,read_at,note')
    .eq('recipient', id).eq('audience', audience)
    .order('id', { ascending: false }).limit(MADHESIA_E_FAQES_SE_NJOFTIMEVE);
  const [rows, unread] = await Promise.all([
    (pas === null ? page : page.lt('id', pas)).abortSignal(signal),
    supabase.from('salon_notifications').select('id', { count: 'exact', head: true })
      .eq('recipient', id).eq('audience', audience).is('read_at', null).abortSignal(signal),
  ]);
  if (rows.error || unread.error) throw rows.error ?? unread.error;
  return { lista: rows.data as unknown as Njoftimi[], palexuar: unread.count ?? 0 };
}

export async function shenoNjoftimet(kutia: KutiaENjoftimeve, njoftimiId?: number) {
  const update = supabase.from('salon_notifications').update({ read_at: new Date().toISOString() })
    .eq('recipient', kutia.id).eq('audience', kutia.audience).is('read_at', null);
  const { error } = await (njoftimiId === undefined ? update : update.eq('id', njoftimiId));
  if (error) throw error;
}
