import { Text, View } from 'react-native';

import { Ikona } from '@/components/Ikona';
import { Simboli } from '@/components/Logo';
import Fusha from '@/components/ui/Fusha';
import { krijoStilet, useTema } from '@/theme/Tema';
import { hapesira, rrezja, tipografia } from '@/theme/tokenat';

// Pjesët e përbashkëta të hyrjes, konfirmimit të email-it dhe rikuperimit të fjalëkalimit.

export function KokaEHyrjes({ titulli, pershkrimi }: { titulli: string; pershkrimi: string }) {
  const styles = useStilet();
  return (
    <View style={styles.koka}>
      <Simboli madhesia={56} />
      <Text style={styles.titulli} accessibilityRole="header">{titulli}</Text>
      <Text style={styles.pershkrimi}>{pershkrimi}</Text>
    </View>
  );
}

export function GabimiIHyrjes({ teksti }: { teksti: string | null }) {
  const styles = useStilet();
  const n = useTema().tema.ngjyrat;
  if (!teksti) return null;
  return (
    <View style={styles.gabimi} accessibilityLiveRegion="polite">
      <Ikona emri="x" ngjyra={n.gabim} madhesia={18} />
      <Text style={styles.gabimiTeksti}>{teksti}</Text>
    </View>
  );
}

type PropsEKodit = { kodi: string; ndrysho: (kodi: string) => void; gabimi: string | null; onFocus: () => void };

export function FushaEKodit({ kodi, ndrysho, gabimi, onFocus }: PropsEKodit) {
  return (
    <Fusha
      etiketa="Kodi nga email-i"
      ikona="emaili"
      placeholder="Vetëm shifrat"
      value={kodi}
      onChangeText={(t) => ndrysho(t.replace(/\D/g, ''))}
      keyboardType="number-pad"
      autoComplete="one-time-code"
      textContentType="oneTimeCode"
      onFocus={onFocus}
      gabimi={gabimi}
    />
  );
}

const useStilet = krijoStilet((n) => ({
  koka: { alignItems: 'center', gap: hapesira.xs },
  titulli: { ...tipografia.titulliEkranit, color: n.teksti, textAlign: 'center', marginTop: hapesira.s },
  pershkrimi: { ...tipografia.teksti, color: n.tekstiDyte, textAlign: 'center' },
  gabimi: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: hapesira.xs,
    padding: hapesira.s,
    borderRadius: rrezja.mesatare,
    backgroundColor: n.gabimSfondi,
  },
  gabimiTeksti: { flex: 1, ...tipografia.gabimi, color: n.gabim },
}));
