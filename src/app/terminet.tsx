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

import { ngjyrat } from '@/constants/ngjyrat';
import { anuloTerminin, merrTerminetEMia, type Statusi, type Termini } from '@/data/api';
import { dataEPlote } from '@/lib/koha';

const STATUSI: Record<Statusi, { teksti: string; ngjyra: string }> = {
  ne_pritje: { teksti: 'Në pritje', ngjyra: '#FBBF24' },
  konfirmuar: { teksti: 'I konfirmuar', ngjyra: ngjyrat.suksesi },
  refuzuar: { teksti: 'I refuzuar', ngjyra: ngjyrat.gabimi },
  anuluar: { teksti: 'I anuluar', ngjyra: ngjyrat.tekstiZbehte },
};

// Karta e një termini. Butoni "Anulo" del vetëm kur jepet onAnulo dhe termini është aktiv.
function KartaTerminit({ t, onAnulo }: { t: Termini; onAnulo?: () => void }) {
  const s = STATUSI[t.status];
  const aktiv = t.status === 'ne_pritje' || t.status === 'konfirmuar';
  return (
    <View style={styles.karta}>
      <View style={styles.rreshti}>
        <Text style={styles.emri}>{t.services?.name ?? 'Shërbim'}</Text>
        <Text style={[styles.statusi, { color: s.ngjyra, borderColor: s.ngjyra }]}>{s.teksti}</Text>
      </View>
      <Text style={styles.koha}>{dataEPlote(new Date(t.starts_at))}</Text>
      {t.services && <Text style={styles.cmimi}>{t.services.price} €</Text>}
      {onAnulo && aktiv && (
        <Pressable onPress={onAnulo} style={styles.anulo}>
          <Text style={styles.anuloTeksti}>Anulo</Text>
        </Pressable>
      )}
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
  permbajtja: { padding: 16, paddingBottom: 32 },
  titulli: { fontSize: 17, fontWeight: '600', color: ngjyrat.teksti, marginTop: 16, marginBottom: 8 },
  karta: {
    backgroundColor: ngjyrat.siperfaqja,
    borderColor: ngjyrat.kufiri,
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    marginBottom: 10,
    gap: 6,
  },
  rreshti: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  emri: { fontSize: 17, fontWeight: '700', color: ngjyrat.teksti, flexShrink: 1 },
  statusi: {
    fontSize: 12,
    fontWeight: '700',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
    overflow: 'hidden',
  },
  koha: { fontSize: 14, color: ngjyrat.tekstiDyte },
  cmimi: { fontSize: 15, fontWeight: '600', color: ngjyrat.vjollceEHapur },
  anulo: {
    alignSelf: 'flex-start',
    marginTop: 6,
    borderWidth: 1,
    borderColor: ngjyrat.gabimi,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  anuloTeksti: { color: ngjyrat.gabimi, fontWeight: '700' },
  ngarkimi: { marginTop: 24 },
  gabimi: { color: ngjyrat.gabimi, marginTop: 16 },
  bosh: { color: ngjyrat.tekstiDyte, textAlign: 'center', marginTop: 32 },
});
