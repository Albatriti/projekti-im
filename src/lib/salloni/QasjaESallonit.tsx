import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { useSesioni } from '@/lib/sesioni';
import { verifikoQasjenEPronarit, type GjendjaEQasjes } from './qasja';

const QasjaContext = createContext<{ qasja: GjendjaEQasjes; provoPerseri: () => void }>({
  qasja: 'paSesion',
  provoPerseri: () => {},
});

export function useQasjaESallonit() {
  return useContext(QasjaContext);
}

export function QasjaESallonit({ children }: { children: ReactNode }) {
  const { perdoruesi, dukeLexuar } = useSesioni();
  const id = perdoruesi?.id;
  const [rezultati, setRezultati] = useState<{ id: string | undefined; qasja: GjendjaEQasjes }>({
    id, qasja: 'dukeKontrolluar',
  });

  // Ndryshimi i llogarisë çaktivizon qasjen pa rimontuar navigimin ose rezervimin në vazhdim.
  if (rezultati.id !== id) setRezultati({ id, qasja: 'dukeKontrolluar' });
  const [prova, setProva] = useState(0);
  const provoPerseri = useCallback(() => {
    setRezultati((aktual) => ({ ...aktual, qasja: 'dukeKontrolluar' }));
    setProva((e) => e + 1);
  }, []);

  useEffect(() => {
    if (!id || dukeLexuar) return;
    const perdoruesiId = id;
    let aktiv = true;
    let kerkesa: AbortController | null = null;

    function ruajQasjen(qasja: GjendjaEQasjes) {
      if (aktiv) {
        setRezultati((aktual) => aktual.id === perdoruesiId && aktual.qasja !== qasja
          ? { id: perdoruesiId, qasja }
          : aktual);
      }
    }

    async function kontrollo() {
      if (kerkesa) return;
      const aktualja = new AbortController();
      kerkesa = aktualja;
      const afati = setTimeout(() => {
        aktualja.abort();
        if (aktiv && kerkesa === aktualja) {
          kerkesa = null;
          ruajQasjen('gabim');
        }
      }, 10_000);

      try {
        const qasja = await verifikoQasjenEPronarit(perdoruesiId, aktualja.signal);
        if (kerkesa === aktualja) ruajQasjen(qasja);
      } catch {
        if (kerkesa === aktualja) ruajQasjen('gabim');
      } finally {
        clearTimeout(afati);
        if (kerkesa === aktualja) kerkesa = null;
      }
    }

    const gjendja = AppState.addEventListener('change', (e) => {
      if (e === 'active') {
        void kontrollo();
      } else {
        kerkesa?.abort();
        kerkesa = null;
        ruajQasjen('dukeKontrolluar');
      }
    });
    if (AppState.currentState !== 'background' && AppState.currentState !== 'inactive') {
      void kontrollo();
    }

    // RLS/RPC e kontrollon anëtarësinë në çdo kërkesë. Intervali rifreskon vetëm navigimin.
    const intervali = setInterval(() => {
      if (AppState.currentState === 'active') void kontrollo();
    }, 30_000);

    return () => {
      aktiv = false;
      kerkesa?.abort();
      clearInterval(intervali);
      gjendja.remove();
    };
  }, [dukeLexuar, id, prova]);

  const qasja = dukeLexuar || rezultati.id !== id ? 'dukeKontrolluar' : id ? rezultati.qasja : 'paSesion';
  return <QasjaContext.Provider value={{ qasja, provoPerseri }}>{children}</QasjaContext.Provider>;
}
