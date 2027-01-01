import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { krijoStilet, useTema } from '@/theme/Tema';
import { hapesira, ngjyratGoogle, prekjaMin, rrezja, tipografia } from '@/theme/tokenat';

type Props = { onPress: () => void; dukeNgarkuar: boolean; joAktiv: boolean };

// Butoni i Google me logon e vet, sipas rregullave të Google (logoja nuk ndryshon ngjyrë).
export default function ButoniGoogle({ onPress, dukeNgarkuar, joAktiv }: Props) {
  const styles = useStilet();
  const n = useTema().tema.ngjyrat;
  return (
    <View style={styles.mbajtesi}>
      <View style={styles.ndarja}>
        <View style={styles.vija} />
        <Text style={styles.ose}>ose</Text>
        <View style={styles.vija} />
      </View>
      <Pressable
        onPress={onPress}
        disabled={joAktiv || dukeNgarkuar}
        style={({ pressed }) => [styles.butoni, pressed && styles.shtypur, joAktiv && styles.joAktiv]}
        accessibilityRole="button"
        accessibilityLabel="Vazhdo me Google"
        accessibilityState={{ disabled: joAktiv || dukeNgarkuar, busy: dukeNgarkuar }}
      >
        {dukeNgarkuar ? <ActivityIndicator color={n.kryesorja} /> : <Logoja />}
        <Text style={styles.teksti}>Vazhdo me Google</Text>
      </Pressable>
    </View>
  );
}

function Logoja() {
  return (
    <Svg width={20} height={20} viewBox="0 0 48 48">
      <Path fill={ngjyratGoogle.kuqe} d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <Path fill={ngjyratGoogle.kaltër} d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <Path fill={ngjyratGoogle.verdhë} d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <Path fill={ngjyratGoogle.gjelbër} d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </Svg>
  );
}

const useStilet = krijoStilet((n) => ({
  mbajtesi: { gap: hapesira.m },
  ndarja: { flexDirection: 'row', alignItems: 'center', gap: hapesira.s },
  vija: { flex: 1, height: 1, backgroundColor: n.kufiri },
  ose: { ...tipografia.etiketa, color: n.tekstiZbehte },
  butoni: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: hapesira.s,
    minHeight: prekjaMin + 4,
    paddingHorizontal: hapesira.l,
    borderRadius: rrezja.mesatare,
    borderWidth: 1,
    borderColor: n.kufiri,
    backgroundColor: n.siperfaqja,
  },
  shtypur: { opacity: 0.7 },
  joAktiv: { opacity: 0.5 },
  teksti: { ...tipografia.butoni, color: n.teksti },
}));
