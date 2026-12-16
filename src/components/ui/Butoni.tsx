import * as Haptics from 'expo-haptics';
import { ActivityIndicator, Pressable, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { Ikona, type EmriIkones } from '@/components/Ikona';
import Gradienti from '@/components/ui/Gradienti';
import { krijoStilet, useTema } from '@/theme/Tema';
import { hapesira, prekjaMin, rrezja, tipografia } from '@/theme/tokenat';

type Varianti = 'kryesor' | 'dytesor' | 'tekst' | 'rrezik';

type Props = {
  teksti: string;
  onPress: () => void;
  varianti?: Varianti;
  ikona?: EmriIkones;
  dukeNgarkuar?: boolean;
  joAktiv?: boolean;
  /** true: zë gjithë gjerësinë */
  iPlote?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// Butoni i aplikacionit. Kur shtypet zvogëlohet pak (150 ms) dhe jep një dridhje të lehtë.
export default function Butoni({
  teksti,
  onPress,
  varianti = 'kryesor',
  ikona,
  dukeNgarkuar,
  joAktiv,
  iPlote,
  style,
  accessibilityLabel,
}: Props) {
  const styles = useStilet();
  const n = useTema().tema.ngjyrat;
  const pakLevizje = useReducedMotion();
  const shkalla = useSharedValue(1);
  const stili = useAnimatedStyle(() => ({ transform: [{ scale: shkalla.value }] }));

  const ngjyraTekstit = varianti === 'kryesor' ? n.mbiKryesoren : varianti === 'rrezik' ? n.gabim : n.kryesorja;
  const ndalur = joAktiv || dukeNgarkuar;

  return (
    <AnimatedPressable
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        onPress();
      }}
      onPressIn={() => {
        if (!pakLevizje) shkalla.set(withTiming(0.97, { duration: 120 }));
      }}
      onPressOut={() => {
        shkalla.set(withTiming(1, { duration: 160 }));
      }}
      disabled={ndalur}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? teksti}
      accessibilityState={{ disabled: !!ndalur, busy: !!dukeNgarkuar }}
      style={[styles.baza, styles[varianti], iPlote && styles.iPlote, joAktiv && styles.joAktiv, stili, style]}
    >
      {varianti === 'kryesor' && <Gradienti rrezja={rrezja.mesatare + 2} diagonal={false} />}
      {dukeNgarkuar ? (
        <ActivityIndicator color={ngjyraTekstit} />
      ) : (
        <View style={styles.permbajtja}>
          {ikona && <Ikona emri={ikona} ngjyra={ngjyraTekstit} madhesia={18} />}
          <Text style={[styles.teksti, { color: ngjyraTekstit }]}>{teksti}</Text>
        </View>
      )}
    </AnimatedPressable>
  );
}

const useStilet = krijoStilet((n) => ({
  baza: {
    minHeight: prekjaMin + 4,
    paddingHorizontal: hapesira.xl,
    borderRadius: rrezja.mesatare + 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Shkëlqim i butë me ngjyrën e butonit (lavandë), që butoni kryesor të ftojë
  kryesor: {
    backgroundColor: n.kryesorja,
    shadowColor: n.kryesorja,
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  dytesor: { backgroundColor: n.siperfaqja, borderWidth: 1, borderColor: n.kufiri },
  tekst: { backgroundColor: 'transparent', paddingHorizontal: hapesira.s },
  rrezik: { backgroundColor: n.gabimSfondi },
  iPlote: { alignSelf: 'stretch' },
  joAktiv: { opacity: 0.45 },
  permbajtja: { flexDirection: 'row', alignItems: 'center', gap: hapesira.xs },
  teksti: { ...tipografia.butoni },
}));
