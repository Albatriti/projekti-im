import { Link } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { Ikona, type EmriIkones } from '@/components/Ikona';
import { krijoStilet, useTema } from '@/theme/Tema';
import { fontet } from '@/theme/tokenat';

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
        <Ikona emri={ikona} ngjyra={n.kryesorja} madhesia={30} />
      </View>
      <Text style={styles.titulli}>{titulli}</Text>
      <Text style={styles.teksti}>{teksti}</Text>
      <Link href="/hyrja" asChild>
        <Pressable style={styles.butoni} accessibilityRole="button">
          <Text style={styles.butoniTeksti}>Hyr ose krijo llogari</Text>
        </Pressable>
      </Link>
    </View>
  );
}

const useStilet = krijoStilet((n) => ({
  qendra: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 10 },
  rrethi: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: n.kryesorjaEButë,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  titulli: { fontSize: 20, fontFamily: fontet.iTrashe, color: n.teksti, textAlign: 'center' },
  teksti: { fontFamily: fontet.normal, fontSize: 15, color: n.tekstiDyte, textAlign: 'center', lineHeight: 21 },
  butoni: {
    marginTop: 10,
    backgroundColor: n.kryesorja,
    borderRadius: 14,
    paddingVertical: 13,
    paddingHorizontal: 28,
  },
  butoniTeksti: { color: n.mbiKryesoren, fontSize: 16, fontFamily: fontet.iTrashe },
}));
