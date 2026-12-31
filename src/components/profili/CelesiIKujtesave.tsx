import { useInformacioninPublik } from '@/lib/InformacioniPublik';
import { useEffect, useState } from 'react';
import { Alert, Linking, Switch, Text, View } from 'react-native';

import { Ikona } from '@/components/Ikona';
import { useToast } from '@/components/ui/Toast';
import { merrTerminetEMia } from '@/data/api';
import { fikKujtesat, kujtesatJaneNdezur, ndizKujtesat, sinkronizoKujtesat } from '@/lib/kujtesat';
import { krijoStilet, useTema } from '@/theme/Tema';
import { fontet, hapesira, rrezja, tipografia } from '@/theme/tokenat';

// Çelësi "Më kujto para terminit". Leja e telefonit kërkohet vetëm kur klientja e ndez.
export default function CelesiIKujtesave() {
  const styles = useStilet();
  const { emri: emriSallonit } = useInformacioninPublik();
  const n = useTema().tema.ngjyrat;
  const shfaqToast = useToast();
  const [ndezur, setNdezur] = useState(false);
  const [duke, setDuke] = useState(false);

  useEffect(() => {
    kujtesatJaneNdezur().then(setNdezur);
  }, []);

  async function ndrysho(vlera: boolean) {
    setDuke(true);
    try {
      if (vlera) {
        const lejuar = await ndizKujtesat();
        if (!lejuar) {
          Alert.alert(
            'Njoftimet janë të fikura',
            'Për kujtesat duhet leja e njoftimeve. Mund ta japësh te cilësimet e telefonit.',
            [
              { text: 'Jo tani', style: 'cancel' },
              { text: 'Hap cilësimet', onPress: () => Linking.openSettings() },
            ],
          );
          return;
        }
        setNdezur(true);
        // Planifikon menjëherë kujtesat për terminet që ke tashmë
        sinkronizoKujtesat(await merrTerminetEMia(), emriSallonit);
        shfaqToast('Kujtesat u ndezën');
      } else {
        await fikKujtesat();
        setNdezur(false);
        shfaqToast('Kujtesat u fikën', 'info');
      }
    } catch (e) {
      // Gabimi tregohet në ekran (jo vetëm në konsolë), që klientja ta dijë pse s'u ndez.
      console.warn('Kujtesat:', e);
      const teksti = e instanceof Error ? e.message : String(e);
      Alert.alert('Kujtesat nuk u ndezën', `Telefoni ktheu këtë gabim:\n\n${teksti}`);
    } finally {
      setDuke(false);
    }
  }

  return (
    <View style={styles.karta}>
      <View style={styles.ikona}>
        <Ikona emri="zilja" ngjyra={n.kryesorja} madhesia={18} />
      </View>
      <View style={styles.mesi}>
        <Text style={styles.titulli}>Më kujto para terminit</Text>
        <Text style={styles.teksti}>Një ditë para; ose dy orë para, kur termini është brenda ditës.</Text>
      </View>
      <Switch
        value={ndezur}
        onValueChange={ndrysho}
        disabled={duke}
        trackColor={{ false: n.kufiri, true: n.kryesorja }}
        thumbColor={n.siperfaqjaENgritur}
        accessibilityLabel="Më kujto para terminit"
      />
    </View>
  );
}

const useStilet = krijoStilet((n) => ({
  karta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: hapesira.s,
    padding: hapesira.m,
    borderRadius: rrezja.shume_e_madhe,
    backgroundColor: n.siperfaqja,
    borderWidth: 1,
    borderColor: n.kufiri,
  },
  ikona: {
    width: 44,
    height: 44,
    borderRadius: rrezja.mesatare,
    backgroundColor: n.kryesorjaEButë,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mesi: { flex: 1, gap: hapesira.xxs },
  titulli: { fontFamily: fontet.gjysmeITrashe, fontSize: 15, color: n.teksti },
  teksti: { ...tipografia.etiketa, color: n.tekstiDyte },
}));
