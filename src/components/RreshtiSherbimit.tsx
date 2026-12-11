import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Ikona } from '@/components/Ikona';
import { ngjyrat, pamjaEKategorise } from '@/constants/ngjyrat';
import { kohezgjatja } from '@/lib/koha';

type Props = {
  emri: string;
  kategoria: string | undefined;
  minuta: number;
  cmimi: number;
  onPress: () => void;
  iFundit?: boolean;
};

// Një rresht në listën e shërbimeve: ikona e kategorisë, emri, kohëzgjatja, çmimi.
export default function RreshtiSherbimit({ emri, kategoria, minuta, cmimi, onPress, iFundit }: Props) {
  const pamja = pamjaEKategorise(kategoria);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${emri}, ${kohezgjatja(minuta)}, ${cmimi} euro`}
      style={({ pressed }) => [styles.rreshti, !iFundit && styles.vija, pressed && styles.shtypur]}
    >
      <View style={[styles.ikona, { backgroundColor: pamja.sfondi }]}>
        <Ikona emri={pamja.ikona} ngjyra={pamja.ngjyra} madhesia={20} />
      </View>
      <View style={styles.mesi}>
        <Text style={styles.emri}>{emri}</Text>
        <View style={styles.koha}>
          <Ikona emri="ora" ngjyra={ngjyrat.tekstiDyte} madhesia={13} />
          <Text style={styles.kohaTeksti}>{kohezgjatja(minuta)}</Text>
        </View>
      </View>
      <Text style={styles.cmimi}>{cmimi} €</Text>
      <Ikona emri="djathtas" ngjyra={ngjyrat.tekstiZbehte} madhesia={18} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  rreshti: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 4 },
  vija: { borderBottomWidth: 1, borderBottomColor: '#1E1E2A' },
  shtypur: { opacity: 0.6 },
  ikona: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  mesi: { flex: 1, gap: 3 },
  emri: { fontSize: 16, fontWeight: '600', color: ngjyrat.teksti },
  koha: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  kohaTeksti: { fontSize: 13, color: ngjyrat.tekstiDyte },
  cmimi: { fontSize: 16, fontWeight: '700', color: ngjyrat.teksti },
});
