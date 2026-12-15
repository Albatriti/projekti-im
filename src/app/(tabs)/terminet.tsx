import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Ikona, type EmriIkones } from '@/components/Ikona';
import KerkoHyrjen from '@/components/KerkoHyrjen';
import { anuloTerminin, merrTerminetEMia, type Statusi, type Termini } from '@/data/api';
import { neShqip } from '@/lib/gabimet';
import { dataEPlote, ora } from '@/lib/koha';
import { useSesioni } from '@/lib/sesioni';
import { pamjaEKategorise } from '@/theme/kategorite';
import { krijoStilet, useTema } from '@/theme/Tema';
import { fontet, tipografia, type Ngjyrat } from '@/theme/tokenat';

// Statusi kuptohet edhe pa ngjyrë: ka gjithmonë tekst dhe ikonë.
function pamjaEStatusit(s: Statusi, n: Ngjyrat): { teksti: string; ngjyra: string; sfondi: string; ikona: EmriIkones } {
  switch (s) {
    case 'ne_pritje':
      return { teksti: 'Në pritje', ngjyra: n.pritje, sfondi: n.pritjeSfondi, ikona: 'pritje' };
    case 'konfirmuar':
      return { teksti: 'I konfirmuar', ngjyra: n.sukses, sfondi: n.suksesSfondi, ikona: 'ok' };
    case 'refuzuar':
      return { teksti: 'I refuzuar', ngjyra: n.gabim, sfondi: n.gabimSfondi, ikona: 'x' };
    case 'anuluar':
      return { teksti: 'I anuluar', ngjyra: n.neutral, sfondi: n.neutralSfondi, ikona: 'x' };
  }
}

// Karta e një termini. Butoni "Anulo" del vetëm kur jepet onAnulo dhe termini është aktiv.
function KartaTerminit({ t, onAnulo }: { t: Termini; onAnulo?: () => void }) {
  const styles = useStilet();
  const { tema } = useTema();
  const n = tema.ngjyrat;
  const s = pamjaEStatusit(t.status, n);
  const aktiv = t.status === 'ne_pritje' || t.status === 'konfirmuar';
  const pamja = pamjaEKategorise(t.services?.categories?.name, tema);
  return (
    <View style={[styles.karta, !aktiv && styles.kartaEZbehte]}>
      <View style={styles.rreshti}>
        <View style={[styles.ikona, { backgroundColor: pamja.sfondi }]}>
          <Ikona emri={pamja.ikona} ngjyra={pamja.ngjyra} madhesia={20} />
        </View>
        <View style={styles.mesi}>
          <Text style={styles.emri}>{t.services?.name ?? 'Shërbim'}</Text>
          <View style={styles.kohaRreshti}>
            <Ikona emri="kalendari" ngjyra={n.tekstiDyte} madhesia={13} />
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

type Skeda = 'ardhshme' | 'kryera' | 'anuluara';

const SKEDAT: { id: Skeda; teksti: string; bosh: string }[] = [
  { id: 'ardhshme', teksti: 'Të ardhshme', bosh: 'Nuk ke termine të ardhshme. Zgjidh një shërbim te Kreu.' },
  { id: 'kryera', teksti: 'Të kryera', bosh: 'Ende nuk ke asnjë termin të kryer.' },
  { id: 'anuluara', teksti: 'Të anuluara', bosh: 'Nuk ke asnjë termin të anuluar.' },
];

// Në cilën skedë bie një termin.
// Të anuluarat: të anuluara nga klientja ose të refuzuara nga salloni.
function skedaETerminit(t: Termini, tani: number): Skeda {
  if (t.status === 'anuluar' || t.status === 'refuzuar') return 'anuluara';
  return Date.parse(t.starts_at) > tani ? 'ardhshme' : 'kryera';
}

// Terminet e mia: shihet nga shiriti poshtë. Pa llogari: vetëm butoni "Hyr".
export default function Terminet() {
  const styles = useStilet();
  const { perdoruesi } = useSesioni();
  return (
    <SafeAreaView style={styles.ekrani} edges={['top']}>
      <Text style={styles.titulliEkranit}>Terminet e mia</Text>
      {perdoruesi ? (
        <ListaETermineve />
      ) : (
        <KerkoHyrjen
          ikona="kalendari"
          titulli="Terminet e tua do të shfaqen këtu"
          teksti="Hyr ose krijo llogari që të rezervosh një termin te salloni."
        />
      )}
    </SafeAreaView>
  );
}

function ListaETermineve() {
  const styles = useStilet();
  const { tema } = useTema();
  const n = tema.ngjyrat;
  const [terminet, setTerminet] = useState<Termini[]>([]);
  const [skeda, setSkeda] = useState<Skeda>('ardhshme');
  const [dukeNgarkuar, setDukeNgarkuar] = useState(true);
  const [dukeRifreskuar, setDukeRifreskuar] = useState(false);
  const [gabimi, setGabimi] = useState<string | null>(null);
  // Koha kur u lexuan terminet: ndan "të ardhshmet" nga "të kryerat".
  const [tani, setTani] = useState(0);

  const ngarko = useCallback(async () => {
    try {
      setGabimi(null);
      setTerminet(await merrTerminetEMia());
      setTani(Date.now());
    } catch (e) {
      setGabimi(neShqip(e));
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
            Alert.alert('Anulimi nuk u krye', neShqip(e));
          }
        },
      },
    ]);
  }

  // Të ardhshmet: më e afërta lart. Të tjerat: më e fundit lart (siç vijnë nga databaza).
  const teSkedes = terminet.filter((t) => skedaETerminit(t, tani) === skeda);
  if (skeda === 'ardhshme') teSkedes.sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
  const aktive = SKEDAT.find((s) => s.id === skeda)!;

  return (
    <>
      <View style={styles.skedat}>
        {SKEDAT.map((s) => {
          const zgjedhur = s.id === skeda;
          return (
            <Pressable
              key={s.id}
              onPress={() => setSkeda(s.id)}
              style={[styles.skeda, zgjedhur && styles.skedaZgjedhur]}
              accessibilityRole="tab"
              accessibilityState={{ selected: zgjedhur }}
            >
              <Text style={[styles.skedaTeksti, zgjedhur && styles.skedaTekstiZgjedhur]}>{s.teksti}</Text>
            </Pressable>
          );
        })}
      </View>

      <ScrollView
        contentContainerStyle={styles.permbajtja}
        refreshControl={
          <RefreshControl
            refreshing={dukeRifreskuar}
            tintColor={n.kryesorja}
            colors={[n.kryesorja]}
            progressBackgroundColor={n.siperfaqja}
            onRefresh={() => {
              setDukeRifreskuar(true);
              ngarko();
            }}
          />
        }
      >
        {dukeNgarkuar && <ActivityIndicator color={n.kryesorja} style={styles.ngarkimi} />}
        {gabimi && <Text style={styles.gabimi}>Nuk u ngarkuan terminet. {gabimi}</Text>}

        {!dukeNgarkuar && !gabimi && teSkedes.length === 0 && <Text style={styles.bosh}>{aktive.bosh}</Text>}

        {teSkedes.map((t) => (
          <KartaTerminit
            key={t.id}
            t={t}
            onAnulo={skeda === 'ardhshme' ? () => pyetPerAnulim(t) : undefined}
          />
        ))}
      </ScrollView>
    </>
  );
}

