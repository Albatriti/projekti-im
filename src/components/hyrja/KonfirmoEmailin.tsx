import { useState } from 'react';
import { View } from 'react-native';

import { FushaEKodit, GabimiIHyrjes, KokaEHyrjes } from '@/components/hyrja/PjesetEHyrjes';
import Butoni from '@/components/ui/Butoni';
import { useToast } from '@/components/ui/Toast';
import { gabimIKodit } from '@/lib/kontrolli';
import { dergoKodinEKonfirmimit, konfirmoEmailin } from '@/lib/sesioni';
import { useVeprim } from '@/lib/useVeprim';
import { krijoStilet } from '@/theme/Tema';
import { hapesira } from '@/theme/tokenat';

type Props = { email: string; kthehu: () => void; shfaqButonin: () => void };

// Hapi i fundit i llogarisë së re: kodi nga email-i. Kur pranohet, hyhet menjëherë dhe roja e mbyll ekranin.
export default function KonfirmoEmailin({ email, kthehu, shfaqButonin }: Props) {
  const styles = useStilet();
  const shfaqToast = useToast();
  const { duke, gabimi, vepro } = useVeprim();
  const [kodi, setKodi] = useState('');
  const [provoi, setProvoi] = useState(false);
  const gabimKodi = gabimIKodit(kodi);

  async function konfirmo() {
    setProvoi(true);
    if (gabimKodi) return;
    if (await vepro(() => konfirmoEmailin(email, kodi))) shfaqToast('Llogaria u krijua');
  }

  async function dergoPerseri() {
    if (!(await vepro(() => dergoKodinEKonfirmimit(email)))) return;
    setKodi('');
    setProvoi(false);
    shfaqToast('Kodi i ri u dërgua');
  }

  return (
    <>
      <KokaEHyrjes
        titulli="Kontrollo email-in"
        pershkrimi={`Shkruaj kodin që të dërguam te ${email}. Shiko edhe te mesazhet e padëshiruara (spam).`}
      />
      <View style={styles.forma}>
        <FushaEKodit kodi={kodi} ndrysho={setKodi} gabimi={provoi ? gabimKodi : null} onFocus={shfaqButonin} />
        <GabimiIHyrjes teksti={gabimi} />
        <Butoni teksti="Konfirmo dhe hyr" iPlote dukeNgarkuar={duke} onPress={konfirmo} />
        <Butoni teksti="Dërgo një kod të ri" varianti="tekst" iPlote joAktiv={duke} onPress={dergoPerseri} />
        <Butoni teksti="Ndrysho email-in" varianti="tekst" iPlote joAktiv={duke} onPress={kthehu} />
      </View>
    </>
  );
}

const useStilet = krijoStilet(() => ({ forma: { gap: hapesira.m } }));
