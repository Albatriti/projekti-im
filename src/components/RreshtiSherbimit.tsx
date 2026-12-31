import { Pressable, Text, View } from 'react-native';

import { Ikona } from '@/components/Ikona';
import { formatoEuro } from '@/lib/cmimiTerminit';
import { kohezgjatja } from '@/lib/koha';
import { pamjaEKategorise } from '@/theme/kategorite';
import { krijoStilet, useTema } from '@/theme/Tema';
import { fontet, hapesira, rrezja } from '@/theme/tokenat';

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
        <Ikona emri={pamja.ikona} ngjyra={pamja.ngjyra} madhesia={18} />
      </View>
      <View style={styles.mesi}>
        <Text style={styles.emri}>{emri}</Text>
        <View style={styles.koha}>
          <Ikona emri="ora" ngjyra={n.tekstiDyte} madhesia={14} />
          <Text style={styles.kohaTeksti}>{kohezgjatja(minuta)}</Text>
        </View>
      </View>
      <Text style={styles.cmimi}>{formatoEuro(cmimi)}</Text>
      <Ikona emri="djathtas" ngjyra={n.tekstiZbehte} madhesia={18} />
    </Pressable>
  );
}

const useStilet = krijoStilet((n) => ({
  rreshti: { flexDirection: 'row', alignItems: 'center', gap: hapesira.s, paddingVertical: hapesira.s, paddingHorizontal: hapesira.xxs },
  vija: { borderBottomWidth: 1, borderBottomColor: n.kufiri },
  shtypur: { opacity: 0.6 },
  ikona: { width: 44, height: 44, borderRadius: rrezja.mesatare, alignItems: 'center', justifyContent: 'center' },
  mesi: { flex: 1, gap: hapesira.xxs },
  emri: { fontSize: 16, fontFamily: fontet.gjysmeITrashe, color: n.teksti },
  koha: { flexDirection: 'row', alignItems: 'center', gap: hapesira.xxs },
  kohaTeksti: { fontFamily: fontet.normal, fontSize: 13, color: n.tekstiDyte },
  cmimi: { fontSize: 16, fontFamily: fontet.iTrashe, color: n.teksti },
}));
