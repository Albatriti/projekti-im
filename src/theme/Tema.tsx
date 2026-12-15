import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { StyleSheet, useColorScheme, type ImageStyle, type TextStyle, type ViewStyle } from 'react-native';

import { çelët, errët, type Tema } from './tokenat';

// Zgjedhja e përdoruesit: "sistemi" ndjek telefonin (e errët / e çelët).
export type ZgjedhjaETemes = 'sistemi' | 'errët' | 'çelët';

const CELESI = 'fixit.tema';

type Konteksti = {
  tema: Tema;
  zgjedhja: ZgjedhjaETemes;
  ndryshoZgjedhjen: (z: ZgjedhjaETemes) => void;
  /** true derisa të lexohet zgjedhja e ruajtur (që ekrani të mos "dridhet" nga e çelëta në të errët). */
  dukeLexuar: boolean;
};

const TemaKonteksti = createContext<Konteksti | null>(null);

export function TemaProvider({ children }: { children: ReactNode }) {
  const sistemi = useColorScheme(); // 'light' | 'dark' | null
  const [zgjedhja, setZgjedhja] = useState<ZgjedhjaETemes>('sistemi');
  const [dukeLexuar, setDukeLexuar] = useState(true);

  // Lexohet zgjedhja e ruajtur në telefon një herë, kur hapet aplikacioni.
  useEffect(() => {
    AsyncStorage.getItem(CELESI)
      .then((v) => {
        if (v === 'errët' || v === 'çelët' || v === 'sistemi') setZgjedhja(v);
      })
      .finally(() => setDukeLexuar(false));
  }, []);

  const vlera = useMemo<Konteksti>(() => {
    const eErret = zgjedhja === 'sistemi' ? sistemi !== 'light' : zgjedhja === 'errët';
    return {
      tema: eErret ? { emri: 'errët', ngjyrat: errët } : { emri: 'çelët', ngjyrat: çelët },
      zgjedhja,
      dukeLexuar,
      ndryshoZgjedhjen: (z) => {
        setZgjedhja(z);
        AsyncStorage.setItem(CELESI, z).catch(() => {});
      },
    };
  }, [zgjedhja, sistemi, dukeLexuar]);

  return <TemaKonteksti.Provider value={vlera}>{children}</TemaKonteksti.Provider>;
}

export function useTema(): Konteksti {
  const k = useContext(TemaKonteksti);
  if (!k) throw new Error('useTema duhet përdorur brenda <TemaProvider>.');
  return k;
}

/**
 * Stilet që varen nga tema. Përdorimi:
 *   const useStilet = krijoStilet((n) => ({ ekrani: { backgroundColor: n.sfondi } }));
 *   const s = useStilet();
 * Stilet rikrijohen vetëm kur ndryshon tema, jo në çdo render.
 */
// "T & Stilet" i jep TypeScript-it kontekstin (si te StyleSheet.create),
// që p.sh. flexDirection: 'row' të mbetet 'row' dhe jo string.
type Stilet = Record<string, ViewStyle | TextStyle | ImageStyle>;

export function krijoStilet<T extends Stilet>(
  krijo: (ngjyrat: Tema['ngjyrat'], tema: Tema) => T & Stilet,
): () => Readonly<T> {
  return function useStilet() {
    const { tema } = useTema();
    return useMemo(() => StyleSheet.create(krijo(tema.ngjyrat, tema)), [tema]);
  };
}
