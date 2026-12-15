import { Pressable, Text, View } from 'react-native';

import { krijoStilet } from '@/theme/Tema';
import { fontet, hapesira, tipografia } from '@/theme/tokenat';

// Titulli i një seksioni (serif), me një veprim opsional djathtas, p.sh. "Shiko të gjitha".
export default function TitulliSeksionit({
  titulli,
  veprimi,
  onVeprimi,
}: {
  titulli: string;
  veprimi?: string;
  onVeprimi?: () => void;
}) {
  const styles = useStilet();
  return (
    <View style={styles.rreshti}>
      <Text style={styles.titulli} accessibilityRole="header">
        {titulli}
      </Text>
      {veprimi && onVeprimi && (
        <Pressable onPress={onVeprimi} hitSlop={12} accessibilityRole="button">
          <Text style={styles.veprimi}>{veprimi}</Text>
        </Pressable>
      )}
    </View>
  );
}

const useStilet = krijoStilet((n) => ({
  rreshti: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: hapesira.xxl,
    marginBottom: hapesira.s,
  },
  titulli: { ...tipografia.titulliSeksionit, color: n.teksti },
  veprimi: { fontFamily: fontet.gjysmeITrashe, fontSize: 14, color: n.kryesorja },
}));
