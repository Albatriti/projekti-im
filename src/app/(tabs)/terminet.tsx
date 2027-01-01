import { useInformacioninPublik } from '@/lib/InformacioniPublik';
import * as Haptics from 'expo-haptics';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import KerkoHyrjen from '@/components/KerkoHyrjen';
import DetajetETerminit from '@/components/terminet/DetajetETerminit';
import KartaTerminit from '@/components/terminet/KartaTerminit';
import Butoni from '@/components/ui/Butoni';
import GjendjaBosh from '@/components/ui/GjendjaBosh';
import GjendjaEGabimit from '@/components/ui/GjendjaEGabimit';
import { SkeletonKarta } from '@/components/ui/Skeleton';
import PaneliPoshte from '@/components/ui/PaneliPoshte';
import { useToast } from '@/components/ui/Toast';
import { anuloTerminin, merrArsyet, merrTerminetEMia, type MbylljaETerminit, type Termini } from '@/data/api';
import { merrShenimetEMia, type ShenimiIm } from '@/data/ndryshimi';
import { merrVleresimetEMia, type VleresimiIm } from '@/data/vleresimet';
import { neShqip } from '@/lib/gabimet';
import { sinkronizoKujtesat } from '@/lib/kujtesat';
import { useSinjaliITermineve } from '@/lib/njoftimet';
import { useSesioni } from '@/lib/sesioni';
import { tjeratNeVizite } from '@/lib/vizita';
import { krijoStilet, useTema } from '@/theme/Tema';
import { fontet, hapesira, prekjaMin, rrezja, tipografia } from '@/theme/tokenat';

type Skeda = 'ardhshme' | 'kryera' | 'anuluara';

