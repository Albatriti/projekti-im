import { Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { krijoStilet, useTema } from '@/theme/Tema';
import { hapesira, prekjaMin } from '@/theme/tokenat';

const PESE = [1, 2, 3, 4, 5];
const FORMA = 'M12 2.6l2.9 5.9 6.5 .95-4.7 4.6 1.1 6.45L12 17.45 6.2 20.5l1.1-6.45-4.7-4.6 6.5-.95z';

// I vizatuar këtu, sepse në Android ikona "star" del bosh edhe kur duhet e mbushur:
// ylli i plotë duhet të dallohet edhe pa ngjyrë.
function Ylli({ plot, madhesia }: { plot: boolean; madhesia: number }) {
  const n = useTema().tema.ngjyrat;
  return (
    <Svg width={madhesia} height={madhesia} viewBox="0 0 24 24">
      <Path d={FORMA} fill={plot ? n.pritje : 'none'} stroke={plot ? n.pritje : n.tekstiZbehte} strokeWidth={1.6} strokeLinejoin="round" />
    </Svg>
  );
}

/** Yjet e një vlerësimi, vetëm për t'u parë. */
export function Yjet({ sa }: { sa: number }) {
  const styles = useStilet();
  return (
    <View style={styles.rreshti} accessible accessibilityLabel={`${sa} nga 5 yje`}>
      {PESE.map((i) => (
        <Ylli key={i} plot={i <= Math.round(sa)} madhesia={18} />
      ))}
    </View>
  );
}

/** Yjet që shtypen. 0 = ende pa zgjedhur. */
export function ZgjidhYjet({ sa, onZgjidh, ndalur }: { sa: number; onZgjidh: (sa: number) => void; ndalur?: boolean }) {
  const styles = useStilet();
  return (
    <View style={styles.zgjedhja} accessibilityRole="radiogroup">
      {PESE.map((i) => (
        <Pressable
          key={i}
          onPress={() => onZgjidh(i)}
          disabled={ndalur}
          style={styles.ylli}
          accessibilityRole="radio"
          accessibilityState={{ selected: i === sa, disabled: ndalur }}
          accessibilityLabel={i === 1 ? '1 yll' : `${i} yje`}
        >
          <Ylli plot={i <= sa} madhesia={40} />
        </Pressable>
      ))}
    </View>
  );
}

const useStilet = krijoStilet(() => ({
  rreshti: { flexDirection: 'row' },
  zgjedhja: { flexDirection: 'row', justifyContent: 'center', gap: hapesira.xxs },
  ylli: { minWidth: prekjaMin, minHeight: prekjaMin, alignItems: 'center', justifyContent: 'center' },
}));
