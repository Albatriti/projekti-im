import { useInformacioninPublik } from '@/lib/InformacioniPublik';
import Butoni from '@/components/ui/Butoni';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Ikona, type EmriIkones } from '@/components/Ikona';
import KerkoHyrjen from '@/components/KerkoHyrjen';
import CelesiIKujtesave from '@/components/profili/CelesiIKujtesave';
import LidhjaEPrivatesise from '@/components/profili/LidhjaEPrivatesise';
import TeDhenatEMia from '@/components/profili/TeDhenatEMia';
import ZgjedhesiITemes from '@/components/ZgjedhesiITemes';
import { salloni } from '@/constants/salloni';
import { neShqip } from '@/lib/gabimet';
import { pastroKujtesat } from '@/lib/kujtesat';
import { useQasjaESallonit } from '@/lib/salloni/QasjaESallonit';
import { dil, fshijLlogarine, useSesioni } from '@/lib/sesioni';
import { krijoStilet, useTema } from '@/theme/Tema';
import { fontet, tipografia } from '@/theme/tokenat';

// Një rresht informacioni: ikonë, etiketë e vogël, vlera.
function Rreshti({ ikona, etiketa, vlera }: { ikona: EmriIkones; etiketa: string; vlera: string }) {
  const styles = useStilet();
  const { tema } = useTema();
  const n = tema.ngjyrat;
  return (
    <View style={styles.rreshti}>
      <View style={styles.rreshtiIkona}>
        <Ikona emri={ikona} ngjyra={n.kryesorja} madhesia={18} />
      </View>
      <View style={styles.rreshtiMesi}>
        <Text style={styles.etiketa}>{etiketa}</Text>
        <Text style={styles.vlera}>{vlera}</Text>
      </View>
    </View>
  );
}

// Profili: llogaria e klientes dhe të dhënat e sallonit. Pa llogari: vetëm butoni "Hyr".
export default function Profili() {
  const styles = useStilet();
  const { tema } = useTema();
  const n = tema.ngjyrat;
  const { perdoruesi } = useSesioni();
  const { qasja } = useQasjaESallonit();
  const { emri, pershkrimiOrarit } = useInformacioninPublik();
  const eshtePronar = qasja === 'pronari';
  const [dukeDale, setDukeDale] = useState(false);
  const [dukeFshire, setDukeFshire] = useState(false);

  function pyetPerDalje() {
    Alert.alert('Dil nga llogaria?', 'Shërbimet do t’i shohësh edhe pa llogari.', [
      { text: 'Jo', style: 'cancel' },
      {
        text: 'Po, dil',
        style: 'destructive',
        onPress: async () => {
          setDukeDale(true);
          try {
            // Kujtesat e kësaj llogarie s'duhet të dalin pas daljes
            await pastroKujtesat();
            await dil();
          } catch (e) {
            Alert.alert('Dalja nuk u krye', neShqip(e));
          } finally {
            setDukeDale(false);
          }
        },
      },
    ]);
  }

  // Fshirja kërkon konfirmim, sepse s'kthehet mbrapsht (llogaria dhe terminet humbin).
  function pyetPerFshirje() {
    Alert.alert(
      'Fshij llogarinë?',
      'Llogaria dhe të gjitha terminet e tua fshihen përgjithmonë. Kjo nuk mund të kthehet mbrapsht.',
      [
        { text: 'Jo', style: 'cancel' },
        {
          text: 'Po, fshije',
          style: 'destructive',
          onPress: async () => {
            setDukeFshire(true);
            try {
              await fshijLlogarine();
              await pastroKujtesat();
              Alert.alert('Llogaria u fshi', 'Shërbimet mund t’i shohësh edhe pa llogari.');
            } catch (e) {
              Alert.alert('Fshirja nuk u krye', neShqip(e));
            } finally {
              setDukeFshire(false);
            }
          },
        },
      ],
    );
  }

  return (
    <SafeAreaView style={styles.ekrani} edges={['top']}>
      <Text style={styles.titulli}>Profili</Text>
      {!perdoruesi ? (
        <View style={styles.vizitori}>
          <KerkoHyrjen
            ikona="perdoruesi"
            titulli="Nuk ke hyrë ende"
            teksti="Hyr ose krijo llogari që të rezervosh termine dhe t’i ndjekësh ato."
          />
          {/* Pamja zgjidhet edhe pa llogari */}
          <View style={styles.pamjaVizitori}>
            <Text style={styles.seksioni}>Pamja</Text>
            <ZgjedhesiITemes />
            <LidhjaEPrivatesise />
          </View>
        </View>
      ) : (
        // "padding" edhe në Android: me edge-to-edge tastiera s'e ngushton vetë ekranin
        <KeyboardAvoidingView style={styles.ekrani} behavior="padding">
          <ScrollView contentContainerStyle={styles.permbajtja} keyboardShouldPersistTaps="handled">
            <View style={styles.koka}>
              <View style={styles.avatari}>
                <Text style={styles.avatariTeksti}>{perdoruesi.email.charAt(0).toUpperCase()}</Text>
              </View>
              <Text style={styles.emaili}>{perdoruesi.email}</Text>
              <Text style={styles.roli}>{eshtePronar ? 'Pronar i sallonit' : 'Kliente'}</Text>
            </View>

            {eshtePronar && (
              <Butoni teksti="Menaxho sallonin" onPress={() => router.navigate('/salloni/permbledhje')} />
            )}

            <Text style={styles.seksioni}>Llogaria</Text>
            <View style={styles.karta}>
              <Rreshti ikona="emaili" etiketa="Email-i" vlera={perdoruesi.email} />
            </View>

            <Text style={styles.seksioni}>Të dhënat e mia</Text>
            <TeDhenatEMia perdoruesiId={perdoruesi.id} />

            <Text style={styles.seksioni}>Njoftimet</Text>
            <Butoni teksti="Lista ime e pritjes" varianti="dytesor" onPress={() => router.push('/pritja')} />
            <Butoni teksti="Hap njoftimet" varianti="dytesor" onPress={() => router.push('/njoftimet')} />
            <CelesiIKujtesave />

            <Text style={styles.seksioni}>Salloni</Text>
            <View style={styles.karta}>
              <Rreshti ikona="salloni" etiketa="Emri" vlera={emri} />
              <View style={styles.vija} />
              <Rreshti ikona="vendi" etiketa="Qyteti" vlera={salloni.qyteti} />
              <View style={styles.vija} />
              <Rreshti ikona="ora" etiketa="Orari" vlera={pershkrimiOrarit} />
            </View>

            <Text style={styles.seksioni}>Pamja</Text>
            <ZgjedhesiITemes />

            <Pressable
              onPress={pyetPerDalje}
              disabled={dukeDale}
              style={({ pressed }) => [styles.dil, pressed && styles.shtypur]}
              accessibilityRole="button"
            >
              {dukeDale ? (
                <ActivityIndicator color={n.gabim} />
              ) : (
                <>
                  <Ikona emri="dil" ngjyra={n.gabim} madhesia={18} />
                  <Text style={styles.dilTeksti}>Dil nga llogaria</Text>
                </>
              )}
            </Pressable>

            <Pressable
              onPress={pyetPerFshirje}
              disabled={dukeFshire}
              style={({ pressed }) => [styles.fshij, pressed && styles.shtypur]}
              accessibilityRole="button"
            >
              {dukeFshire ? (
                <ActivityIndicator color={n.tekstiZbehte} />
              ) : (
                <Text style={styles.fshijTeksti}>Fshij llogarinë</Text>
              )}
            </Pressable>
            <Text style={styles.fshijShenim}>Fshihen llogaria dhe të gjitha terminet e tua.</Text>
            <LidhjaEPrivatesise />
          </ScrollView>
        </KeyboardAvoidingView>
      )}
    </SafeAreaView>
  );
}

