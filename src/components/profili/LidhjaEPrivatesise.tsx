import * as WebBrowser from 'expo-web-browser';
import { Alert, Pressable, Text } from 'react-native';

import { aplikacioni } from '@/constants/salloni';
import { krijoStilet } from '@/theme/Tema';
import { prekjaMin, tipografia } from '@/theme/tokenat';

// Lidhja drejt faqes publike të privatësisë. Google Play e kërkon brenda aplikacionit.
export default function LidhjaEPrivatesise() {
  const styles = useStilet();
  const linku = aplikacioni.linkuIPrivatesise;
  if (!linku) return null;
  return (
    <Pressable
      onPress={() => WebBrowser.openBrowserAsync(linku).catch(() => Alert.alert('Faqja nuk u hap', linku))}
      style={styles.prekja}
      accessibilityRole="link"
    >
      <Text style={styles.teksti}>Politika e privatësisë</Text>
    </Pressable>
  );
}

const useStilet = krijoStilet((n) => ({
  prekja: { minHeight: prekjaMin, alignItems: 'center', justifyContent: 'center' },
  teksti: { ...tipografia.etiketa, color: n.kryesorja, textDecorationLine: 'underline' },
}));
