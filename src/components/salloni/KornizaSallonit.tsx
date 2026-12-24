import { router, type Href } from 'expo-router';
import { useCallback, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { KeyboardAvoidingView, Pressable, RefreshControl, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Ikona, type EmriIkones } from '@/components/Ikona';
import GjendjaEGabimit from '@/components/ui/GjendjaEGabimit';
import { SkeletonKarta } from '@/components/ui/Skeleton';
import { useTastiera } from '@/lib/salloni/useTastiera';
import { krijoStilet, useTema } from '@/theme/Tema';
import { fontet, hapesira, prekjaMin, rrezja, tipografia } from '@/theme/tokenat';

export function TekstSalloni({ children }: { children: ReactNode }) {
  return <Text style={useStilet().tekst}>{children}</Text>;
}

export function TitullSalloni({ children }: { children: ReactNode }) {
  return <Text accessibilityRole="header" style={useStilet().seksioni}>{children}</Text>;
}

export function GrupSalloni({ children }: { children: ReactNode }) {
  return <View style={useStilet().grup}>{children}</View>;
}

export function KarteSalloni({ children }: { children: ReactNode }) {
  return <View style={useStilet().karte}>{children}</View>;
}

/** Buton i rrumbullakët me ikonë, për kokën e faqes. `shenja`: numri i vogël sipër (p.sh. njoftime pa lexuar). */
export function ButonIkone({ ikona, etiketa, onPress, shenja }: {
  ikona: EmriIkones; etiketa: string; onPress: () => void; shenja?: number;
}) {
  const s = useStilet();
  const n = useTema().tema.ngjyrat;
  return (
    <Pressable onPress={onPress} accessibilityRole="button"
      accessibilityLabel={shenja ? `${etiketa}, ${shenja}` : etiketa}
      style={({ pressed }) => [s.butonIkone, pressed && s.shtypur]}>
      <Ikona emri={ikona} ngjyra={n.teksti} madhesia={20} />
      {!!shenja && <View style={s.shenja}><Text style={s.shenjaTeksti}>{shenja > 9 ? '9+' : shenja}</Text></View>}
    </Pressable>
  );
}

export function kthehu(rezerva: Href) {
  if (router.canGoBack()) router.back();
  else router.replace(rezerva);
}

type Props = {
  title: string;
  nentitulli?: string;
  children: ReactNode;
  /** Ku kthehet shigjeta kur s'ka histori. Pa të, faqja është skedë dhe s'ka shigjetë. */
  mbrapa?: Href;
  /** Element majtas titullit, p.sh. logoja. */
  para?: ReactNode;
  /** Butonat djathtas titullit. */
  veprimet?: ReactNode;
  /** Shirit i ngjitur poshtë, me veprimin kryesor. */
  poshte?: ReactNode;
  duke?: boolean;
  gabim?: boolean;
  /** true derisa të vijnë të dhënat e para: shfaqen format gri dhe jo faqja bosh. */
  skelet?: boolean;
  rifresko?: () => void;
};

// Korniza e çdo ekrani të sallonit: koka, përmbajtja me rifreskim dhe shiriti poshtë.
export default function FaqjaESallonit({
  title, nentitulli, children, mbrapa, para, veprimet, poshte, duke, gabim, skelet, rifresko,
}: Props) {
  const s = useStilet();
  const n = useTema().tema.ngjyrat;
  // Rrethi i rifreskimit del vetëm kur e tërheq vetë, jo sa herë vjen një njoftim.
  const [terheq, setTerheq] = useState(false);
  const [dukePara, setDukePara] = useState(duke);
  if (dukePara !== duke) {
    setDukePara(duke);
    if (!duke) setTerheq(false);
  }

  // Kur hapet tastiera, fusha ku po shkruhet del mbi tastierë dhe mbi shiritin poshtë.
  const lista = useRef<ComponentRef<typeof ScrollView>>(null);
  const dritarja = useRef<ComponentRef<typeof View>>(null);
  const zhvendosja = useRef(0);
  const tregoFushen = useCallback(() => {
    setTimeout(() => {
      const fusha = TextInput.State.currentlyFocusedInput();
      if (!fusha || !dritarja.current) return;
      dritarja.current.measureInWindow((_x, y, _gj, lartesia) => {
        fusha.measureInWindow((_fx, fy, _fgj, fLartesia) => {
          const mbuluar = fy + fLartesia + hapesira.l - (y + lartesia);
          if (mbuluar > 0) lista.current?.scrollTo({ y: zhvendosja.current + mbuluar, animated: true });
        });
      });
    }, 150);
  }, []);
  const tastieraHapur = useTastiera(tregoFushen) > 0;

  return (
    <SafeAreaView style={s.ekran} edges={mbrapa && !poshte ? ['top', 'bottom'] : ['top']}>
      <KeyboardAvoidingView style={s.mbushe} behavior="padding">
        <View ref={dritarja} collapsable={false} style={s.mbushe}>
        <ScrollView ref={lista} contentContainerStyle={s.permbajtja} keyboardShouldPersistTaps="handled"
          scrollEventThrottle={32} onScroll={(e) => { zhvendosja.current = e.nativeEvent.contentOffset.y; }}
          refreshControl={rifresko && (
            <RefreshControl refreshing={terheq && !!duke} tintColor={n.kryesorja} colors={[n.kryesorja]}
              progressBackgroundColor={n.siperfaqja} onRefresh={() => { setTerheq(true); rifresko(); }} />
          )}>
          {mbrapa && (
            <View style={s.shiriti}>
              <ButonIkone ikona="mbrapa" etiketa="Kthehu" onPress={() => kthehu(mbrapa)} />
              <View style={s.veprimet}>{veprimet}</View>
            </View>
          )}
          <View style={s.koka}>
            {para}
            <View style={s.mbushe}>
              {!!nentitulli && <Text style={s.nentitulli}>{nentitulli}</Text>}
              <Text style={s.titull} accessibilityRole="header">{title}</Text>
            </View>
            {!mbrapa && veprimet && <View style={s.veprimet}>{veprimet}</View>}
          </View>
          {gabim && rifresko && (
            <GjendjaEGabimit titulli="Të dhënat nuk u ngarkuan" gabimi="Kontrollo lidhjen me internet dhe provo përsëri."
              onProvo={rifresko} />
          )}
          {skelet && duke && !gabim ? (
            <View accessible accessibilityLabel="Po ngarkohen të dhënat" accessibilityRole="progressbar">
              <SkeletonKarta /><SkeletonKarta /><SkeletonKarta />
            </View>
          ) : children}
        </ScrollView>
        </View>
        {/* Me tastierën hapur zona e sigurt poshtë hiqet: Android e llogarit tastierën brenda saj dhe shiriti do të mbulonte fushat. */}
        {poshte && <SafeAreaView edges={tastieraHapur ? [] : ['bottom']} style={s.poshteJashte}><View style={s.poshte}>{poshte}</View></SafeAreaView>}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const useStilet = krijoStilet((n) => ({
  ekran: { flex: 1, backgroundColor: n.sfondi },
  mbushe: { flex: 1 },
  permbajtja: { padding: hapesira.l, paddingTop: hapesira.s, paddingBottom: hapesira.xxxl, gap: hapesira.m },
  shiriti: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  koka: { flexDirection: 'row', alignItems: 'center', gap: hapesira.s },
  veprimet: { flexDirection: 'row', gap: hapesira.xs },
  nentitulli: { ...tipografia.pershkrimi, color: n.tekstiDyte },
  titull: { ...tipografia.titulliEkranit, color: n.teksti },
  seksioni: { ...tipografia.titulliSeksionit, color: n.teksti, marginTop: hapesira.s },
  tekst: { ...tipografia.pershkrimi, color: n.tekstiDyte },
  grup: { flexDirection: 'row', flexWrap: 'wrap', gap: hapesira.xs },
  karte: { padding: hapesira.m, gap: hapesira.s, borderRadius: rrezja.shume_e_madhe,
    backgroundColor: n.siperfaqja, borderColor: n.kufiri, borderWidth: 1 },
  butonIkone: { width: prekjaMin - 4, height: prekjaMin - 4, borderRadius: rrezja.plote, alignItems: 'center',
    justifyContent: 'center', backgroundColor: n.siperfaqja, borderWidth: 1, borderColor: n.kufiri },
  shtypur: { opacity: 0.6 },
  shenja: { position: 'absolute', top: -4, right: -4, minWidth: 20, height: 20, paddingHorizontal: 4,
    borderRadius: rrezja.plote, backgroundColor: n.kryesorja, alignItems: 'center', justifyContent: 'center' },
  shenjaTeksti: { fontFamily: fontet.iTrashe, fontSize: 11, lineHeight: 14, color: n.mbiKryesoren },
  poshteJashte: { backgroundColor: n.siperfaqja, borderTopWidth: 1, borderTopColor: n.kufiri },
  poshte: { flexDirection: 'row', alignItems: 'center', gap: hapesira.s, paddingHorizontal: hapesira.l, paddingVertical: hapesira.s },
}));
