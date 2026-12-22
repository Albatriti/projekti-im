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
  return (
    <QasjaPerSesion
      key={perdoruesi?.id ?? 'paSesion'}
      id={perdoruesi?.id}
      dukeLexuar={dukeLexuar}
    >
      {children}
    </QasjaPerSesion>
  );
}

function QasjaPerSesion({ children, id, dukeLexuar }: {
  children: ReactNode;
  id: string | undefined;
  dukeLexuar: boolean;
}) {
  const [rezultati, setRezultati] = useState<GjendjaEQasjes>('dukeKontrolluar');
  const [prova, setProva] = useState(0);
  const provoPerseri = useCallback(() => {
    setRezultati('dukeKontrolluar');
    setProva((e) => e + 1);
  }, []);

  useEffect(() => {
    if (!id || dukeLexuar) return;
    const perdoruesiId = id;
    let aktiv = true;
    let kerkesa: AbortController | null = null;

    async function kontrollo() {
      if (kerkesa) return;
      const aktualja = new AbortController();
      kerkesa = aktualja;
      const afati = setTimeout(() => {
        aktualja.abort();
        if (aktiv && kerkesa === aktualja) {
          kerkesa = null;
          setRezultati('gabim');
        }
      }, 10_000);

      try {
        const qasja = await verifikoQasjenEPronarit(perdoruesiId, aktualja.signal);
        if (aktiv && kerkesa === aktualja) setRezultati(qasja);
      } catch {
        if (aktiv && kerkesa === aktualja) setRezultati('gabim');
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
        setRezultati('dukeKontrolluar');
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

  const qasja = dukeLexuar ? 'dukeKontrolluar' : id ? rezultati : 'paSesion';
  return <QasjaContext.Provider value={{ qasja, provoPerseri }}>{children}</QasjaContext.Provider>;
}
