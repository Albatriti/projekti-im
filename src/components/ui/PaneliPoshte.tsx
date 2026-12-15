import { useEffect, type ReactNode } from 'react';
import { Modal, Pressable, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { krijoStilet } from '@/theme/Tema';
import { hapesira } from '@/theme/tokenat';

const HAPJA_MS = 260;
const MBYLLJA_MS = 200;

// Panel që del nga poshtë (bottom sheet), me Modal + Reanimated: punon në Expo Go pa librari shtesë.
// Mbyllet me prekje jashtë tij ose me butonin "mbrapa" të Android-it.
// `children` merr funksionin `mbyll`, që butonat brenda panelit ta mbyllin me animacion.
export default function PaneliPoshte({
  dukshem,
  onMbyll,
  children,
}: {
  dukshem: boolean;
  onMbyll: () => void;
  children: (mbyll: (pastaj?: () => void) => void) => ReactNode;
}) {
  const styles = useStilet();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const pakLevizje = useReducedMotion();
  const y = useSharedValue(height);
  const erresimi = useSharedValue(0);

  useEffect(() => {
    if (!dukshem) return;
    const kohezgjatja = pakLevizje ? 0 : HAPJA_MS;
    y.set(withTiming(0, { duration: kohezgjatja, easing: Easing.out(Easing.cubic) }));
    erresimi.set(withTiming(1, { duration: kohezgjatja }));
  }, [dukshem, pakLevizje, y, erresimi]);

  function mbyll(pastaj?: () => void) {
    const kohezgjatja = pakLevizje ? 0 : MBYLLJA_MS;
    y.set(withTiming(height, { duration: kohezgjatja, easing: Easing.in(Easing.cubic) }));
    erresimi.set(withTiming(0, { duration: kohezgjatja }));
    setTimeout(() => {
      onMbyll();
      pastaj?.();
    }, kohezgjatja);
  }

  const stiliPanelit = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  const stiliSfondit = useAnimatedStyle(() => ({ opacity: erresimi.value }));

  return (
    <Modal
      visible={dukshem}
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={() => mbyll()}
    >
      <View style={styles.mbajtesi}>
        <Animated.View style={[styles.sfondi, stiliSfondit]}>
          <Pressable style={styles.mbushe} onPress={() => mbyll()} accessibilityLabel="Mbyll panelin" />
        </Animated.View>
        <Animated.View
          style={[styles.paneli, { paddingBottom: insets.bottom + hapesira.l }, stiliPanelit]}
          accessibilityViewIsModal
        >
          <View style={styles.doreza} />
          {children(mbyll)}
        </Animated.View>
      </View>
    </Modal>
  );
}

const useStilet = krijoStilet((n) => ({
  mbajtesi: { flex: 1, justifyContent: 'flex-end' },
  sfondi: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: n.erresimiIFotos },
  mbushe: { flex: 1 },
  paneli: {
    backgroundColor: n.siperfaqja,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: hapesira.l,
    paddingTop: hapesira.s,
    maxHeight: '90%',
  },
  doreza: {
    alignSelf: 'center',
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: n.kufiri,
    marginBottom: hapesira.m,
  },
}));