const SKEDAT: { id: Skeda; teksti: string; boshTitulli: string; boshTeksti: string }[] = [
  {
    id: 'ardhshme',
    teksti: 'Të ardhshme',
    boshTitulli: 'Asnjë termin i ardhshëm',
    boshTeksti: 'Kur të rezervosh, termini shfaqet këtu bashkë me statusin e tij.',
  },
  {
    id: 'kryera',
    teksti: 'Të kryera',
    boshTitulli: 'Ende asnjë termin i kryer',
    boshTeksti: 'Terminet që kanë kaluar ruhen këtu, që t’i rezervosh lehtë përsëri.',
  },
  {
    id: 'anuluara',
    teksti: 'Të anuluara',
    boshTitulli: 'Asnjë termin i anuluar',
    boshTeksti: 'Këtu shfaqen terminet që anulove ti ose që salloni nuk i pranoi.',
  },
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
      <Text style={styles.titulliEkranit} accessibilityRole="header">
        Terminet e mia
      </Text>
      {perdoruesi ? (
        <ListaETermineve key={perdoruesi.id} />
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
  const ndryshimi = useSinjaliITermineve();
  const { termini, njoftimi } = useLocalSearchParams<{ termini?: string; njoftimi?: string }>();
  const hapur = useRef<string | undefined>(undefined);
  const kerkesa = useRef<AbortController | null>(null);
  const styles = useStilet();
  const { tema } = useTema();
  const n = tema.ngjyrat;
  const { emri: emriSallonit } = useInformacioninPublik();
  const [terminet, setTerminet] = useState<Termini[]>([]);
  const [arsyet, setArsyet] = useState<MbylljaETerminit[]>([]);
  const [shenimet, setShenimet] = useState<ShenimiIm[] | null>(null);
  const [vleresimet, setVleresimet] = useState<VleresimiIm[] | null>(null);
  const [skeda, setSkeda] = useState<Skeda>('ardhshme');
  const [dukeNgarkuar, setDukeNgarkuar] = useState(true);
  const [dukeRifreskuar, setDukeRifreskuar] = useState(false);
  const [gabimi, setGabimi] = useState<string | null>(null);
  const [zgjedhur, setZgjedhur] = useState<Termini | null>(null);
  const [dukeAnuluar, setDukeAnuluar] = useState(false);
  const shfaqToast = useToast();
  // Koha kur u lexuan terminet: ndan "të ardhshmet" nga "të kryerat".
  const [tani, setTani] = useState(0);

  const ngarko = useCallback(async () => {
    kerkesa.current?.abort();
    const kontrolli = new AbortController();
    kerkesa.current = kontrolli;
    try {
      setGabimi(null);
      const [lista, mbylljet, vleresime, shenime] = await Promise.all([
        merrTerminetEMia(kontrolli.signal), merrArsyet(kontrolli.signal), merrVleresimetEMia(kontrolli.signal),
        merrShenimetEMia(kontrolli.signal),
      ]);
      if (kontrolli.signal.aborted) return;
      setTerminet(lista);
      setArsyet(mbylljet);
      setVleresimet(vleresime);
      setShenimet(shenime);
      const identiteti = njoftimi ?? termini;
      const gjetur = termini && hapur.current !== identiteti ? lista.find(t => String(t.id) === termini) : undefined;
      if (gjetur) {
        hapur.current = identiteti;
        setSkeda(skedaETerminit(gjetur, Date.now()));
        setZgjedhur(gjetur);
      } else {
        setZgjedhur((e) => e ? lista.find(t => t.id === e.id) ?? null : null);
      }
      // Kujtesat ndjekin terminet: i anuluari humb kujtesën, i riu e merr.
      sinkronizoKujtesat(lista, emriSallonit);
      setTani(Date.now());
    } catch (e) {
      if (!kontrolli.signal.aborted) setGabimi(neShqip(e));
    } finally {
      if (!kontrolli.signal.aborted) { setDukeNgarkuar(false); setDukeRifreskuar(false); }
    }
  }, [termini, njoftimi, emriSallonit]);

  useFocusEffect(
    useCallback(() => {
      // Each notification revision invalidates the focused query.
      void ndryshimi;
      void ngarko();
      return () => kerkesa.current?.abort();
    }, [ngarko, ndryshimi]),
  );

  async function anulo(t: Termini, mbyll: () => void) {
    setDukeAnuluar(true);
    try {
      await anuloTerminin(t.id);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      mbyll();
      shfaqToast('Termini u anulua');
      ngarko();
    } catch (e) {
      Alert.alert('Anulimi nuk u krye', neShqip(e));
    } finally {
      setDukeAnuluar(false);
    }
  }

  const numri = (s: Skeda) => terminet.filter((t) => skedaETerminit(t, tani) === s).length;
  // Të ardhshmet: më e afërta lart. Të tjerat: më e fundit lart (siç vijnë nga databaza).
  const teSkedes = terminet.filter((t) => skedaETerminit(t, tani) === skeda);
  if (skeda === 'ardhshme') teSkedes.sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
  const aktive = SKEDAT.find((s) => s.id === skeda)!;

  return (
    <>
      <View style={styles.skedat} accessibilityRole="tablist">
        {SKEDAT.map((s) => {
          const zgjedhurSkeda = s.id === skeda;
          const sa = numri(s.id);
          return (
            <Pressable
              key={s.id}
              onPress={() => setSkeda(s.id)}
              style={[styles.skeda, zgjedhurSkeda && styles.skedaZgjedhur]}
              accessibilityRole="tab"
              accessibilityState={{ selected: zgjedhurSkeda }}
              accessibilityLabel={`${s.teksti}, ${sa}`}
            >
              <Text style={[styles.skedaTeksti, zgjedhurSkeda && styles.skedaTekstiZgjedhur]}>
                {s.teksti}
                {!dukeNgarkuar && sa > 0 ? ` · ${sa}` : ''}
              </Text>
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
        {dukeNgarkuar && (
          <View accessible accessibilityLabel="Duke u ngarkuar" accessibilityRole="progressbar">
            <SkeletonKarta />
            <SkeletonKarta />
            <SkeletonKarta />
          </View>
        )}
        {gabimi && (
          <GjendjaEGabimit
            titulli="Nuk u ngarkuan terminet"
            gabimi={gabimi}
            onProvo={() => {
              setDukeNgarkuar(true);
              ngarko();
            }}
          />
        )}

        {!dukeNgarkuar && !gabimi && teSkedes.length === 0 && (
          <GjendjaBosh ikona="kalendari" titulli={aktive.boshTitulli} teksti={aktive.boshTeksti}>
            {skeda === 'ardhshme' && (
              <Butoni teksti="Rezervo termin" ikona="kalendari" onPress={() => router.navigate('/termin-i-ri')} />
            )}
          </GjendjaBosh>
        )}

        {teSkedes.map((t) => (
          <KartaTerminit key={t.id} t={t} tani={tani} onPress={() => setZgjedhur(t)} />
        ))}
      </ScrollView>

      <PaneliPoshte dukshem={zgjedhur !== null} onMbyll={() => setZgjedhur(null)}>
        {(mbyll) =>
          zgjedhur && (
            <DetajetETerminit
              key={zgjedhur.id}
              t={zgjedhur}
              vizita={tjeratNeVizite(zgjedhur, terminet)}
              mbyllja={arsyet.find((a) => a.appointment_id === zgjedhur.id)}
              tani={tani}
              dukeAnuluar={dukeAnuluar}
              vleresimi={vleresimet?.find((v) => v.appointment_id === zgjedhur.id)}
              shenimi={shenimet?.find((x) => x.appointment_id === zgjedhur.id)?.note}
              onNdrysho={shenimet === null ? undefined : () => {
                const params = { id: String(zgjedhur.id), fillimi: zgjedhur.starts_at, emri: zgjedhur.services?.name ?? '',
                  konfirmuar: zgjedhur.status === 'konfirmuar' ? '1' : '0' };
                mbyll(() => router.push({ pathname: '/ndrysho/[id]', params }));
              }}
              pretKryerjen={vleresimet !== null && zgjedhur.status === 'konfirmuar' && !zgjedhur.completed_at
                && tani > 0 && Date.parse(zgjedhur.ends_at) <= tani}
              onVlereso={vleresimet === null || !zgjedhur.completed_at ? undefined : () => {
                const params = { id: String(zgjedhur.id), emri: zgjedhur.services?.name ?? '' };
                mbyll(() => router.push({ pathname: '/vlereso/[id]', params }));
              }}
              onAnulo={() => anulo(zgjedhur, mbyll)}
              onRezervoPerseri={() => {
                const id = zgjedhur.service_id;
                mbyll(() => router.push(`/rezervo/${id}`));
              }}
              onMbyll={() => mbyll()}
            />
          )
        }
      </PaneliPoshte>
    </>
  );
}

const useStilet = krijoStilet((n) => ({
  ekrani: { flex: 1, backgroundColor: n.sfondi },
  titulliEkranit: {
    ...tipografia.titulliEkranit,
    color: n.teksti,
    paddingHorizontal: hapesira.l,
    paddingTop: hapesira.s,
  },
  skedat: {
    flexDirection: 'row',
    marginHorizontal: hapesira.l,
    marginTop: hapesira.m,
    padding: hapesira.xxs,
    gap: hapesira.xxs,
    backgroundColor: n.siperfaqja,
    borderColor: n.kufiri,
    borderWidth: 1,
    borderRadius: rrezja.mesatare + hapesira.xxs,
  },
  skeda: { flex: 1, minHeight: prekjaMin, justifyContent: 'center', borderRadius: rrezja.mesatare, alignItems: 'center' },
  skedaZgjedhur: { backgroundColor: n.kryesorjaEButë },
  skedaTeksti: { fontSize: 13, fontFamily: fontet.mesatar, color: n.tekstiDyte },
  skedaTekstiZgjedhur: { color: n.kryesorja, fontFamily: fontet.iTrashe },
  permbajtja: { padding: hapesira.l, paddingBottom: hapesira.xxxl },
  ngarkimi: { marginTop: hapesira.xl },
  gabimi: { ...tipografia.gabimi, color: n.gabim, marginTop: hapesira.m },
}));
