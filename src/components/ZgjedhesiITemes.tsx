import { Pressable, Text, View } from 'react-native';

import { Ikona, type EmriIkones } from '@/components/Ikona';
import { krijoStilet, useTema, type ZgjedhjaETemes } from '@/theme/Tema';
import { fontet, hapesira, prekjaMin, rrezja } from '@/theme/tokenat';

const OPSIONET: { id: ZgjedhjaETemes; teksti: string; ikona: EmriIkones }[] = [
  { id: 'sistemi', teksti: 'Sistemi', ikona: 'telefoni' },
  { id: 'çelët', teksti: 'E çelët', ikona: 'dielli' },
  { id: 'errët', teksti: 'E errët', ikona: 'hena' },
];

// Pamja e aplikacionit: si telefoni, e çelët ose e errët. Zgjedhja ruhet në telefon.
export default function ZgjedhesiITemes() {
  const styles = useStilet();
  const { zgjedhja, ndryshoZgjedhjen, tema } = useTema();
  const n = tema.ngjyrat;

  return (
    <View style={styles.rreshti} accessibilityRole="radiogroup" accessibilityLabel="Pamja e aplikacionit">
      {OPSIONET.map((o) => {
        const zgjedhur = o.id === zgjedhja;
        return (
          <Pressable
            key={o.id}
            onPress={() => ndryshoZgjedhjen(o.id)}
            style={[styles.opsioni, zgjedhur && styles.zgjedhur]}
            accessibilityRole="radio"
            accessibilityState={{ checked: zgjedhur }}
          >
            <Ikona emri={o.ikona} ngjyra={zgjedhur ? n.kryesorja : n.tekstiDyte} madhesia={18} />
            <Text style={[styles.teksti, zgjedhur && styles.tekstiZgjedhur]}>{o.teksti}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStilet = krijoStilet((n) => ({
  rreshti: {
    flexDirection: 'row',
    gap: hapesira.xs,
  },
  opsioni: {
    flex: 1,
    minHeight: prekjaMin + 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: hapesira.xxs,
    borderRadius: rrezja.mesatare,
    borderWidth: 1,
    borderColor: n.kufiri,
    backgroundColor: n.siperfaqja,
  },
  zgjedhur: { borderColor: n.kryesorja, backgroundColor: n.kryesorjaEButë },
  teksti: { fontFamily: fontet.mesatar, fontSize: 13, color: n.tekstiDyte },
  tekstiZgjedhur: { fontFamily: fontet.gjysmeITrashe, color: n.teksti },
}));
