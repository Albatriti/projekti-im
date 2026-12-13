import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Ikona } from '@/components/Ikona';
import { ngjyrat, pamjaEKategorise } from '@/constants/ngjyrat';
import { merrOraretEZena, merrSherbimin, rezervo, type SherbimiMeKategori } from '@/data/api';
import { neShqip } from '@/lib/gabimet';
import {
  dataEPlote,
  ditaShkurt,
  ditetEPunes,
  emriDites,
  dataShkurt,
  kohezgjatja,
  muajiDheViti,
  ora,
  orariIDites,
  oraretELira,
  type Intervali,
} from '@/lib/koha';

// Rezervo: klientja zgjedh ditën dhe një orë të lirë për shërbimin. Vetëm për të kyçurit (roja në _layout).
export default function Rezervo() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const ditet = useMemo(() => ditetEPunes(), []);

  const [sherbimi, setSherbimi] = useState<SherbimiMeKategori | null>(null);
  const [dita, setDita] = useState<Date>(ditet[0]);
  const [teZena, setTeZena] = useState<Intervali[]>([]);
  const [oraZgjedhur, setOraZgjedhur] = useState<Date | null>(null);
  const [dukeNgarkuar, setDukeNgarkuar] = useState(true);
  const [dukeRuajtur, setDukeRuajtur] = useState(false);
  const [gabimi, setGabimi] = useState<string | null>(null);

  // Lexon oraret e zëna të një dite, vetëm në kategorinë e shërbimit
  // (state ndryshon vetëm kur vjen përgjigjja).
  const lexoOraret = useCallback((d: Date, kategoriaId: number) => {
    const { hapet, mbyllet } = orariIDites(d);
    merrOraretEZena(kategoriaId, hapet, mbyllet)
      .then((z) => {
        setTeZena(z);
        setGabimi(null);
      })
      .catch((e: Error) => setGabimi(neShqip(e)))
      .finally(() => setDukeNgarkuar(false));
  }, []);

  // Kur hapet ekrani: lexohet shërbimi, pastaj oraret e ditës së parë për kategorinë e tij.
  useEffect(() => {
    merrSherbimin(Number(id))
      .then((s) => {
        setSherbimi(s);
        if (ditet[0]) lexoOraret(ditet[0], s.category_id);
      })
      .catch((e: Error) => {
        setGabimi(neShqip(e));
        setDukeNgarkuar(false);
      });
  }, [id, ditet, lexoOraret]);

  function zgjidhDiten(d: Date) {
    if (!sherbimi) return;
    setDita(d);
    setOraZgjedhur(null);
    setDukeNgarkuar(true);
    lexoOraret(d, sherbimi.category_id);
  }

  const lira = sherbimi && dita ? oraretELira(dita, sherbimi.duration_min, teZena) : [];
  const paradite = lira.filter((o) => o.getHours() < 12);
  const pasdite = lira.filter((o) => o.getHours() >= 12);
  const pamja = pamjaEKategorise(sherbimi?.categories?.name);

  async function konfirmo() {
    if (!sherbimi || !oraZgjedhur) return;
    setDukeRuajtur(true);
    try {
      await rezervo(sherbimi, oraZgjedhur);
      Alert.alert(
        'Termini u dërgua',
        `${sherbimi.name}\n${dataEPlote(oraZgjedhur)}\n\nSalloni do ta konfirmojë së shpejti.`,
      );
      router.replace('/terminet');
    } catch (e) {
      Alert.alert('Rezervimi nuk u krye', neShqip(e));
      zgjidhDiten(dita);
    } finally {
      setDukeRuajtur(false);
    }
  }

  if (ditet.length === 0) {
    return <Text style={styles.bosh}>Salloni nuk ka ditë pune në javët në vijim.</Text>;
  }

  // Një grup orësh (Paradite / Pasdite). Funksion i thjeshtë, jo komponent, që të mos rikrijohet në çdo render.
  function grupiIOreve(titulli: string, oret: Date[]) {
    if (oret.length === 0) return null;
    return (
      <>
        <Text style={styles.nentitulli}>{titulli}</Text>
        <View style={styles.oraret}>
          {oret.map((o) => {
            const aktive = oraZgjedhur?.getTime() === o.getTime();
            return (
              <Pressable
                key={o.getTime()}
                onPress={() => setOraZgjedhur(o)}
                style={[styles.ora, aktive && styles.aktive]}
              >
                <Text style={[styles.oraTeksti, aktive && styles.tekstAktiv]}>{ora(o)}</Text>
              </Pressable>
            );
          })}
        </View>
      </>
    );
  }

  const fundi = oraZgjedhur && sherbimi ? new Date(oraZgjedhur.getTime() + sherbimi.duration_min * 60_000) : null;

  return (
    <View style={styles.ekrani}>
      <ScrollView contentContainerStyle={styles.permbajtja}>
        {sherbimi && (
          <View style={styles.sherbimi}>
            <View style={[styles.ikona, { backgroundColor: pamja.sfondi }]}>
              <Ikona emri={pamja.ikona} ngjyra={pamja.ngjyra} madhesia={24} />
            </View>
            <View style={styles.sherbimiMesi}>
              <Text style={styles.sherbimiEmri}>{sherbimi.name}</Text>
              <Text style={styles.sherbimiInfo}>
                {sherbimi.categories?.name ?? ''} · {kohezgjatja(sherbimi.duration_min)}
              </Text>
            </View>
            <Text style={styles.sherbimiCmimi}>{sherbimi.price} €</Text>
          </View>
        )}

        <Text style={styles.titulli}>{dita ? muajiDheViti(dita) : ''}</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.ditet}
          style={styles.ditetJashte}
        >
          {ditet.map((d) => {
            const aktive = d.getTime() === dita.getTime();
            return (
              <Pressable
                key={d.getTime()}
                onPress={() => zgjidhDiten(d)}
                accessibilityLabel={`${emriDites(d)}, ${dataShkurt(d)}`}
                style={[styles.dita, aktive && styles.aktive]}
              >
                <Text style={[styles.ditaEmri, aktive && styles.tekstAktiv]}>{ditaShkurt(d)}</Text>
                <Text style={[styles.ditaData, aktive && styles.tekstAktiv]}>{d.getDate()}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {dukeNgarkuar && <ActivityIndicator color={ngjyrat.vjollceEHapur} style={styles.ngarkimi} />}
        {gabimi && <Text style={styles.gabimi}>Nuk u ngarkuan oraret. {gabimi}</Text>}
        {!dukeNgarkuar && !gabimi && lira.length === 0 && (
          <Text style={styles.bosh}>Nuk ka orë të lira këtë ditë. Provo një ditë tjetër.</Text>
        )}
        {!dukeNgarkuar && !gabimi && (
          <>
            {grupiIOreve('Paradite', paradite)}
            {grupiIOreve('Pasdite', pasdite)}
          </>
        )}
      </ScrollView>

      <SafeAreaView edges={['bottom']} style={styles.fundiJashte}>
        <View style={styles.paneli}>
          <View style={styles.paneliMesi}>
            {oraZgjedhur && fundi ? (
              <>
                <Text style={styles.paneliDita}>
                  {emriDites(oraZgjedhur)}, {dataShkurt(oraZgjedhur)}
                </Text>
                <Text style={styles.paneliOra}>
                  {ora(oraZgjedhur)} – {ora(fundi)}
                </Text>
              </>
            ) : (
              <Text style={styles.paneliDita}>Zgjidh një orë</Text>
            )}
          </View>
          <Pressable
            style={[styles.butoni, (!oraZgjedhur || dukeRuajtur) && styles.joAktiv]}
            onPress={konfirmo}
            disabled={!oraZgjedhur || dukeRuajtur}
          >
            {dukeRuajtur ? (
              <ActivityIndicator color={ngjyrat.mbiVjollce} />
            ) : (
              <Text style={styles.butoniTeksti}>Rezervo</Text>
            )}
          </Pressable>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  ekrani: { flex: 1, backgroundColor: ngjyrat.sfondi },
  permbajtja: { padding: 20, paddingBottom: 32 },
  sherbimi: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: ngjyrat.siperfaqja,
    borderColor: ngjyrat.kufiri,
    borderWidth: 1,
    borderRadius: 20,
    padding: 14,
  },
  ikona: { width: 50, height: 50, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  sherbimiMesi: { flex: 1, gap: 3 },
  sherbimiEmri: { fontSize: 17, fontWeight: '700', color: ngjyrat.teksti },
  sherbimiInfo: { fontSize: 13, color: ngjyrat.tekstiDyte },
  sherbimiCmimi: { fontSize: 18, fontWeight: '700', color: ngjyrat.vjollceEHapur },
  titulli: { fontSize: 17, fontWeight: '700', color: ngjyrat.teksti, marginTop: 24, marginBottom: 10 },
  ditetJashte: { marginHorizontal: -20 },
  ditet: { gap: 8, paddingHorizontal: 20 },
  dita: {
    width: 58,
    backgroundColor: ngjyrat.siperfaqja,
    borderColor: ngjyrat.kufiri,
    borderWidth: 1,
    borderRadius: 18,
    paddingVertical: 10,
    alignItems: 'center',
  },
  ditaEmri: { fontSize: 12, color: ngjyrat.tekstiDyte },
  ditaData: { fontSize: 19, fontWeight: '700', color: ngjyrat.teksti, marginTop: 2 },
  nentitulli: { fontSize: 13, color: ngjyrat.tekstiDyte, marginTop: 20, marginBottom: 8 },
  oraret: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  ora: {
    borderColor: ngjyrat.kufiri,
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 11,
    width: '23%',
    alignItems: 'center',
  },
  oraTeksti: { fontSize: 15, fontWeight: '600', color: ngjyrat.teksti },
  aktive: { backgroundColor: ngjyrat.vjollce, borderColor: ngjyrat.vjollce },
  tekstAktiv: { color: ngjyrat.mbiVjollce },
  ngarkimi: { marginTop: 24 },
  gabimi: { color: ngjyrat.gabimi, marginTop: 16 },
  bosh: { color: ngjyrat.tekstiDyte, textAlign: 'center', marginTop: 20 },
  fundiJashte: { backgroundColor: ngjyrat.sfondi, paddingHorizontal: 16, paddingTop: 8 },
  paneli: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: ngjyrat.siperfaqja,
    borderColor: ngjyrat.kufiri,
    borderWidth: 1,
    borderRadius: 20,
    padding: 10,
    paddingLeft: 16,
    marginBottom: 8,
  },
  paneliMesi: { flex: 1 },
  paneliDita: { fontSize: 13, color: ngjyrat.tekstiDyte },
  paneliOra: { fontSize: 17, fontWeight: '700', color: ngjyrat.teksti },
  butoni: { backgroundColor: ngjyrat.vjollce, borderRadius: 14, paddingVertical: 13, paddingHorizontal: 24 },
  joAktiv: { opacity: 0.45 },
  butoniTeksti: { color: ngjyrat.mbiVjollce, fontSize: 16, fontWeight: '700' },
});