const useStilet = krijoStilet((n) => ({
  ekrani: { flex: 1, backgroundColor: n.sfondi },
  titulliEkranit: { ...tipografia.titulliEkranit, color: n.teksti, paddingHorizontal: 20, paddingTop: 12 },
  skedat: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginTop: 14,
    padding: 4,
    gap: 4,
    backgroundColor: n.siperfaqja,
    borderColor: n.kufiri,
    borderWidth: 1,
    borderRadius: 16,
  },
  skeda: { flex: 1, paddingVertical: 9, borderRadius: 12, alignItems: 'center' },
  skedaZgjedhur: { backgroundColor: n.kryesorja },
  skedaTeksti: { fontSize: 13, fontFamily: fontet.gjysmeITrashe, color: n.tekstiDyte },
  skedaTekstiZgjedhur: { color: n.mbiKryesoren },
  permbajtja: { padding: 20, paddingBottom: 40 },
  karta: {
    backgroundColor: n.siperfaqja,
    borderColor: n.kufiri,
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
  emri: { fontSize: 16, fontFamily: fontet.iTrashe, color: n.teksti },
  kohaRreshti: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  koha: { fontFamily: fontet.normal, fontSize: 13, color: n.tekstiDyte, flexShrink: 1 },
  cmimi: { fontSize: 16, fontFamily: fontet.iTrashe, color: n.teksti },
  poshte: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  statusi: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  statusiTeksti: { fontSize: 12, fontFamily: fontet.iTrashe },
  anulo: {
    borderWidth: 1,
    borderColor: n.kufiri,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  anuloTeksti: { color: n.gabim, fontFamily: fontet.iTrashe, fontSize: 13 },
  ngarkimi: { marginTop: 24 },
  gabimi: { color: n.gabim, marginTop: 16 },
  bosh: { color: n.tekstiDyte, textAlign: 'center', marginTop: 32 },
}));
