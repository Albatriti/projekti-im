import { router } from 'expo-router';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

import { useToast } from '@/components/ui/Toast';
import { hiqTePreferuar, merrTePreferuarit, shtoTePreferuar } from '@/data/api';
import { neShqip } from '@/lib/gabimet';
import { useSesioni } from '@/lib/sesioni';

type TePreferuarit = {
  ids: ReadonlySet<number>;
  ndrysho: (serviceId: number) => void;
};

const BOSH: ReadonlySet<number> = new Set();

const Konteksti = createContext<TePreferuarit>({ ids: new Set(), ndrysho: () => {} });

// Shërbimet e preferuara të klientes, të përbashkëta për të gjitha ekranet.
// Zemra ndryshon menjëherë; nëse serveri dështon, kthehet siç ishte dhe del një njoftim.
export function TePreferuaritProvider({ children }: { children: ReactNode }) {
  const { perdoruesi } = useSesioni();
  const shfaqToast = useToast();
  // Të preferuarit ruhen bashkë me llogarinë që i lexoi: kur del ose ndërron llogari,
  // lista e vjetër s’përdoret më (pa e fshirë me setState brenda efektit).
  const [gjendja, setGjendja] = useState<{ perId: string | null; ids: ReadonlySet<number> }>({
    perId: null,
    ids: new Set(),
  });
  const perId = perdoruesi?.id ?? null;
  const ids = gjendja.perId === perId && perId !== null ? gjendja.ids : BOSH;
  const setIds = useCallback(
    (ndrysho: (para: ReadonlySet<number>) => ReadonlySet<number>) =>
      setGjendja((g) => ({ perId, ids: ndrysho(g.perId === perId ? g.ids : BOSH) })),
    [perId],
  );

  useEffect(() => {
    if (!perId) return;
    merrTePreferuarit()
      .then((lista) => setGjendja({ perId, ids: new Set(lista) }))
      .catch((e) => console.warn('Të preferuarit nuk u lexuan:', e));
  }, [perId]);

  const ndrysho = useCallback(
    (serviceId: number) => {
      // Pa llogari: të preferuarit ruhen në llogari, prandaj së pari hyrja.
      if (!perdoruesi) {
        router.push('/hyrja');
        return;
      }
      const ishte = ids.has(serviceId);
      const vendos = (shto: boolean) =>
        setIds((para) => {
          const ri = new Set(para);
          if (shto) ri.add(serviceId);
          else ri.delete(serviceId);
          return ri;
        });
      vendos(!ishte);
      shfaqToast(ishte ? 'U hoq nga të preferuarit' : 'U shtua te të preferuarit');
      (ishte ? hiqTePreferuar(serviceId) : shtoTePreferuar(serviceId)).catch((e) => {
        vendos(ishte);
        shfaqToast(neShqip(e), 'info');
      });
    },
    [perdoruesi, ids, setIds, shfaqToast],
  );

  return <Konteksti.Provider value={{ ids, ndrysho }}>{children}</Konteksti.Provider>;
}

export function useTePreferuarit() {
  return useContext(Konteksti);
}
