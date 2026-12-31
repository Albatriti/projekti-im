import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { Ikona, type EmriIkones } from '@/components/Ikona';
import Butoni from '@/components/ui/Butoni';
import { krijoStilet, useTema } from '@/theme/Tema';
import { fontet, hapesira } from '@/theme/tokenat';

// Kur vizitori pa llogari hap Terminet ose Profilin: shpjegim i shkurtër dhe butoni "Hyr".
export default function KerkoHyrjen({
  ikona,
  titulli,
  teksti,
}: {
  ikona: EmriIkones;
  titulli: string;
  teksti: string;
}) {
  const styles = useStilet();
  const { tema } = useTema();
  const n = tema.ngjyrat;
  return (
    <View style={styles.qendra}>
      <View style={styles.rrethi}>
        <Ikona emri={ikona} ngjyra={n.kryesorja} madhesia={28} />
      </View>
      <Text style={styles.titulli}>{titulli}</Text>
      <Text style={styles.teksti}>{teksti}</Text>
      <Butoni teksti="Hyr ose krijo llogari" onPress={() => router.push('/hyrja')} style={styles.butoni} />
    </View>
  );
}

const useStilet = krijoStilet((n) => ({
  qendra: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: hapesira.xxl, gap: hapesira.s },
  rrethi: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: n.kryesorjaEButë,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: hapesira.xs,
  },
  titulli: { fontSize: 20, fontFamily: fontet.iTrashe, color: n.teksti, textAlign: 'center' },
  teksti: { fontFamily: fontet.normal, fontSize: 15, color: n.tekstiDyte, textAlign: 'center', lineHeight: 21 },
  butoni: { marginTop: hapesira.s },
}));