const useStilet = krijoStilet((n) => ({
  vizitori: { flex: 1 },
  pamjaVizitori: { paddingHorizontal: 20, paddingBottom: 24 },
  ekrani: { flex: 1, backgroundColor: n.sfondi },
  titulli: { ...tipografia.titulliEkranit, color: n.teksti, paddingHorizontal: 20, paddingTop: 12 },
  permbajtja: { padding: 20, paddingBottom: 40 },
  koka: { alignItems: 'center', gap: 4, marginBottom: 8 },
  avatari: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: n.kryesorja,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  avatariTeksti: { color: n.mbiKryesoren, fontSize: 34, lineHeight: 40, fontFamily: fontet.serif },
  emaili: { fontSize: 17, fontFamily: fontet.iTrashe, color: n.teksti },
  roli: { fontFamily: fontet.normal, fontSize: 13, color: n.tekstiDyte },
  seksioni: { fontSize: 13, fontFamily: fontet.gjysmeITrashe, color: n.tekstiDyte, marginTop: 20, marginBottom: 8 },
  karta: {
    backgroundColor: n.siperfaqja,
    borderColor: n.kufiri,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 14,
  },
  rreshti: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  rreshtiIkona: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: n.kryesorjaEButë,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rreshtiMesi: { flex: 1, gap: 2 },
  etiketa: { fontFamily: fontet.normal, fontSize: 12, color: n.tekstiDyte },
  vlera: { fontSize: 15, color: n.teksti, fontFamily: fontet.gjysmeITrashe },
  vija: { height: 1, backgroundColor: n.kufiri, marginLeft: 48 },
  dil: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 28,
    borderWidth: 1,
    borderColor: n.kufiri,
    borderRadius: 16,
    paddingVertical: 14,
  },
  shtypur: { opacity: 0.6 },
  dilTeksti: { color: n.gabim, fontSize: 16, fontFamily: fontet.iTrashe },
  fshij: { alignItems: 'center', marginTop: 16, paddingVertical: 10 },
  fshijTeksti: {
    color: n.tekstiZbehte,
    fontSize: 14,
    fontFamily: fontet.gjysmeITrashe,
    textDecorationLine: 'underline',
  },
  fshijShenim: { color: n.tekstiZbehte, fontFamily: fontet.normal, fontSize: 12, textAlign: 'center' },
}));
