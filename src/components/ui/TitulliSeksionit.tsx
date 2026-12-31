import { Pressable, Text, View } from 'react-native';

import { Ikona } from '@/components/Ikona';
import { krijoStilet, useTema } from '@/theme/Tema';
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
  const n = useTema().tema.ngjyrat;
  return (
    <View style={styles.rreshti}>
      <View style={styles.majtas}>
        {/* Shkëndija e vogël trëndafili: detaj dekorativ, nuk lexohet nga lexuesi i ekranit */}
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Ikona emri="shkendija" ngjyra={n.theksi} madhesia={14} />
        </View>
        <Text style={styles.titulli} accessibilityRole="header">
          {titulli}
        </Text>
      </View>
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
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: hapesira.xxl,
    marginBottom: hapesira.s,
  },
  majtas: { flexDirection: 'row', alignItems: 'center', gap: hapesira.xs, flexShrink: 1 },
  titulli: { ...tipografia.titulliSeksionit, color: n.teksti },
  veprimi: { fontFamily: fontet.gjysmeITrashe, fontSize: 14, color: n.kryesorja },
}));
