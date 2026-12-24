import { useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import Aura from '@/components/ui/Aura';
import Gradienti from '@/components/ui/Gradienti';

import { Ikona, type EmriIkones } from '@/components/Ikona';
import { Simboli } from '@/components/Logo';
import Butoni from '@/components/ui/Butoni';
import { useInformacioninPublik } from '@/lib/InformacioniPublik';
import { useMireseerdhja } from '@/lib/mireseerdhja';
import { krijoStilet, useTema } from '@/theme/Tema';
import { fontet, hapesira, rrezja, tipografia } from '@/theme/tokenat';

type Faqja = { ikona: EmriIkones | 'simboli'; titulli: string; teksti: string };

const FAQET: Faqja[] = [
  {
    ikona: 'simboli',
    titulli: 'Mirë se erdhe',
    teksti: 'Shërbimet, çmimet dhe oraret e lira, të gjitha në një vend.',
  },
  {
    ikona: 'kalendari',
    titulli: 'Rezervo pa telefonata',
    teksti: 'Zgjidh shërbimin, ditën dhe orën që të përshtatet. Salloni ta konfirmon terminin.',
  },
  {
    ikona: 'ok',
    titulli: 'Terminet në dorën tënde',
    teksti: 'Shiko statusin e çdo termini, anuloje kur s’mund të vish ose rezervo përsëri.',
  },
];

// Prezantimi: 3 faqe që dalin vetëm herën e parë. Pas "Fillo" ose "Kalo",
// roja në _layout.tsx e mbyll vetë këtë ekran dhe hap Kreun.
export default function Mireseerdhje() {
  const { emri } = useInformacioninPublik();
  const styles = useStilet();
  const n = useTema().tema.ngjyrat;
  const { width } = useWindowDimensions();
  const { perfundo } = useMireseerdhja();
  const [faqja, setFaqja] = useState(0);
  const lista = useRef<ComponentRef<typeof ScrollView>>(null);
  const eFundit = faqja === FAQET.length - 1;

  function tjetra() {
    if (eFundit) return perfundo();
    lista.current?.scrollTo({ x: (faqja + 1) * width, animated: true });
    setFaqja(faqja + 1);
  }

  return (
    <SafeAreaView style={styles.ekrani}>
      <Aura forca={1.3} />
      <View style={styles.lart}>
        {!eFundit && (
          <Pressable onPress={perfundo} hitSlop={12} accessibilityRole="button" accessibilityLabel="Kalo prezantimin">
            <Text style={styles.kalo}>Kalo</Text>
          </Pressable>
        )}
      </View>

      <ScrollView
        ref={lista}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => setFaqja(Math.round(e.nativeEvent.contentOffset.x / width))}
      >
        {FAQET.map((f, i) => (
          <View
            key={f.titulli}
            style={[styles.faqja, { width }]}
            accessibilityLabel={`Faqja ${i + 1} nga ${FAQET.length}`}
          >
            <View style={styles.rrethi}>
              {f.ikona === 'simboli' ? (
                <Simboli madhesia={96} />
              ) : (
                <Ikona emri={f.ikona} ngjyra={n.kryesorja} madhesia={56} />
              )}
            </View>
            <Text style={styles.titulli} accessibilityRole="header">
              {i === 0 ? `${f.titulli} te ${emri}` : f.titulli}
            </Text>
            <Text style={styles.teksti}>{f.teksti}</Text>
          </View>
        ))}
      </ScrollView>

      <View style={styles.poshte}>
        <View style={styles.pikat}>
          {FAQET.map((f, i) => (
            <View key={f.titulli} style={[styles.pika, i === faqja && styles.pikaAktive]}>
              {i === faqja && <Gradienti diagonal={false} />}
            </View>
          ))}
        </View>
        <Butoni teksti={eFundit ? 'Fillo' : 'Vazhdo'} iPlote onPress={tjetra} />
      </View>
    </SafeAreaView>
  );
}

const useStilet = krijoStilet((n) => ({
  ekrani: { flex: 1, backgroundColor: n.sfondi },
  lart: { height: 48, alignItems: 'flex-end', justifyContent: 'center', paddingHorizontal: hapesira.l },
  kalo: { fontFamily: fontet.gjysmeITrashe, fontSize: 15, color: n.tekstiDyte },
  faqja: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: hapesira.xxl, gap: hapesira.m },
  rrethi: {
    width: 168,
    height: 168,
    borderRadius: 84,
    backgroundColor: n.kryesorjaEButë,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: hapesira.l,
  },
  titulli: { ...tipografia.hero, fontSize: 34, lineHeight: 38, color: n.teksti, textAlign: 'center' },
  teksti: { ...tipografia.teksti, color: n.tekstiDyte, textAlign: 'center', maxWidth: 320 },
  poshte: { padding: hapesira.l, gap: hapesira.l },
  pikat: { flexDirection: 'row', justifyContent: 'center', gap: hapesira.xs },
  pika: { width: 8, height: 8, borderRadius: rrezja.plote, backgroundColor: n.kufiri, overflow: 'hidden' },
  pikaAktive: { width: 24, backgroundColor: n.kryesorja },
}));
