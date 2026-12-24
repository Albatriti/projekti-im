import { useFocusEffect } from 'expo-router';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { salloni } from '@/constants/salloni';
import { merrInfoSalloni, merrOrarinPublik, type InfoSalloni } from '@/data/saloniPublik';
import { ditaESallonit } from './oraSallonit';
import { pershkruajOrarin, type OrariPublik } from './orariPublik';

const Konteksti = createContext({
  info: null as InfoSalloni | null, orari: null as OrariPublik | null, dita: '',
  rifresko: (_force?: boolean) => Promise.resolve(),
});

export function InformacioniPublik({ children }: { children: ReactNode }) {
  const [info, setInfo] = useState<InfoSalloni | null>(null);
  const [orari, setOrari] = useState<OrariPublik | null>(null);
  const [dita, setDita] = useState(ditaESallonit);
  const kerkesa = useRef<{ kontrolli: AbortController; puna: Promise<void> } | null>(null);
  const lexuar = useRef(0);

  const rifresko = useCallback((force = false) => {
    if (process.env.EXPO_PUBLIC_OFFLINE === '1') return Promise.resolve();
    if (!force && kerkesa.current) return kerkesa.current.puna;
    setDita(ditaESallonit());
    if (!force && Date.now() - lexuar.current < 15_000) return Promise.resolve();
    kerkesa.current?.kontrolli.abort();
    const kontrolli = new AbortController();
    const { signal } = kontrolli;
    const puna = Promise.allSettled([merrInfoSalloni(signal), merrOrarinPublik(signal)]).then(([i, o]) => {
      if (signal.aborted) return;
      kerkesa.current = null;
      if (i.status === 'fulfilled') setInfo(i.value);
      setOrari(o.status === 'fulfilled' ? o.value : null);
      lexuar.current = i.status === 'fulfilled' && o.status === 'fulfilled' ? Date.now() : 0;
    });
    kerkesa.current = { kontrolli, puna };
    return puna;
  }, []);

  useEffect(() => {
    const gjendja = AppState.addEventListener('change', (state) => {
      if (state === 'active') void rifresko();
    });
    return () => { gjendja.remove(); kerkesa.current?.kontrolli.abort(); kerkesa.current = null; };
  }, [rifresko]);

  return <Konteksti.Provider value={{ info, orari, dita, rifresko }}>{children}</Konteksti.Provider>;
}

export function useInformacioninPublik() {
  const { info, orari, dita, rifresko } = useContext(Konteksti);
  useFocusEffect(useCallback(() => { void rifresko(); }, [rifresko]));
  return { info, orari, pershkrimiOrarit: pershkruajOrarin(orari, dita), emri: info?.name ?? salloni.emri, rifresko };
}
