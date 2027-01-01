import { formatoEuro } from '@/lib/cmimiTerminit';
import { useInformacioninPublik } from '@/lib/InformacioniPublik';
import { ditaESallonit, oraESallonit } from '@/lib/oraSallonit';
import { router, useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import Aura from '@/components/ui/Aura';

import { Ikona } from '@/components/Ikona';
import Butoni from '@/components/ui/Butoni';
import Gradienti from '@/components/ui/Gradienti';
import { dataShkurt, emriDites, kohezgjatja, ora } from '@/lib/koha';
import { pamjaEKategorise } from '@/theme/kategorite';
import { krijoStilet, useTema } from '@/theme/Tema';
import { hapesira, rrezja, tipografia } from '@/theme/tokenat';

// Pas rezervimit: konfirmimi që kërkesa u dërgua, me përmbledhjen dhe hapin e radhës.
// Animacionet (entering) respektojnë "Zvogëlo lëvizjet" të telefonit.
export default function TerminiUDergua() {
  const styles = useStilet();
  const { emri } = useInformacioninPublik();
  const { tema } = useTema();
  const n = tema.ngjyrat;
  const p = useLocalSearchParams<{ emri: string; kategoria: string; fillimi: string; minuta: string; cmimi: string; zonaSallonit?: string }>();

  const fillimi = new Date(p.fillimi);
  const data = p.zonaSallonit === '1' ? new Date(ditaESallonit(fillimi) + 'T12:00:00') : fillimi;
  const oraEkranit = (d: Date) => p.zonaSallonit === '1' ? oraESallonit(d.toISOString()) : ora(d);
  const minuta = Number(p.minuta);
  const fundi = new Date(fillimi.getTime() + minuta * 60_000);
  const pamja = pamjaEKategorise(p.kategoria, tema);

  function shkoTe(vendi: '/terminet' | '/') {
    router.dismissAll();
    router.navigate(vendi);
  }

  return (
    <SafeAreaView style={styles.ekrani}>
      <Aura forca={1.3} />
      <View style={styles.mesi}>
        <Animated.View entering={ZoomIn.duration(320)} style={styles.rrethi}>
          <Gradienti rrezja={44} />
          <Ikona emri="ok" ngjyra={n.mbiKryesoren} madhesia={40} />
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(150).duration(320)} style={styles.tekstet}>
          <Text style={styles.titulli} accessibilityRole="header">
            Kërkesa u dërgua
          </Text>
          <Text style={styles.pershkrimi}>
            {emri} do ta konfirmojë terminin së shpejti. Statusin e sheh te Terminet.
          </Text>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(260).duration(320)} style={styles.karta}>
          <View style={[styles.ikona, { backgroundColor: pamja.sfondi }]}>
            <Ikona emri={pamja.ikona} ngjyra={pamja.ngjyra} madhesia={22} />
          </View>
          <View style={styles.kartaMesi}>
            <Text style={styles.emri}>{p.emri}</Text>
            <Text style={styles.koha}>
              {emriDites(data)}, {dataShkurt(data)} · {oraEkranit(fillimi)} – {oraEkranit(fundi)}
            </Text>
            <Text style={styles.koha}>
              {kohezgjatja(minuta)} · {formatoEuro(Number(p.cmimi))}
            </Text>
          </View>
        </Animated.View>
      </View>

      <View style={styles.butonat}>
        <Butoni teksti="Shiko terminet" ikona="kalendari" iPlote onPress={() => shkoTe('/terminet')} />
        <Butoni teksti="Kthehu në Kreu" varianti="dytesor" iPlote onPress={() => shkoTe('/')} />
      </View>
    </SafeAreaView>
  );
}

const useStilet = krijoStilet((n) => ({
  ekrani: { flex: 1, backgroundColor: n.sfondi, padding: hapesira.l },
  mesi: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: hapesira.xl },
  rrethi: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: n.kryesorja,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tekstet: { alignItems: 'center', gap: hapesira.xs },
  titulli: { ...tipografia.hero, color: n.teksti, textAlign: 'center' },
  pershkrimi: { ...tipografia.teksti, color: n.tekstiDyte, textAlign: 'center', maxWidth: 320 },
  karta: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    gap: hapesira.s,
    padding: hapesira.m,
    borderRadius: rrezja.shume_e_madhe,
    backgroundColor: n.siperfaqja,
    borderWidth: 1,
    borderColor: n.kufiri,
  },
  ikona: { width: 44, height: 44, borderRadius: rrezja.mesatare, alignItems: 'center', justifyContent: 'center' },
  kartaMesi: { flex: 1, gap: hapesira.xxs },
  emri: { ...tipografia.emriSherbimit, color: n.teksti },
  koha: { ...tipografia.pershkrimi, color: n.tekstiDyte },
  butonat: { gap: hapesira.s },
}));
