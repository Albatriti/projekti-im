import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Ikona, type EmriIkones } from '@/components/Ikona';
import { ngjyrat, pamjaEKategorise } from '@/constants/ngjyrat';
import { anuloTerminin, merrTerminetEMia, type Statusi, type Termini } from '@/data/api';
import { dataEPlote, ora } from '@/lib/koha';

const STATUSI: Record<Statusi, { teksti: string; ngjyra: string; sfondi: string; ikona: EmriIkones }> = {
  ne_pritje: { teksti: 'Në pritje', ngjyra: '#FBBF24', sfondi: 'rgba(251,191,36,0.12)', ikona: 'pritje' },
  konfirmuar: { teksti: 'I konfirmuar', ngjyra: ngjyrat.suksesi, sfondi: 'rgba(52,211,153,0.12)', ikona: 'ok' },
  refuzuar: { teksti: 'I refuzuar', ngjyra: ngjyrat.gabimi, sfondi: 'rgba(248,113,113,0.12)', ikona: 'x' },
  anuluar: { teksti: 'I anuluar', ngjyra: ngjyrat.tekstiZbehte, sfondi: 'rgba(107,107,128,0.15)', ikona: 'x' },
};

// Karta e një termini. Butoni "Anulo" del vetëm kur jepet onAnulo dhe termini është aktiv.
function KartaTerminit({ t, onAnulo }: { t: Termini; onAnulo?: () => void }) {
  const s = STATUSI[t.status];
  const aktiv = t.status === 'ne_pritje' || t.status === 'konfirmuar';
  const pamja = pamjaEKategorise(t.services?.categories?.name);
  return (
    <View style={[styles.karta, !aktiv && styles.kartaEZbehte]}>
      <View style={styles.rreshti}>
        <View style={[styles.ikona, { backgroundColor: pamja.sfondi }]}>
          <Ikona emri={pamja.ikona} ngjyra={pamja.ngjyra} madhesia={20} />
        </View>
        <View style={styles.mesi}>
          <Text style={styles.emri}>{t.services?.name ?? 'Shërbim'}</Text>
          <View style={styles.kohaRreshti}>
            <Ikona emri="kalendari" ngjyra={ngjyrat.tekstiDyte} madhesia={13} />
            <Text style={styles.koha}>
              {dataEPlote(new Date(t.starts_at))} – {ora(new Date(t.ends_at))}
            </Text>
          </View>
        </View>
        {t.services && <Text style={styles.cmimi}>{t.services.price} €</Text>}
      </View>
      <View style={styles.poshte}>
        <View style={[styles.statusi, { backgroundColor: s.sfondi }]}>
          <Ikona emri={s.ikona} ngjyra={s.ngjyra} madhesia={13} />
          <Text style={[styles.statusiTeksti, { color: s.ngjyra }]}>{s.teksti}</Text>
        </View>
        {onAnulo && aktiv && (
          <Pressable onPress={onAnulo} style={styles.anulo} accessibilityRole="button">
            <Text style={styles.anuloTeksti}>Anulo</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

// Terminet e mia: terminet e klientes, të ardhshmet lart. Vetëm për të kyçurit (roja në _layout).
export default function Terminet() {
  const [terminet, setTerminet] = useState<Termini[]>([]);
  const [dukeNgarkuar, setDukeNgarkuar] = useState(true);
  const [dukeRifreskuar, setDukeRifreskuar] = useState(false);
  const [gabimi, setGabimi] = useState<string | null>(null);
  // Koha kur u lexuan terminet: ndan "të ardhshmet" nga "të kaluarat".
  const [tani, setTani] = useState(0);

  const ngarko = useCallback(async () => {
    try {
      setGabimi(null);
      setTerminet(await merrTerminetEMia());
      setTani(Date.now());
    } catch (e) {
      setGabimi(e instanceof Error ? e.message : 'Diçka shkoi keq.');
    } finally {
      setDukeNgarkuar(false);
      setDukeRifreskuar(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      ngarko();
    }, [ngarko]),
  );

  function pyetPerAnulim(t: Termini) {
    Alert.alert('Anulo terminin?', `${t.services?.name ?? ''}\n${dataEPlote(new Date(t.starts_at))}`, [
      { text: 'Jo', style: 'cancel' },
      {
        text: 'Po, anuloje',
        style: 'destructive',
        onPress: async () => {
          try {
            await anuloTerminin(t.id);
            ngarko();
          } catch (e) {
            Alert.alert('Anulimi nuk u krye', e instanceof Error ? e.message : 'Provo sërish.');
          }
        },
      },
    ]);
  }

  const teArdhshme = terminet
    .filter((t) => Date.parse(t.starts_at) > tani)
    .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
  const teKaluara = terminet.filter((t) => Date.parse(t.starts_at) <= tani);

  return (
    <ScrollView
      style={styles.ekrani}
      contentContainerStyle={styles.permbajtja}
      refreshControl={
        <RefreshControl
          refreshing={dukeRifreskuar}
          tintColor={ngjyrat.vjollceEHapur}
          colors={[ngjyrat.vjollce]}
          progressBackgroundColor={ngjyrat.siperfaqja}
          onRefresh={() => {
            setDukeRifreskuar(true);
            ngarko();
          }}
        />
      }
    >
      {dukeNgarkuar && <ActivityIndicator color={ngjyrat.vjollceEHapur} style={styles.ngarkimi} />}
      {gabimi && <Text style={styles.gabimi}>Nuk u lexuan terminet: {gabimi}</Text>}

      {!dukeNgarkuar && !gabimi && terminet.length === 0 && (
        <Text style={styles.bosh}>Nuk ke asnjë termin ende. Zgjidh një shërbim te Kreu.</Text>
      )}

      {teArdhshme.length > 0 && <Text style={styles.titulli}>Të ardhshmet</Text>}
      {teArdhshme.map((t) => (
        <KartaTerminit key={t.id} t={t} onAnulo={() => pyetPerAnulim(t)} />
      ))}

      {teKaluara.length > 0 && <Text style={styles.titulli}>Të kaluarat</Text>}
      {teKaluara.map((t) => (
        <KartaTerminit key={t.id} t={t} />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  ekrani: { flex: 1, backgroundColor: ngjyrat.sfondi },
  permbajtja: { padding: 20, paddingBottom: 40 },
  titulli: { fontSize: 18, fontWeight: '700', color: ngjyrat.teksti, marginTop: 12, marginBottom: 10 },
  karta: {
    backgroundColor: ngjyrat.siperfaqja,
    borderColor: ngjyrat.kufiri,
    borderWidth: 1,
    borderRadius: 20,
    padding: 14,
    marginBottom: 12,
    gap: 12,
  },
  kartaEZbehte: { opacity: 0.6 },
  rreshti: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  ikona: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  mesi: { flex: 1, gap: 4 },
  emri: { fontSize: 16, fontWeight: '700', color: ngjyrat.teksti },
  kohaRreshti: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  koha: { fontSize: 13, color: ngjyrat.tekstiDyte, flexShrink: 1 },
  cmimi: { fontSize: 16, fontWeight: '700', color: ngjyrat.teksti },
  poshte: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  statusi: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  statusiTeksti: { fontSize: 12, fontWeight: '700' },
  anulo: {
    borderWidth: 1,
    borderColor: 'rgba(248,113,113,0.5)',
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  anuloTeksti: { color: ngjyrat.gabimi, fontWeight: '700', fontSize: 13 },
  ngarkimi: { marginTop: 24 },
  gabimi: { color: ngjyrat.gabimi, marginTop: 16 },
  bosh: { color: ngjyrat.tekstiDyte, textAlign: 'center', marginTop: 32 },
});
