import { Text, View } from 'react-native';

import { Ikona } from '@/components/Ikona';
import Butoni from '@/components/ui/Butoni';
import { krijoStilet, useTema } from '@/theme/Tema';
import { hapesira, tipografia } from '@/theme/tokenat';

// Kur diçka nuk ngarkohet: çfarë ndodhi (në shqip) dhe butoni "Provo përsëri".
export default function GjendjaEGabimit({
  titulli,
  gabimi,
  onProvo,
}: {
  titulli: string;
  gabimi: string;
  onProvo: () => void;
}) {
  const styles = useStilet();
  const n = useTema().tema.ngjyrat;
  return (
    <View style={styles.mbajtesi} accessibilityLiveRegion="polite">
      <View style={styles.rrethi}>
        <Ikona emri="x" ngjyra={n.gabim} madhesia={24} />
      </View>
      <Text style={styles.titulli}>{titulli}</Text>
      <Text style={styles.teksti}>{gabimi}</Text>
      <Butoni teksti="Provo përsëri" varianti="dytesor" onPress={onProvo} style={styles.butoni} />
    </View>
  );
}

const useStilet = krijoStilet((n) => ({
  mbajtesi: { alignItems: 'center', gap: hapesira.xs, marginTop: hapesira.xl, paddingHorizontal: hapesira.m },
  rrethi: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: n.gabimSfondi,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: hapesira.xs,
  },
  titulli: { ...tipografia.emriSherbimit, color: n.teksti, textAlign: 'center' },
  teksti: { ...tipografia.pershkrimi, color: n.tekstiDyte, textAlign: 'center' },
  butoni: { marginTop: hapesira.s },
}));
