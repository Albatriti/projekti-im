import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { supabase } from '@/lib/supabase';
import { lidhSinjalet } from '@/lib/sinjaliNjoftimeve';
import { useSesioni } from '@/lib/sesioni';

let subscriptionId = 0;
const Sinjali = createContext(0);
export const useSinjaliITermineve = () => useContext(Sinjali);

export function NjoftimetProvider({ children }: { children: ReactNode }) {
  const { perdoruesi } = useSesioni();
  const id = perdoruesi?.id;
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!id || process.env.EXPO_PUBLIC_OFFLINE === '1') return;
    return lidhSinjalet((njofto, mbyllur) => {
      const channel = supabase.channel('njoftimet-' + id + '-' + ++subscriptionId, {
        config: { postgres_changes_options: { wait: true } },
      })
        .on('postgres_changes', {
          event: 'INSERT', schema: 'public', table: 'salon_notifications', filter: 'recipient=eq.' + id,
        }, njofto)
        .subscribe((status) => {
          if (status === 'SUBSCRIBED') njofto();
          if (status === 'CLOSED') mbyllur();
        });
      return () => { void supabase.removeChannel(channel); };
    }, (onState) => {
      const state = AppState.addEventListener('change', (s) => onState(s === 'active'));
      return () => state.remove();
    }, () => setVersion((v) => v + 1), AppState.currentState === null || AppState.currentState === 'active');
  }, [id]);

  return <Sinjali.Provider value={version}>{children}</Sinjali.Provider>;
}
