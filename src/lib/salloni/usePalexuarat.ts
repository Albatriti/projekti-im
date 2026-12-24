import { useCallback } from 'react';

import { supabase } from '@/lib/supabase';
import { useSesioni } from '@/lib/sesioni';
import { useLeximSalloni } from './operacionet';

/** Sa njoftime të sallonit janë pa lexuar (për pikën te zilja). */
export function usePalexuarat(): number {
  const id = useSesioni().perdoruesi?.id;
  const lexo = useCallback(async (signal: AbortSignal) => {
    if (!id) return 0;
    const { count, error } = await supabase.from('salon_notifications')
      .select('id', { count: 'exact', head: true })
      .eq('recipient', id).eq('audience', 'owner').is('read_at', null).abortSignal(signal);
    if (error) throw error;
    return count ?? 0;
  }, [id]);
  return useLeximSalloni(lexo, true).data ?? 0;
}
