import type { ReactNode } from 'react';
import { Pressable, ScrollView, Text } from 'react-native';

import { Ikona, type EmriIkones } from '@/components/Ikona';
import { krijoStilet, useTema } from '@/theme/Tema';
import { fontet, hapesira, rrezja } from '@/theme/tokenat';

// Zgjedhje në formë pilule, e njëjta si filtrat e klientes te Shërbimet.
export default function Zgjedhja({ teksti, zgjedhur, onPress, ndalur, ikona }: {
  teksti: string;
  zgjedhur: boolean;
  onPress: () => void;
  ndalur?: boolean;
  ikona?: EmriIkones;
}) {
  const stilet = useStilet();
  const n = useTema().tema.ngjyrat;
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: zgjedhur, disabled: ndalur }}
      disabled={ndalur} onPress={onPress} hitSlop={4}
      style={[stilet.baza, zgjedhur && stilet.zgjedhur, ndalur && stilet.ndalur]}>
      {ikona && <Ikona emri={ikona} ngjyra={zgjedhur ? n.mbiKryesoren : n.tekstiDyte} madhesia={16} />}
      <Text style={[stilet.teksti, zgjedhur && stilet.tekstiZgjedhur]}>{teksti}</Text>
    </Pressable>
  );
}

/** Rresht pilulash që rrëshqet anash, deri te skajet e ekranit. */
export function RreshtZgjedhjesh({ children }: { children: ReactNode }) {
  const stilet = useStilet();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled"
      style={stilet.rreshtiJashte} contentContainerStyle={stilet.rreshti}>
      {children}
    </ScrollView>
  );
}

const useStilet = krijoStilet((n) => ({
  baza: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40, paddingHorizontal: hapesira.m,
    backgroundColor: n.siperfaqja, borderColor: n.kufiri, borderWidth: 1, borderRadius: rrezja.plote },
  zgjedhur: { backgroundColor: n.kryesorja, borderColor: n.kryesorja },
  ndalur: { opacity: 0.45 },
  teksti: { fontFamily: fontet.mesatar, fontSize: 14, color: n.teksti },
  tekstiZgjedhur: { color: n.mbiKryesoren, fontFamily: fontet.gjysmeITrashe },
  rreshtiJashte: { marginHorizontal: -hapesira.l, flexGrow: 0 },
  rreshti: { paddingHorizontal: hapesira.l, gap: hapesira.xs },
}));
