import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { LogoMeEmer } from '@/components/Logo';
import { useTema } from '@/theme/Tema';

// Hyrja e butë pas splash-it: logoja shfaqet (fade + scale i lehtë), pastaj shtresa zhduket
// dhe zbulon ekranin, i cili është ngarkuar ndërkohë poshtë. Nuk shton pritje: aplikacioni
// është gati nën të, dhe prekjet kalojnë (pointerEvents="none").
// Me "Reduce Motion" të ndezur në telefon nuk shfaqet fare.

const SHFAQJA = 320; // ms
const QENDRIMI = 220;
const ZHDUKJA = 260;

let uShfaq = false; // vetëm një herë, kur hapet aplikacioni

export default function HyrjaEAnimuar() {
  const pakLevizje = useReducedMotion();
  const n = useTema().tema.ngjyrat;
  const [duket, setDuket] = useState(!uShfaq && !pakLevizje);

  const logoja = useSharedValue(0);
  const shtresa = useSharedValue(1);

  useEffect(() => {
    if (!duket) return;
    uShfaq = true;
    const leht = Easing.out(Easing.cubic);
    logoja.value = withTiming(1, { duration: SHFAQJA, easing: leht });
    shtresa.value = withDelay(SHFAQJA + QENDRIMI, withTiming(0, { duration: ZHDUKJA, easing: leht }));
    const t = setTimeout(() => setDuket(false), SHFAQJA + QENDRIMI + ZHDUKJA + 40);
    return () => clearTimeout(t);
  }, [duket, logoja, shtresa]);

  const stiliLogos = useAnimatedStyle(() => ({
    opacity: logoja.value,
    transform: [{ scale: 0.92 + 0.08 * logoja.value }],
  }));
  const stiliShtreses = useAnimatedStyle(() => ({ opacity: shtresa.value }));

  if (!duket) return null;

  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, styles.qendra, { backgroundColor: n.sfondi }, stiliShtreses]}
    >
      <Animated.View style={stiliLogos}>
        <LogoMeEmer madhesia={72} />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  qendra: { alignItems: 'center', justifyContent: 'center' },
});
