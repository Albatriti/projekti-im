import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { useSesioni } from '@/lib/sesioni';
import { verifikoQasjenEPronarit, type GjendjaEQasjes } from './qasja';

const QasjaContext = createContext<{ qasja: GjendjaEQasjes; ruajNavigimin: boolean; provoPerseri: () => void }>({
  qasja: 'paSesion',
  ruajNavigimin: false,
  provoPerseri: () => {},
});

export function useQasjaESallonit() {
  return useContext(QasjaContext);
}


export function useMundTeVeproje() {
  const { qasja } = useQasjaESallonit();
  const lejohet = useRef(false);
  useLayoutEffect(() => {
    lejohet.current = qasja === 'pronari';
    return () => { lejohet.current = false; };
  }, [qasja]);
  return useCallback(() => lejohet.current && AppState.currentState !== 'inactive' &&
    AppState.currentState !== 'background', []);
}

export function QasjaESallonit({ children }: { children: ReactNode }) {
  const { perdoruesi, dukeLexuar } = useSesioni();
  const id = perdoruesi?.id;
  const [rezultati, setRezultati] = useState<{ id: string | undefined; qasja: GjendjaEQasjes; verifikuar: boolean }>({
    id, qasja: 'dukeKontrolluar', verifikuar: false,
  });

  // Ndryshimi i llogarisë çaktivizon qasjen pa rimontuar navigimin ose rezervimin në vazhdim.
  if (rezultati.id !== id || (dukeLexuar && rezultati.verifikuar)) {
    setRezultati({ id, qasja: 'dukeKontrolluar', verifikuar: false });
  }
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
    let afati: ReturnType<typeof setTimeout> | undefined;
    function anulo() {
      clearTimeout(afati);
      kerkesa?.abort();
      kerkesa = null;
    }

    function ruajQasjen(qasja: GjendjaEQasjes) {
      if (aktiv) {
        setRezultati((aktual) => aktual.id === perdoruesiId && aktual.qasja !== qasja
          ? { id: perdoruesiId, qasja, verifikuar: qasja === 'pronari' ||
              (aktual.verifikuar && (qasja === 'dukeKontrolluar' || qasja === 'gabim')) }
          : aktual);
      }
    }

    async function kontrollo() {
      if (kerkesa) return;
      const aktualja = new AbortController();
      kerkesa = aktualja;
      const skadimi = setTimeout(() => {
        aktualja.abort();
        if (aktiv && kerkesa === aktualja) {
          kerkesa = null;
          ruajQasjen('gabim');
        }
      }, 10_000);

      afati = skadimi;
      try {
        const qasja = await verifikoQasjenEPronarit(perdoruesiId, aktualja.signal);
        if (kerkesa === aktualja) ruajQasjen(qasja);
      } catch {
        if (kerkesa === aktualja) ruajQasjen('gabim');
      } finally {
        clearTimeout(skadimi);
        if (kerkesa === aktualja) kerkesa = null;
      }
    }

    const gjendja = AppState.addEventListener('change', (e) => {
      if (e === 'active') {
        void kontrollo();
      } else {
        anulo();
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
      anulo();
      clearInterval(intervali);
      gjendja.remove();
    };
  }, [dukeLexuar, id, prova]);

  const qasja = dukeLexuar || rezultati.id !== id ? 'dukeKontrolluar' : id ? rezultati.qasja : 'paSesion';
  const ruajNavigimin = !dukeLexuar && id !== undefined && rezultati.id === id && rezultati.verifikuar;
  return <QasjaContext.Provider value={{ qasja, ruajNavigimin, provoPerseri }}>{children}</QasjaContext.Provider>;
}
