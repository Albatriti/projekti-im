import { useNetworkState } from 'expo-network';
import { Text, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Ikona } from '@/components/Ikona';
import { krijoStilet, useTema } from '@/theme/Tema';
import { fontet, hapesira } from '@/theme/tokenat';

// Shirit i vogël lart kur telefoni s'ka internet. Zhduket vetë kur kthehet interneti.
// Shfaqet vetëm kur jemi të sigurt (false), jo kur statusi ende s'dihet (undefined).
export default function ShiritiPaInternet() {
  const styles = useStilet();
  const n = useTema().tema.ngjyrat;
  const insets = useSafeAreaInsets();
  const rrjeti = useNetworkState();
  const paInternet = rrjeti.isConnected === false || rrjeti.isInternetReachable === false;

  if (!paInternet) return null;
  return (
    <Animated.View
      entering={FadeInUp.duration(200)}
      exiting={FadeOutUp.duration(200)}
      style={[styles.shiriti, { paddingTop: insets.top + hapesira.xxs }]}
      pointerEvents="none"
      accessibilityLiveRegion="assertive"
      accessibilityLabel="Pa internet. Disa gjëra nuk ngarkohen derisa të lidhesh."
    >
      <View style={styles.rreshti}>
        <Ikona emri="x" ngjyra={n.mbiKryesoren} madhesia={14} />
        <Text style={styles.teksti}>Pa internet · disa gjëra nuk ngarkohen</Text>
      </View>
    </Animated.View>
  );
}

const useStilet = krijoStilet((n) => ({
  shiriti: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: n.teksti,
    paddingBottom: hapesira.xs,
  },
  rreshti: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: hapesira.xs },
  teksti: { fontFamily: fontet.gjysmeITrashe, fontSize: 13, color: n.sfondi },
}));
