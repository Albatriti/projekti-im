import type { ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { initialWindowMetrics, useSafeAreaInsets } from 'react-native-safe-area-context';

import PaneliPoshte from '@/components/ui/PaneliPoshte';
import { useQasjaESallonit } from '@/lib/salloni/QasjaESallonit';
import { useTastiera } from '@/lib/salloni/useTastiera';
import { krijoStilet } from '@/theme/Tema';
import { hapesira, tipografia } from '@/theme/tokenat';

// Panel poshtë për sallonin. Fshihet vetë kur qasja po rikontrollohet: një Modal del
// mbi gjithçka, prandaj pa këtë të dhënat e klienteve do të mbeteshin mbi ekranin e mbuluar.
export default function PaneliSallonit({ dukshem, onMbyll, titulli, pershkrimi, children }: {
  dukshem: boolean;
  onMbyll: () => void;
  titulli: string;
  pershkrimi?: string;
  children: (mbyll: (pastaj?: () => void) => void) => ReactNode;
}) {
  const s = useStilet();
  const { qasja } = useQasjaESallonit();
  const tastiera = useTastiera();
  const { bottom } = useSafeAreaInsets();
  // PaneliPoshte e shton vetë zonën e sigurt. Nëse Android e ka futur tastierën në të, ajo pjesë nuk shtohet dy herë.
  const eShtuar = Math.max(0, bottom - (initialWindowMetrics?.insets.bottom ?? bottom));

  return (
    <PaneliPoshte dukshem={dukshem && qasja === 'pronari'} onMbyll={onMbyll}>
      {(mbyll) => (
        <>
          <ScrollView style={s.lista} contentContainerStyle={s.permbajtja} keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            <View>
              <Text style={s.titulli} accessibilityRole="header">{titulli}</Text>
              {!!pershkrimi && <Text style={s.pershkrimi}>{pershkrimi}</Text>}
            </View>
            {children(mbyll)}
          </ScrollView>
          <View style={{ height: Math.max(0, tastiera - eShtuar) }} />
        </>
      )}
    </PaneliPoshte>
  );
}

const useStilet = krijoStilet((n) => ({
  lista: { flexGrow: 0, flexShrink: 1 },
  permbajtja: { gap: hapesira.m, paddingBottom: hapesira.xs },
  titulli: { ...tipografia.titulliSeksionit, fontSize: 26, lineHeight: 32, color: n.teksti },
  pershkrimi: { ...tipografia.pershkrimi, color: n.tekstiDyte, marginTop: 2 },
}));
