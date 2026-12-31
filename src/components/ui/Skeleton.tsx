import { useEffect } from 'react';
import { View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { krijoStilet } from '@/theme/Tema';
import { hapesira, rrezja } from '@/theme/tokenat';

// Formë gri që pulson gjatë ngarkimit. Me "Zvogëlo lëvizjet" mbetet e palëvizshme.
export function Skeleton({
  gjeresia = '100%',
  lartesia = 16,
  rrezja: r = rrezja.e_vogel,
  style,
}: {
  gjeresia?: DimensionValue;
  lartesia?: DimensionValue;
  rrezja?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const styles = useStilet();
  const pakLevizje = useReducedMotion();
  const dukja = useSharedValue(1);

  useEffect(() => {
    if (pakLevizje) return;
    dukja.set(withRepeat(withTiming(0.45, { duration: 800 }), -1, true));
    return () => cancelAnimation(dukja);
  }, [pakLevizje, dukja]);

  const stili = useAnimatedStyle(() => ({ opacity: dukja.value }));
  return (
    <Animated.View
      style={[styles.forma, { width: gjeresia, height: lartesia, borderRadius: r }, stili, style]}
      accessible={false}
    />
  );
}

/** Një rresht shërbimi bosh: ikona, dy rreshta teksti dhe çmimi. */
export function SkeletonRreshti() {
  const styles = useStilet();
  return (
    <View style={styles.rreshti}>
      <Skeleton gjeresia={44} lartesia={44} rrezja={14} />
      <View style={styles.mesi}>
        <Skeleton gjeresia="70%" lartesia={15} />
        <Skeleton gjeresia="35%" lartesia={12} />
      </View>
      <Skeleton gjeresia={40} lartesia={16} />
    </View>
  );
}

/** Disa rreshta shërbimesh bosh, me etiketë për lexuesin e ekranit. */
export function SkeletonLista({ sa = 5 }: { sa?: number }) {
  return (
    <View accessible accessibilityLabel="Duke u ngarkuar" accessibilityRole="progressbar">
      {Array.from({ length: sa }, (_, i) => (
        <SkeletonRreshti key={i} />
      ))}
    </View>
  );
}

/** Një kartë termini bosh. */
export function SkeletonKarta() {
  const styles = useStilet();
  return (
    <View style={styles.karta}>
      <Skeleton gjeresia={60} lartesia={72} rrezja={rrezja.e_madhe} />
      <View style={styles.mesi}>
        <Skeleton gjeresia="65%" lartesia={16} />
        <Skeleton gjeresia="45%" lartesia={12} />
        <Skeleton gjeresia={90} lartesia={20} rrezja={rrezja.plote} />
      </View>
    </View>
  );
}

const useStilet = krijoStilet((n) => ({
  forma: { backgroundColor: n.siperfaqjaENgritur },
  rreshti: { flexDirection: 'row', alignItems: 'center', gap: hapesira.s, paddingVertical: hapesira.s, paddingHorizontal: hapesira.xxs },
  mesi: { flex: 1, gap: hapesira.xs },
  karta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: hapesira.m,
    padding: hapesira.s,
    marginBottom: hapesira.s,
    borderRadius: rrezja.shume_e_madhe,
    backgroundColor: n.siperfaqja,
    borderWidth: 1,
    borderColor: n.kufiri,
  },
}));
