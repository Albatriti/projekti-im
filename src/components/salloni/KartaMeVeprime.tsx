import { router } from 'expo-router';
import { View } from 'react-native';

import { Mesazhi } from '@/components/salloni/Pjeset';
import TerminiPamja from '@/components/salloni/TerminiPamja';
import Butoni from '@/components/ui/Butoni';
import type { TerminiISallonit } from '@/lib/salloni/terminet';
import { useVeprimetETerminit } from '@/lib/salloni/useVeprimetETerminit';
import { hapesira } from '@/theme/tokenat';

const hap = (id: number, veprimi?: string) =>
  router.push({ pathname: '/salloni/termini/[id]', params: { id: String(id), ...(veprimi ? { veprimi } : {}) } });

/** Karta e një termini me veprimin që i duhet tani: Prano/Refuzo, ose "U krye" pasi mbaron. */
export default function KartaMeVeprime({ termini: t, kategoria, meDite, shfaqKrijimin, completed, tani, rifresko }: {
  termini: TerminiISallonit;
  kategoria?: string;
  meDite?: boolean;
  shfaqKrijimin?: boolean;
  completed?: boolean;
  /** Koha tani: me të del "U krye" për terminet e konfirmuara që kanë mbaruar. */
  tani?: number;
  rifresko: () => Promise<void> | void;
}) {
  const { pyet, duke, gabimi } = useVeprimetETerminit(rifresko);
  // Pasi kalon ora, kërkesa nuk pranohet më: databaza e mbyll si të skaduar.
  const nePritje = t.status === 'ne_pritje' && (!tani || Date.parse(t.starts_at) > tani);
  const perTuMbyllur = !!tani && t.status === 'konfirmuar' && !completed && Date.parse(t.ends_at) <= tani;
  return (
    <View style={{ gap: hapesira.xs }}>
      <TerminiPamja termini={t} kategoria={kategoria} meDite={meDite} shfaqKrijimin={shfaqKrijimin} completed={completed}
        onPress={() => hap(t.id)}>
        {nePritje ? <>
          <Butoni teksti="Refuzo" varianti="rrezik" joAktiv={!!duke} style={{ flex: 1 }} onPress={() => hap(t.id, 'refuzo')} />
          <Butoni teksti="Prano" ikona="ok" dukeNgarkuar={duke === 'konfirmuar'} style={{ flex: 1 }}
            onPress={() => pyet(t, 'konfirmuar')} />
        </> : perTuMbyllur ? (
          <Butoni teksti="U krye" ikona="ok" varianti="dytesor" dukeNgarkuar={duke === 'kryer'} style={{ flex: 1 }}
            onPress={() => pyet(t, 'kryer')} />
        ) : null}
      </TerminiPamja>
      {!!gabimi && <Mesazhi gabim>{gabimi}</Mesazhi>}
    </View>
  );
}
