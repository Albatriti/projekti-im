import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Ikona, type EmriIkones } from '@/components/Ikona';
import KerkoHyrjen from '@/components/KerkoHyrjen';
import { ngjyrat } from '@/constants/ngjyrat';
import { salloni } from '@/constants/salloni';
import { dil, fshijLlogarine, useSesioni } from '@/lib/sesioni';

// Një rresht informacioni: ikonë, etiketë e vogël, vlera.
function Rreshti({ ikona, etiketa, vlera }: { ikona: EmriIkones; etiketa: string; vlera: string }) {
  return (
    <View style={styles.rreshti}>
      <View style={styles.rreshtiIkona}>
        <Ikona emri={ikona} ngjyra={ngjyrat.vjollceEHapur} madhesia={18} />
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
  const { perdoruesi } = useSesioni();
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
            await dil();
          } catch (e) {
            Alert.alert('Dalja nuk u krye', e instanceof Error ? e.message : 'Provo sërish.');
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
              Alert.alert('Llogaria u fshi', 'Shërbimet mund t’i shohësh edhe pa llogari.');
            } catch (e) {
              Alert.alert('Fshirja nuk u krye', e instanceof Error ? e.message : 'Provo sërish.');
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
        <KerkoHyrjen
          ikona="perdoruesi"
          titulli="Nuk ke hyrë ende"
          teksti="Hyr ose krijo llogari që të rezervosh termine dhe t’i ndjekësh ato."
        />
      ) : (
        <ScrollView contentContainerStyle={styles.permbajtja}>
          <View style={styles.koka}>
            <View style={styles.avatari}>
              <Text style={styles.avatariTeksti}>{perdoruesi.email.charAt(0).toUpperCase()}</Text>
            </View>
            <Text style={styles.emaili}>{perdoruesi.email}</Text>
            <Text style={styles.roli}>Kliente</Text>
          </View>

          <Text style={styles.seksioni}>Llogaria</Text>
          <View style={styles.karta}>
            <Rreshti ikona="emaili" etiketa="Email-i" vlera={perdoruesi.email} />
          </View>

          <Text style={styles.seksioni}>Salloni</Text>
          <View style={styles.karta}>
            <Rreshti ikona="salloni" etiketa="Emri" vlera={salloni.emri} />
            <View style={styles.vija} />
            <Rreshti ikona="vendi" etiketa="Qyteti" vlera={salloni.qyteti} />
            <View style={styles.vija} />
            <Rreshti ikona="ora" etiketa="Orari" vlera={salloni.orari} />
          </View>

          <Pressable
            onPress={pyetPerDalje}
            disabled={dukeDale}
            style={({ pressed }) => [styles.dil, pressed && styles.shtypur]}
            accessibilityRole="button"
          >
            {dukeDale ? (
              <ActivityIndicator color={ngjyrat.gabimi} />
            ) : (
              <>
                <Ikona emri="dil" ngjyra={ngjyrat.gabimi} madhesia={18} />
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
              <ActivityIndicator color={ngjyrat.tekstiZbehte} />
            ) : (
              <Text style={styles.fshijTeksti}>Fshij llogarinë</Text>
            )}
          </Pressable>
          <Text style={styles.fshijShenim}>Fshihen llogaria dhe të gjitha terminet e tua.</Text>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  ekrani: { flex: 1, backgroundColor: ngjyrat.sfondi },
  titulli: { fontSize: 28, fontWeight: '800', color: ngjyrat.teksti, paddingHorizontal: 20, paddingTop: 12 },
  permbajtja: { padding: 20, paddingBottom: 40 },
  koka: { alignItems: 'center', gap: 4, marginBottom: 8 },
  avatari: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: ngjyrat.vjollce,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  avatariTeksti: { color: ngjyrat.mbiVjollce, fontSize: 30, fontWeight: '800' },
  emaili: { fontSize: 17, fontWeight: '700', color: ngjyrat.teksti },
  roli: { fontSize: 13, color: ngjyrat.tekstiDyte },
  seksioni: { fontSize: 13, fontWeight: '600', color: ngjyrat.tekstiDyte, marginTop: 20, marginBottom: 8 },
  karta: {
    backgroundColor: ngjyrat.siperfaqja,
    borderColor: ngjyrat.kufiri,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 14,
  },
  rreshti: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  rreshtiIkona: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: 'rgba(196,181,253,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rreshtiMesi: { flex: 1, gap: 2 },
  etiketa: { fontSize: 12, color: ngjyrat.tekstiDyte },
  vlera: { fontSize: 15, color: ngjyrat.teksti, fontWeight: '600' },
  vija: { height: 1, backgroundColor: ngjyrat.kufiri, marginLeft: 48 },
  dil: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 28,
    borderWidth: 1,
    borderColor: 'rgba(248,113,113,0.5)',
    borderRadius: 16,
    paddingVertical: 14,
  },
  shtypur: { opacity: 0.6 },
  dilTeksti: { color: ngjyrat.gabimi, fontSize: 16, fontWeight: '700' },
  fshij: { alignItems: 'center', marginTop: 16, paddingVertical: 10 },
  fshijTeksti: { color: ngjyrat.tekstiZbehte, fontSize: 14, fontWeight: '600', textDecorationLine: 'underline' },
  fshijShenim: { color: ngjyrat.tekstiZbehte, fontSize: 12, textAlign: 'center' },
});
