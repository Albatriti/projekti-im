import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import Butoni from '@/components/ui/Butoni';
import Fusha from '@/components/ui/Fusha';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { merrProfilin, ruajProfilin } from '@/data/api';
import { neShqip } from '@/lib/gabimet';
import { gabimIEmrit, gabimITelefonit } from '@/lib/kontrolli';
import { krijoStilet } from '@/theme/Tema';
import { hapesira, rrezja, tipografia } from '@/theme/tokenat';

// Emri dhe telefoni i klientes (tabela profiles). Salloni do t'i përdorë për ta njohur kush ka rezervuar.
export default function TeDhenatEMia({ perdoruesiId, onEmri }: {
  perdoruesiId: string;
  /** Emri i ruajtur, që koka e profilit ta shfaqë. */
  onEmri: (emri: string) => void;
}) {
  const styles = useStilet();
  const shfaqToast = useToast();
  const [emri, setEmri] = useState('');
  const [telefoni, setTelefoni] = useState('');
  const [dukeLexuar, setDukeLexuar] = useState(true);
  const [dukeRuajtur, setDukeRuajtur] = useState(false);
  const [provoi, setProvoi] = useState(false);
  const [gabimi, setGabimi] = useState<string | null>(null);

  useEffect(() => {
    merrProfilin()
      .then((p) => {
        setEmri(p?.emri ?? '');
        onEmri(p?.emri ?? '');
        setTelefoni(p?.telefoni ?? '');
      })
      .catch((e) => setGabimi(neShqip(e)))
      .finally(() => setDukeLexuar(false));
  }, [onEmri]);

  const gabimEmri = gabimIEmrit(emri);
  const gabimTelefoni = gabimITelefonit(telefoni);

  async function ruaj() {
    setProvoi(true);
    setGabimi(null);
    if (gabimEmri || gabimTelefoni) return;
    setDukeRuajtur(true);
    try {
      await ruajProfilin(perdoruesiId, { emri: emri.trim(), telefoni: telefoni.trim() || null });
      onEmri(emri.trim());
      setProvoi(false);
      shfaqToast('Të dhënat u ruajtën');
    } catch (e) {
      setGabimi(neShqip(e));
    } finally {
      setDukeRuajtur(false);
    }
  }

  if (dukeLexuar) {
    return (
      <View style={styles.karta} accessible accessibilityLabel="Duke u ngarkuar">
        <Skeleton gjeresia="30%" lartesia={12} />
        <Skeleton lartesia={52} rrezja={rrezja.mesatare} />
        <Skeleton gjeresia="30%" lartesia={12} />
        <Skeleton lartesia={52} rrezja={rrezja.mesatare} />
      </View>
    );
  }

  return (
    <View style={styles.karta}>
      <Fusha
        etiketa="Emri"
        ikona="perdoruesi"
        placeholder="P.sh. Arta Krasniqi"
        value={emri}
        onChangeText={setEmri}
        autoComplete="name"
        textContentType="name"
        autoCapitalize="words"
        returnKeyType="next"
        gabimi={provoi ? gabimEmri : null}
      />
      <Fusha
        etiketa="Telefoni (opsional)"
        ikona="telefoni"
        placeholder="+383 44 123 456"
        value={telefoni}
        onChangeText={setTelefoni}
        autoComplete="tel"
        textContentType="telephoneNumber"
        keyboardType="phone-pad"
        returnKeyType="done"
        onSubmitEditing={ruaj}
        gabimi={provoi ? gabimTelefoni : null}
        ndihma="Salloni të telefonon vetëm kur duhet të ndryshojë një termin."
      />
      {gabimi && <Text style={styles.gabimi}>{gabimi}</Text>}
      <Butoni teksti="Ruaj të dhënat" varianti="dytesor" iPlote dukeNgarkuar={dukeRuajtur} onPress={ruaj} />
    </View>
  );
}

const useStilet = krijoStilet((n) => ({
  karta: {
    gap: hapesira.m,
    padding: hapesira.m,
    borderRadius: rrezja.shume_e_madhe,
    backgroundColor: n.siperfaqja,
    borderWidth: 1,
    borderColor: n.kufiri,
  },
  gabimi: { ...tipografia.gabimi, color: n.gabim },
}));
