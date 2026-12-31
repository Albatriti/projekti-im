import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { Ikona, type EmriIkones } from '@/components/Ikona';
import { krijoStilet, useTema } from '@/theme/Tema';
import { hapesira, tipografia } from '@/theme/tokenat';

// Kur një listë është bosh: ikonë, titull, shpjegim dhe (opsionale) një veprim.
export default function GjendjaBosh({ ikona, titulli, teksti, children }: {
  ikona: EmriIkones;
  titulli: string;
  teksti: string;
  children?: ReactNode;
}) {
  const styles = useStilet();
  const n = useTema().tema.ngjyrat;
  return (
    <View style={styles.mbajtesi}>
      <View style={styles.rrethi}>
        <Ikona emri={ikona} ngjyra={n.kryesorja} madhesia={28} />
      </View>
      <Text style={styles.titulli} accessibilityRole="header">{titulli}</Text>
      <Text style={styles.teksti}>{teksti}</Text>
      {children && <View style={styles.veprimi}>{children}</View>}
    </View>
  );
}

const useStilet = krijoStilet((n) => ({
  mbajtesi: { alignItems: 'center', marginTop: hapesira.xxl, gap: hapesira.xs, paddingHorizontal: hapesira.m },
  rrethi: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: n.kryesorjaEButë,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: hapesira.xs,
  },
  titulli: { ...tipografia.titulliSeksionit, color: n.teksti, textAlign: 'center' },
  teksti: { ...tipografia.teksti, color: n.tekstiDyte, textAlign: 'center' },
  veprimi: { marginTop: hapesira.m },
}));
