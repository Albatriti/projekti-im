import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import Butoni from '@/components/ui/Butoni';
import GjendjaBosh from '@/components/ui/GjendjaBosh';
import GjendjaEGabimit from '@/components/ui/GjendjaEGabimit';
import { Skeleton } from '@/components/ui/Skeleton';
import { KartaVleresimit, Mesatarja } from '@/components/vleresimet/PjesetEVleresimeve';
import { aplikacioni } from '@/constants/salloni';
import { merrVleresimet, type Vleresimet } from '@/data/vleresimet';
import { hapLidhjen } from '@/lib/lidhjet';
import { useVeprim } from '@/lib/useVeprim';
import { krijoStilet } from '@/theme/Tema';
import { hapesira, rrezja, tipografia } from '@/theme/tokenat';

const FAQJA = 20;

// Të gjitha vlerësimet e sallonit, ose vetëm të një shërbimi (/vleresimet?sherbimi=3). Shihet pa llogari.
export default function VleresimetESallonit() {
  const styles = useStilet();
  const { sherbimi, emri } = useLocalSearchParams<{ sherbimi?: string; emri?: string }>();
  const id = Number(sherbimi) || undefined;
  const [v, setV] = useState<Vleresimet>();
  const [kaTeTjera, setKaTeTjera] = useState(false);
  const { duke, gabimi, vepro } = useVeprim();

  const ngarko = useCallback(async (para?: number) => {
    const faqja = await merrVleresimet({ sherbimi: id, para, sa: FAQJA }) ?? { count: 0, average: null, list: [] };
    setV((e) => (para && e ? { ...faqja, list: [...e.list, ...faqja.list] } : faqja));
    setKaTeTjera(faqja.list.length === FAQJA);
  }, [id]);

  useEffect(() => {
    void vepro(() => ngarko());
    // vepro krijohet në çdo vizatim; lista lexohet nga e para vetëm kur ndryshon shërbimi.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ngarko]);

  function raporto() {
    const titulli = encodeURIComponent('Vlerësim i papërshtatshëm te Bellora');
    void hapLidhjen([`mailto:${aplikacioni.emailiIKontaktit}?subject=${titulli}`], 'Email-i nuk u hap',
      `Na shkruaj te ${aplikacioni.emailiIKontaktit}.`);
  }

  return (
    <ScrollView style={styles.ekrani} contentContainerStyle={styles.permbajtja}>
      {!!emri && <Text style={styles.titulli} accessibilityRole="header">{emri}</Text>}
      {!v && duke && (
        <View style={styles.ngarkimi} accessible accessibilityLabel="Duke u ngarkuar">
          {[0, 1, 2].map((i) => <Skeleton key={i} lartesia={108} rrezja={rrezja.shume_e_madhe} />)}
        </View>
      )}
      {!!gabimi && <GjendjaEGabimit titulli="Nuk u ngarkuan vlerësimet" gabimi={gabimi} onProvo={() => void vepro(() => ngarko())} />}
      {v && <Mesatarja v={v} />}
      {v?.list.map((x) => <KartaVleresimit key={x.id} v={x} meSherbimin={!id} />)}
      {v?.count === 0 && !gabimi && (
        <GjendjaBosh ikona="ylli" titulli="Ende pa vlerësime"
          teksti="Vlerësojnë vetëm klientet që e kanë kryer terminin. Butoni del te Terminet pas vizitës." />
      )}
      {kaTeTjera && <Butoni teksti="Shiko më shumë" varianti="dytesor" iPlote dukeNgarkuar={duke}
        onPress={() => void vepro(() => ngarko(v?.list.at(-1)?.id))} />}
      {!!v?.count && <Butoni teksti="Raporto një vlerësim" varianti="tekst" iPlote onPress={raporto} />}
    </ScrollView>
  );
}

const useStilet = krijoStilet((n) => ({
  ekrani: { flex: 1, backgroundColor: n.sfondi },
  permbajtja: { padding: hapesira.l, paddingBottom: hapesira.xxxl },
  titulli: { ...tipografia.titulliSeksionit, color: n.teksti, marginBottom: hapesira.m },
  ngarkimi: { gap: hapesira.s },
}));
