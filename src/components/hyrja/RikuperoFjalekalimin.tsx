import { useState } from 'react';
import { Text, View } from 'react-native';

import { Ikona } from '@/components/Ikona';
import { Simboli } from '@/components/Logo';
import Butoni from '@/components/ui/Butoni';
import Fusha from '@/components/ui/Fusha';
import { useToast } from '@/components/ui/Toast';
import { FJALEKALIMI_MIN, gabimIEmailit, gabimIFjalekalimit, gabimIKodit } from '@/lib/kontrolli';
import { kerkoKodin, ndryshoFjalekalimin } from '@/lib/rikuperimi';
import { hyr } from '@/lib/sesioni';
import { useVeprim } from '@/lib/useVeprim';
import { krijoStilet, useTema } from '@/theme/Tema';
import { hapesira, rrezja, tipografia } from '@/theme/tokenat';

type Props = {
  email: string;
  ndryshoEmailin: (email: string) => void;
  /** Kthehet te hyrja (edhe kur fjalëkalimi u ndryshua, por hyrja automatike dështoi). */
  kthehu: () => void;
  shfaqButonin: () => void;
};

// Dy hapa: email-i, pastaj kodi nga email-i bashkë me fjalëkalimin e ri.
// Kur hyrja del mirë, roja te _layout e mbyll ekranin vetë.
export default function RikuperoFjalekalimin({ email, ndryshoEmailin, kthehu, shfaqButonin }: Props) {
  const styles = useStilet();
  const n = useTema().tema.ngjyrat;
  const shfaqToast = useToast();
  const { duke, gabimi, vepro } = useVeprim();
  const [hapi, setHapi] = useState<'emaili' | 'kodi'>('emaili');
  const [kodi, setKodi] = useState('');
  const [iRi, setIRi] = useState('');
  const [provoi, setProvoi] = useState(false);

  const emailiPaster = email.trim();
  const gabimEmaili = gabimIEmailit(email);
  const gabimKodi = gabimIKodit(kodi);
  const gabimIRi = gabimIFjalekalimit(iRi, 'krijo');

  async function dergoKodin() {
    setProvoi(true);
    if (gabimEmaili) return;
    if (!(await vepro(() => kerkoKodin(emailiPaster)))) return;
    setProvoi(false);
    if (hapi === 'kodi') {
      setKodi('');
      shfaqToast('Kodi i ri u dërgua');
    }
    setHapi('kodi');
  }

  async function ruaj() {
    setProvoi(true);
    if (gabimKodi || gabimIRi) return;
    if (!(await vepro(() => ndryshoFjalekalimin(emailiPaster, kodi.trim(), iRi)))) return;
    try {
      await hyr(emailiPaster, iRi);
      shfaqToast('Fjalëkalimi u ndryshua');
    } catch {
      shfaqToast('Fjalëkalimi u ndryshua. Hyr me të.');
      kthehu();
    }
  }

  return (
    <>
      <View style={styles.koka}>
        <Simboli madhesia={56} />
        <Text style={styles.titulli} accessibilityRole="header">
          {hapi === 'emaili' ? 'Harrove fjalëkalimin?' : 'Kontrollo email-in'}
        </Text>
        <Text style={styles.nentitulli}>
          {hapi === 'emaili'
            ? 'Shkruaj email-in e llogarisë dhe të dërgojmë një kod.'
            : `Nëse ${emailiPaster} ka llogari, kodi vjen për pak minuta. Shiko edhe te mesazhet e padëshiruara (spam).`}
        </Text>
      </View>

      <View style={styles.forma}>
        {hapi === 'emaili' ? (
          <Fusha
            key="emaili"
            etiketa="Email-i"
            ikona="emaili"
            placeholder="emri@gmail.com"
            value={email}
            onChangeText={ndryshoEmailin}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            keyboardType="email-address"
            returnKeyType="send"
            onSubmitEditing={dergoKodin}
            onFocus={shfaqButonin}
            gabimi={provoi ? gabimEmaili : null}
          />
        ) : (
          <>
            <Fusha
              key="kodi"
              etiketa="Kodi nga email-i"
              ikona="emaili"
              placeholder="Vetëm shifrat"
              value={kodi}
              onChangeText={(t) => setKodi(t.replace(/\D/g, ''))}
              keyboardType="number-pad"
              autoComplete="one-time-code"
              textContentType="oneTimeCode"
              onFocus={shfaqButonin}
              gabimi={provoi ? gabimKodi : null}
            />
            <Fusha
              key="iRi"
              etiketa="Fjalëkalimi i ri"
              ikona="dryni"
              fjalekalim
              placeholder={`Të paktën ${FJALEKALIMI_MIN} shenja`}
              value={iRi}
              onChangeText={setIRi}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="new-password"
              textContentType="newPassword"
              returnKeyType="go"
              onSubmitEditing={ruaj}
              onFocus={shfaqButonin}
              gabimi={provoi ? gabimIRi : null}
            />
          </>
        )}

        {!!gabimi && (
          <View style={styles.gabimi} accessibilityLiveRegion="polite">
            <Ikona emri="x" ngjyra={n.gabim} madhesia={18} />
            <Text style={styles.gabimiTeksti}>{gabimi}</Text>
          </View>
        )}

        <Butoni
          teksti={hapi === 'emaili' ? 'Dërgo kodin' : 'Ruaj dhe hyr'}
          iPlote
          dukeNgarkuar={duke}
          onPress={hapi === 'emaili' ? dergoKodin : ruaj}
          style={styles.butoni}
        />
        {hapi === 'kodi' && (
          <Butoni teksti="Dërgo një kod të ri" varianti="tekst" iPlote joAktiv={duke} onPress={dergoKodin} />
        )}
        <Butoni teksti="Kthehu te hyrja" varianti="tekst" iPlote joAktiv={duke} onPress={kthehu} />
      </View>
    </>
  );
}

const useStilet = krijoStilet((n) => ({
  koka: { alignItems: 'center', gap: hapesira.xs },
  titulli: { ...tipografia.titulliEkranit, color: n.teksti, textAlign: 'center', marginTop: hapesira.s },
  nentitulli: { ...tipografia.teksti, color: n.tekstiDyte, textAlign: 'center' },
  forma: { gap: hapesira.m },
  gabimi: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: hapesira.xs,
    padding: hapesira.s,
    borderRadius: rrezja.mesatare,
    backgroundColor: n.gabimSfondi,
  },
  gabimiTeksti: { flex: 1, ...tipografia.gabimi, color: n.gabim },
  butoni: { marginTop: hapesira.xs },
}));
