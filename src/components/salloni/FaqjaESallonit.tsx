import type { ReactNode } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import GjendjaEGabimit from '@/components/ui/GjendjaEGabimit';
import { krijoStilet, useTema } from '@/theme/Tema';
import { hapesira, rrezja, tipografia } from '@/theme/tokenat';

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
export default function FaqjaESallonit({ title, children, duke, gabim, rifresko }: {
  title: string; children: ReactNode; duke?: boolean; gabim?: boolean; rifresko?: () => void;
}) {
  const s = useStilet();
  const { tema: { ngjyrat } } = useTema();
  return <SafeAreaView style={s.ekran} edges={['top', 'left', 'right', 'bottom']}>
    <ScrollView contentContainerStyle={s.permbajtja} keyboardShouldPersistTaps="handled"
      refreshControl={rifresko && <RefreshControl refreshing={!!duke} onRefresh={rifresko} />}>
      <Text style={s.titull} accessibilityRole="header">{title}</Text>
      {duke && <ActivityIndicator accessibilityLabel="Po ngarkohen të dhënat" color={ngjyrat.kryesorja} />}
      {gabim && rifresko && <GjendjaEGabimit titulli="Të dhënat nuk u ngarkuan"
        gabimi="Kontrollo lidhjen dhe qasjen te shërbimi i sallonit." onProvo={rifresko} />}
      {children}
    </ScrollView>
  </SafeAreaView>;
}
const useStilet = krijoStilet((n) => ({
  ekran: { flex: 1, backgroundColor: n.sfondi },
  permbajtja: { padding: hapesira.m, gap: hapesira.m },
  titull: { ...tipografia.titulliEkranit, color: n.teksti },
  seksioni: { ...tipografia.emriSherbimit, color: n.teksti },
  tekst: { ...tipografia.teksti, color: n.tekstiDyte },
  grup: { flexDirection: 'row', flexWrap: 'wrap', gap: hapesira.s },
  karte: { padding: hapesira.m, gap: hapesira.xs, borderRadius: rrezja.mesatare,
    backgroundColor: n.siperfaqja, borderColor: n.kufiri, borderWidth: 1, flexGrow: 1 },
}));
