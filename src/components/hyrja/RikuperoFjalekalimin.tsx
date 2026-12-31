import { useState } from 'react';
import { View } from 'react-native';

import { FushaEKodit, GabimiIHyrjes, KokaEHyrjes } from '@/components/hyrja/PjesetEHyrjes';
import Butoni from '@/components/ui/Butoni';
import Fusha from '@/components/ui/Fusha';
import { useToast } from '@/components/ui/Toast';
import { FJALEKALIMI_MIN, gabimIEmailit, gabimIFjalekalimit, gabimIKodit } from '@/lib/kontrolli';
import { kerkoKodin, ndryshoFjalekalimin } from '@/lib/rikuperimi';
import { hyr } from '@/lib/sesioni';
import { useVeprim } from '@/lib/useVeprim';
import { krijoStilet } from '@/theme/Tema';
import { hapesira } from '@/theme/tokenat';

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
      <KokaEHyrjes
        titulli={hapi === 'emaili' ? 'Harrove fjalëkalimin?' : 'Kontrollo email-in'}
        pershkrimi={
          hapi === 'emaili'
            ? 'Shkruaj email-in e llogarisë dhe të dërgojmë një kod.'
            : `Nëse ${emailiPaster} ka llogari, kodi vjen për pak minuta. Shiko edhe te mesazhet e padëshiruara (spam).`
        }
      />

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
            <FushaEKodit kodi={kodi} ndrysho={setKodi} gabimi={provoi ? gabimKodi : null} onFocus={shfaqButonin} />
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

        <GabimiIHyrjes teksti={gabimi} />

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

const useStilet = krijoStilet(() => ({
  forma: { gap: hapesira.m },
  butoni: { marginTop: hapesira.xs },
}));
