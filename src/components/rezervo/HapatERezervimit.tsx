import { Pressable, Text, View } from 'react-native';

import Gradienti from '@/components/ui/Gradienti';
import { krijoStilet } from '@/theme/Tema';
import { fontet, hapesira, rrezja } from '@/theme/tokenat';

const HAPAT = ['Shërbimi', 'Dita', 'Ora', 'Konfirmimi'] as const;

// Treguesi i hapave të rezervimit (1–4). Hapat e kaluar mund të shtypen për t'u kthyer.
// Hapi 1 (shërbimi) është zgjedhur para këtij ekrani, prandaj nuk shtypet.
export default function HapatERezervimit({ hapi, onZgjidh }: { hapi: 2 | 3 | 4; onZgjidh: (hapi: 2 | 3) => void }) {
  const styles = useStilet();
  return (
    <View style={styles.rreshti} accessibilityLabel={`Hapi ${hapi} nga 4: ${HAPAT[hapi - 1]}`}>
      {HAPAT.map((emri, i) => {
        const numri = i + 1;
        const kaluar = numri < hapi;
        const aktiv = numri === hapi;
        const mundTeKthehet = kaluar && (numri === 2 || numri === 3);
        return (
          <Pressable
            key={emri}
            style={styles.hapi}
            disabled={!mundTeKthehet}
            onPress={() => mundTeKthehet && onZgjidh(numri as 2 | 3)}
            accessibilityRole="button"
            accessibilityLabel={`${emri}${kaluar ? ', i kryer' : aktiv ? ', tani' : ''}`}
            hitSlop={6}
          >
            <View style={styles.vija}>{(kaluar || aktiv) && <Gradienti diagonal={false} />}</View>
            <Text style={[styles.emri, aktiv && styles.emriAktiv, kaluar && styles.emriKaluar]}>{emri}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStilet = krijoStilet((n) => ({
  rreshti: { flexDirection: 'row', gap: hapesira.xs },
  hapi: { flex: 1, gap: hapesira.xs },
  vija: { height: 4, borderRadius: rrezja.plote, backgroundColor: n.kufiri, overflow: 'hidden' },
  emri: { fontFamily: fontet.mesatar, fontSize: 11, color: n.tekstiZbehte },
  emriAktiv: { fontFamily: fontet.iTrashe, color: n.teksti },
  emriKaluar: { color: n.kryesorja },
}));
