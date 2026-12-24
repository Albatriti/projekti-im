import { useEffect, useState, type ReactNode } from 'react';
import { Keyboard, ScrollView, Text, View } from 'react-native';

import PaneliPoshte from '@/components/ui/PaneliPoshte';
import { useQasjaESallonit } from '@/lib/salloni/QasjaESallonit';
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
  const [tastiera, setTastiera] = useState(0);

  useEffect(() => {
    const hapet = Keyboard.addListener('keyboardDidShow', (e) => setTastiera(e.endCoordinates.height));
    const mbyllet = Keyboard.addListener('keyboardDidHide', () => setTastiera(0));
    return () => { hapet.remove(); mbyllet.remove(); };
  }, []);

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
          <View style={{ height: tastiera }} />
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
