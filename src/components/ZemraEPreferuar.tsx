import * as Haptics from 'expo-haptics';
import { Pressable } from 'react-native';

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

  return (
    <Pressable
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        ndrysho(serviceId);
      }}
      style={({ pressed }) => [styles.butoni, pressed && { opacity: 0.6 }]}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityState={{ selected: ePreferuar }}
      accessibilityLabel={ePreferuar ? `Hiq ${emri} nga të preferuarit` : `Shto ${emri} te të preferuarit`}
    >
      <Ikona emri={ePreferuar ? 'zemraPlote' : 'zemra'} ngjyra={ePreferuar ? n.theksi : n.tekstiDyte} madhesia={24} />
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
