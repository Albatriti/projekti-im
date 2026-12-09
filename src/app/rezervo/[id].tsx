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

import { ngjyrat } from '@/constants/ngjyrat';
import { merrOraretEZena, merrSherbimin, rezervo, type Sherbimi } from '@/data/api';
import {
  dataEPlote,
  dataShkurt,
  ditetEPunes,
  emriDites,
  ora,
  orariIDites,
  oraretELira,
  type Intervali,
} from '@/lib/koha';

// Rezervo: klientja zgjedh ditën dhe një orë të lirë për shërbimin. Vetëm për të kyçurit (roja në _layout).
export default function Rezervo() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const ditet = useMemo(() => ditetEPunes(), []);

  const [sherbimi, setSherbimi] = useState<Sherbimi | null>(null);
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
      .catch((e: Error) => setGabimi(e.message))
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
        setGabimi(e.message);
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
      Alert.alert('Rezervimi nuk u krye', e instanceof Error ? e.message : 'Provo sërish.');
      zgjidhDiten(dita);
    } finally {
      setDukeRuajtur(false);
    }
  }

  if (ditet.length === 0) {
    return <Text style={styles.bosh}>Salloni nuk ka ditë pune në javët në vijim.</Text>;
  }

  return (
    <View style={styles.ekrani}>
      <ScrollView contentContainerStyle={styles.permbajtja}>
        {sherbimi && (
          <View style={styles.sherbimi}>
            <Text style={styles.sherbimiEmri}>{sherbimi.name}</Text>
            <Text style={styles.sherbimiInfo}>
              {sherbimi.duration_min} min · {sherbimi.price} €
            </Text>
          </View>
        )}

        <Text style={styles.titulli}>Zgjidh ditën</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.ditet}>
          {ditet.map((d) => {
            const aktive = d.getTime() === dita.getTime();
            return (
              <Pressable
                key={d.getTime()}
                onPress={() => zgjidhDiten(d)}
                style={[styles.dita, aktive && styles.aktive]}
              >
                <Text style={[styles.ditaEmri, aktive && styles.tekstAktiv]}>{emriDites(d)}</Text>
                <Text style={[styles.ditaData, aktive && styles.tekstAktiv]}>{dataShkurt(d)}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <Text style={styles.titulli}>Zgjidh orën</Text>
        {dukeNgarkuar && <ActivityIndicator color={ngjyrat.vjollceEHapur} style={styles.ngarkimi} />}
        {gabimi && <Text style={styles.gabimi}>Nuk u lexuan oraret: {gabimi}</Text>}
        {!dukeNgarkuar && !gabimi && lira.length === 0 && (
          <Text style={styles.bosh}>Nuk ka orë të lira këtë ditë. Provo një ditë tjetër.</Text>
        )}
        {!dukeNgarkuar && !gabimi && (
          <View style={styles.oraret}>
            {lira.map((o) => {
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
        )}
      </ScrollView>

      <View style={styles.fundi}>
        <Pressable
          style={[styles.butoni, (!oraZgjedhur || dukeRuajtur) && styles.joAktiv]}
          onPress={konfirmo}
          disabled={!oraZgjedhur || dukeRuajtur}
        >
          {dukeRuajtur ? (
            <ActivityIndicator color={ngjyrat.mbiVjollce} />
          ) : (
            <Text style={styles.butoniTeksti}>
              {oraZgjedhur ? `Rezervo · ${dataEPlote(oraZgjedhur)}` : 'Zgjidh një orë'}
            </Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  ekrani: { flex: 1, backgroundColor: ngjyrat.sfondi },
  permbajtja: { padding: 16, paddingBottom: 32 },
  sherbimi: {
    backgroundColor: ngjyrat.siperfaqja,
    borderColor: ngjyrat.kufiri,
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    gap: 4,
  },
  sherbimiEmri: { fontSize: 20, fontWeight: 'bold', color: ngjyrat.teksti },
  sherbimiInfo: { fontSize: 15, color: ngjyrat.vjollceEHapur, fontWeight: '600' },
  titulli: { fontSize: 17, fontWeight: '600', color: ngjyrat.teksti, marginTop: 24, marginBottom: 10 },
  ditet: { gap: 8 },
  dita: {
    backgroundColor: ngjyrat.siperfaqja,
    borderColor: ngjyrat.kufiri,
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 14,
    alignItems: 'center',
    minWidth: 84,
  },
  ditaEmri: { fontSize: 13, color: ngjyrat.tekstiDyte },
  ditaData: { fontSize: 16, fontWeight: '700', color: ngjyrat.teksti, marginTop: 2 },
  oraret: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  ora: {
    backgroundColor: ngjyrat.siperfaqja,
    borderColor: ngjyrat.kufiri,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 10,
    width: '23%',
    alignItems: 'center',
  },
  oraTeksti: { fontSize: 15, fontWeight: '600', color: ngjyrat.teksti },
  aktive: { backgroundColor: ngjyrat.vjollce, borderColor: ngjyrat.vjollce },
  tekstAktiv: { color: ngjyrat.mbiVjollce },
  ngarkimi: { marginTop: 12 },
  gabimi: { color: ngjyrat.gabimi },
  bosh: { color: ngjyrat.tekstiDyte, textAlign: 'center', marginTop: 12 },
  fundi: { padding: 16, borderTopWidth: 1, borderTopColor: ngjyrat.kufiri, backgroundColor: ngjyrat.sfondi },
  butoni: { backgroundColor: ngjyrat.vjollce, borderRadius: 14, paddingVertical: 16, alignItems: 'center' },
  joAktiv: { opacity: 0.5 },
  butoniTeksti: { color: ngjyrat.mbiVjollce, fontSize: 16, fontWeight: '700' },
});
