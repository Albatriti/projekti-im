import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GabimiIHyrjes } from '@/components/hyrja/PjesetEHyrjes';
import Butoni from '@/components/ui/Butoni';
import Fusha from '@/components/ui/Fusha';
import { useToast } from '@/components/ui/Toast';
import { ZgjidhYjet } from '@/components/vleresimet/Yjet';
import { hiqVleresimin, KOMENTI_MAX, merrVleresimetEMia, vleresoTerminin } from '@/data/vleresimet';
import { useFushaMbiTastiere } from '@/lib/useFushaMbiTastiere';
import { useVeprim } from '@/lib/useVeprim';
import { krijoStilet } from '@/theme/Tema';
import { hapesira, tipografia } from '@/theme/tokenat';

const FJALET = ['Prek yjet për të vlerësuar', 'Shumë keq', 'Jo mirë', 'Mirë', 'Shumë mirë', 'E mrekullueshme'];

// Vlerësimi i një termini të kryer. Nëse ekziston, plotësohet dhe mund të ndryshohet ose të hiqet.
export default function Vlereso() {
  const styles = useStilet();
  const { id, emri } = useLocalSearchParams<{ id: string; emri?: string }>();
  const termini = Number(id);
  const shfaqToast = useToast();
  const { duke, gabimi, vepro } = useVeprim();
  const { lista, dritarja, onScroll, trego, hapur: tastieraHapur } = useFushaMbiTastiere();
  const [yje, setYje] = useState(0);
  const [komenti, setKomenti] = useState('');
  const [ekziston, setEkziston] = useState(false);

  useEffect(() => {
    let aktiv = true;
    void merrVleresimetEMia().then((te) => {
      const im = te?.find((x) => x.appointment_id === termini);
      if (!aktiv || !im) return;
      setYje(im.stars);
      setKomenti(im.comment ?? '');
      setEkziston(true);
    });
    return () => { aktiv = false; };
  }, [termini]);

  async function mbyllPas(veprimi: () => Promise<void>, mesazhi: string) {
    if (!(await vepro(veprimi))) return;
    shfaqToast(mesazhi);
    if (router.canGoBack()) router.back();
    else router.replace('/terminet');
  }

  return (
    <SafeAreaView style={styles.ekrani} edges={tastieraHapur ? [] : ['bottom']}>
      <KeyboardAvoidingView style={styles.ekrani} behavior="padding" keyboardVerticalOffset={100}>
        <View ref={dritarja} collapsable={false} style={styles.ekrani}>
        <ScrollView ref={lista} contentContainerStyle={styles.permbajtja} keyboardShouldPersistTaps="handled"
          scrollEventThrottle={32} onScroll={onScroll}>
          <Text style={styles.titulli} accessibilityRole="header">Si ishte vizita?</Text>
          {!!emri && <Text style={styles.sherbimi}>{emri}</Text>}
          <ZgjidhYjet sa={yje} onZgjidh={setYje} ndalur={duke} />
          <Text style={styles.fjala} accessibilityLiveRegion="polite">{FJALET[yje]}</Text>
          <Fusha
            etiketa="Komenti (opsional)"
            placeholder="Çfarë të pëlqeu, ose çfarë mund të jetë më mirë?"
            multiline
            maxLength={KOMENTI_MAX}
            value={komenti}
            onChangeText={setKomenti}
            editable={!duke}
            onContentSizeChange={trego}
          />
          <Text style={styles.shenim}>
            Vlerësimin e sheh kushdo që hap aplikacionin, bashkë me emrin tënd të parë. Mund ta ndryshosh ose ta heqësh kur të duash.
          </Text>
          <GabimiIHyrjes teksti={gabimi} />
          <Butoni
            teksti={ekziston ? 'Ruaj ndryshimin' : 'Dërgo vlerësimin'}
            iPlote
            joAktiv={yje === 0}
            dukeNgarkuar={duke}
            onPress={() => void mbyllPas(() => vleresoTerminin(termini, yje, komenti), 'Faleminderit për vlerësimin')}
          />
          {ekziston && (
            <Butoni teksti="Hiqe vlerësimin" varianti="tekst" iPlote joAktiv={duke}
              onPress={() => Alert.alert('Ta heqim vlerësimin?', undefined, [
                { text: 'Kthehu', style: 'cancel' },
                { text: 'Hiqe', style: 'destructive', onPress: () => void mbyllPas(() => hiqVleresimin(termini), 'Vlerësimi u hoq') },
              ])} />
          )}
        </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const useStilet = krijoStilet((n) => ({
  ekrani: { flex: 1, backgroundColor: n.sfondi },
  permbajtja: { padding: hapesira.l, gap: hapesira.m, paddingBottom: hapesira.xxxl },
  titulli: { ...tipografia.titulliEkranit, color: n.teksti, textAlign: 'center' },
  sherbimi: { ...tipografia.teksti, color: n.tekstiDyte, textAlign: 'center' },
  fjala: { ...tipografia.emriSherbimit, color: n.teksti, textAlign: 'center' },
  shenim: { ...tipografia.ndihmes, color: n.tekstiDyte },
}));
