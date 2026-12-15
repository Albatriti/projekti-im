import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

// A e ka parë klientja prezantimin (onboarding)? Ruhet në telefon, që të dalë vetëm herën e parë.
const CELESI = 'fixit.mireseerdhja';

type Mireseerdhja = { ePare: boolean; dukeLexuar: boolean; perfundo: () => void };

const Konteksti = createContext<Mireseerdhja>({ ePare: true, dukeLexuar: false, perfundo: () => {} });

export function MireseerdhjaProvider({ children }: { children: ReactNode }) {
  // null = ende po lexohet nga telefoni
  const [ePare, setEPare] = useState<boolean | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(CELESI)
      .then((v) => setEPare(v === 'po'))
      // Nëse leximi dështon, s'e bllokojmë klienten me prezantim
      .catch(() => setEPare(true));
  }, []);

  const perfundo = useCallback(() => {
    setEPare(true);
    AsyncStorage.setItem(CELESI, 'po').catch(() => {});
  }, []);

  return (
    <Konteksti.Provider value={{ ePare: ePare ?? false, dukeLexuar: ePare === null, perfundo }}>
      {children}
    </Konteksti.Provider>
  );
}

export function useMireseerdhja() {
  return useContext(Konteksti);
}
