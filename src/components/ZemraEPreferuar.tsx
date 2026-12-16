import * as Haptics from 'expo-haptics';
import { Pressable } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
} from 'react-native-reanimated';

import { Ikona } from '@/components/Ikona';
import { useTePreferuarit } from '@/lib/tePreferuarit';
import { krijoStilet, useTema } from '@/theme/Tema';
import { prekjaMin } from '@/theme/tokenat';

// Butoni me zemër: shton ose heq një shërbim nga të preferuarit.
export default function ZemraEPreferuar({ serviceId, emri }: { serviceId: number; emri: string }) {
  const styles = useStilet();
  const n = useTema().tema.ngjyrat;
  const { ids, ndrysho } = useTePreferuarit();
  const ePreferuar = ids.has(serviceId);
  // Zemra "rreh" një herë kur shtohet te të preferuarit (pa lëvizje nëse telefoni i ka fikur animacionet)
  const shkalla = useSharedValue(1);
  const paLevizje = useReducedMotion();
  const stiliZemres = useAnimatedStyle(() => ({ transform: [{ scale: shkalla.get() }] }));

  return (
    <Pressable
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        if (!ePreferuar && !paLevizje) {
          shkalla.set(withSequence(withSpring(1.35, { damping: 6, stiffness: 400 }), withSpring(1, { damping: 10 })));
        }
        ndrysho(serviceId);
      }}
      style={({ pressed }) => [styles.butoni, pressed && { opacity: 0.6 }]}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityState={{ selected: ePreferuar }}
      accessibilityLabel={ePreferuar ? `Hiq ${emri} nga të preferuarit` : `Shto ${emri} te të preferuarit`}
    >
      <Animated.View style={stiliZemres}>
        <Ikona emri={ePreferuar ? 'zemraPlote' : 'zemra'} ngjyra={ePreferuar ? n.theksi : n.tekstiDyte} madhesia={24} />
      </Animated.View>
    </Pressable>
  );
}

const useStilet = krijoStilet((n) => ({
  butoni: {
    width: prekjaMin,
    height: prekjaMin,
    borderRadius: prekjaMin / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: n.siperfaqja,
    borderWidth: 1,
    borderColor: n.kufiri,
  },
}));
