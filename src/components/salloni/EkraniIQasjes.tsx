import type { ReactNode } from 'react';
import { ScrollView, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { krijoStilet } from '@/theme/Tema';
import { hapesira, tipografia } from '@/theme/tokenat';

export default function EkraniIQasjes({ pershkrimi, children }: {
  pershkrimi: string;
  children?: ReactNode;
}) {
  const stilet = useStilet();
  return (
    <SafeAreaView style={stilet.ekrani}>
      <ScrollView contentContainerStyle={stilet.permbajtja}>
        <Text accessibilityRole="header" style={stilet.titulli}>Menaxhimi i sallonit</Text>
        <Text accessibilityLiveRegion="polite" style={stilet.pershkrimi}>{pershkrimi}</Text>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

const useStilet = krijoStilet((n) => ({
  ekrani: { flex: 1, backgroundColor: n.sfondi },
  permbajtja: { flexGrow: 1, justifyContent: 'center', padding: hapesira.xl, gap: hapesira.m },
  titulli: { ...tipografia.titulliEkranit, color: n.teksti },
  pershkrimi: { ...tipografia.teksti, color: n.tekstiDyte },
}));
