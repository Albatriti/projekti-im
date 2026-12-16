import { Pressable, Text, View } from 'react-native';

import { Ikona } from '@/components/Ikona';
import { kohezgjatja } from '@/lib/koha';
import { pamjaEKategorise } from '@/theme/kategorite';
import { krijoStilet, useTema } from '@/theme/Tema';
import { fontet } from '@/theme/tokenat';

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
  const styles = useStilet();
  const { tema } = useTema();
  const n = tema.ngjyrat;
  const pamja = pamjaEKategorise(kategoria, tema);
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
          <Ikona emri="ora" ngjyra={n.tekstiDyte} madhesia={13} />
          <Text style={styles.kohaTeksti}>{kohezgjatja(minuta)}</Text>
        </View>
      </View>
      <Text style={styles.cmimi}>{cmimi} €</Text>
      <Ikona emri="djathtas" ngjyra={n.tekstiZbehte} madhesia={18} />
    </Pressable>
  );
}

const useStilet = krijoStilet((n) => ({
  rreshti: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 4 },
  vija: { borderBottomWidth: 1, borderBottomColor: n.kufiri },
  shtypur: { opacity: 0.6 },
  ikona: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  mesi: { flex: 1, gap: 3 },
  emri: { fontSize: 16, fontFamily: fontet.gjysmeITrashe, color: n.teksti },
  koha: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  kohaTeksti: { fontFamily: fontet.normal, fontSize: 13, color: n.tekstiDyte },
  cmimi: { fontSize: 16, fontFamily: fontet.iTrashe, color: n.teksti },
}));
