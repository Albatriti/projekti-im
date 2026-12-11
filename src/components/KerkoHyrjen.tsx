import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Ikona, type EmriIkones } from '@/components/Ikona';
import { ngjyrat } from '@/constants/ngjyrat';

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
  return (
    <View style={styles.qendra}>
      <View style={styles.rrethi}>
        <Ikona emri={ikona} ngjyra={ngjyrat.vjollceEHapur} madhesia={30} />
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

const styles = StyleSheet.create({
  qendra: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 10 },
  rrethi: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(196,181,253,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  titulli: { fontSize: 20, fontWeight: '700', color: ngjyrat.teksti, textAlign: 'center' },
  teksti: { fontSize: 15, color: ngjyrat.tekstiDyte, textAlign: 'center', lineHeight: 21 },
  butoni: {
    marginTop: 10,
    backgroundColor: ngjyrat.vjollce,
    borderRadius: 14,
    paddingVertical: 13,
    paddingHorizontal: 28,
  },
  butoniTeksti: { color: ngjyrat.mbiVjollce, fontSize: 16, fontWeight: '700' },
});
