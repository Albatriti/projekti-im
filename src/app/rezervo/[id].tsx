import { useInformacioninPublik } from '@/lib/InformacioniPublik';
import OraretAlternative from '@/components/rezervo/OraretAlternative';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, BackHandler, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Ikona, type EmriIkones } from '@/components/Ikona';
import HapatERezervimit from '@/components/rezervo/HapatERezervimit';
import Butoni from '@/components/ui/Butoni';
import GjendjaEGabimit from '@/components/ui/GjendjaEGabimit';
import Gradienti from '@/components/ui/Gradienti';
import { Skeleton } from '@/components/ui/Skeleton';
import { formatoEuro } from '@/lib/cmimiTerminit';
import { salloni } from '@/constants/salloni';
import { merrOraretEZena, merrSherbimin, rezervo, type SherbimiMeKategori } from '@/data/api';
import { oraretNgaServeri } from '@/data/oraret';
import { ditaESallonit, oraESallonit, shtoDite } from '@/lib/oraSallonit';
import { neShqip } from '@/lib/gabimet';
import {
  dataShkurt,
  ditaShkurt,
  ditetEPunes,
  emriDites,
  kohezgjatja,
  muajiDheViti,
  ora,
  orariIDites,
  oraretELira,
  pjesaEDites,
  type Intervali,
  type PjesaEDites,
} from '@/lib/koha';
import { useSesioni } from '@/lib/sesioni';
import { pamjaEKategorise } from '@/theme/kategorite';
import { krijoStilet, useTema } from '@/theme/Tema';
import { fontet, hapesira, prekjaMin, rrezja, tipografia } from '@/theme/tokenat';

type Hapi = 2 | 3 | 4;

const PJESET: { emri: PjesaEDites; ikona: EmriIkones }[] = [
  { emri: 'Paradite', ikona: 'dielli' },
  { emri: 'Pasdite', ikona: 'ora' },
  { emri: 'Mbrëmje', ikona: 'hena' },
];

// Rezervimi në hapa: (1 shërbimi, zgjedhur më parë) → 2 dita → 3 ora → 4 përmbledhja.
// Shihet edhe pa llogari: hyrja kërkohet vetëm në fund. Kur klientja hyn, ky ekran
// mbetet i hapur poshtë hyrjes, prandaj dita dhe ora e zgjedhur nuk humbin.
export default function Rezervo() {
  const styles = useStilet();
  const { emri: emriSallonit } = useInformacioninPublik();
  const { tema } = useTema();
  const n = tema.ngjyrat;
  const { perdoruesi } = useSesioni();
  const { id } = useLocalSearchParams<{ id: string }>();
  const ditetLokale = useMemo(() => ditetEPunes(), []);
  const [server, setServer] = useState(false);
  const [oraretServer, setOraretServer] = useState(new Map<number, Date[]>());
  const ditaFillestare = useMemo(() => ditaESallonit(), []);
  const ditetESallonit = useMemo(() => Array.from({ length: salloni.diteParaprakisht },
    (_, i) => new Date(shtoDite(ditaFillestare, i) + 'T12:00:00')), [ditaFillestare]);
  const ditet = server ? ditetESallonit : ditetLokale;
  const oraEkranit = (d: Date) => server ? oraESallonit(d.toISOString()) : ora(d);
  const ditaEkranit = (d: Date) => server ? new Date(ditaESallonit(d) + 'T12:00:00') : d;

  const [hapi, setHapi] = useState<Hapi>(2);
  const [sherbimi, setSherbimi] = useState<SherbimiMeKategori | null>(null);
  const [teZena, setTeZena] = useState<Intervali[]>([]);
  const [dita, setDita] = useState<Date | null>(null);
  const [oraZgjedhur, setOraZgjedhur] = useState<Date | null>(null);
  const [dukeNgarkuar, setDukeNgarkuar] = useState(true);
  const [dukeRuajtur, setDukeRuajtur] = useState(false);
  const [gabimi, setGabimi] = useState<string | null>(null);

  const lexoOraret = useCallback(async (s: SherbimiMeKategori) => {
    try {
      const rezultatet = await oraretNgaServeri(s.id, ditaFillestare, salloni.diteParaprakisht);
      if (rezultatet !== null) {
        const harta = new Map<number, Date[]>();
        for (const r of rezultatet) {
          const dita = new Date(r.day + 'T12:00:00').getTime();
          const oret = harta.get(dita) ?? [];
          oret.push(new Date(r.starts_at));
          harta.set(dita, oret);
        }
        setOraretServer(harta);
        setServer(true);
      } else {
        setServer(false);
        if (ditetLokale.length) setTeZena(await merrOraretEZena(s.category_id,
          orariIDites(ditetLokale[0]).hapet, orariIDites(ditetLokale[ditetLokale.length-1]).mbyllet));
      }
      setGabimi(null);
    } catch (e) {
      setGabimi(neShqip(e));
    } finally {
      setDukeNgarkuar(false);
    }
  }, [ditaFillestare, ditetLokale]);

  const ngarkoSherbimin = useCallback(() => {
    merrSherbimin(Number(id))
      .then((s) => {
        setSherbimi(s);
        void lexoOraret(s);
      })
      .catch((e) => {
        setGabimi(neShqip(e));
        setDukeNgarkuar(false);
      });
  }, [id, lexoOraret]);

  useEffect(ngarkoSherbimin, [ngarkoSherbimin]);

  function provoPerseri() {
    setGabimi(null);
    setDukeNgarkuar(true);
    if (sherbimi) void lexoOraret(sherbimi);
    else ngarkoSherbimin();
  }

  // Butoni "mbrapa" i Android-it kthen një hap, jo jashtë rezervimit.
  useEffect(() => {
    const abonimi = BackHandler.addEventListener('hardwareBackPress', () => {
      if (hapi === 2) return false;
      setHapi((h) => (h - 1) as Hapi);
      return true;
    });
    return () => abonimi.remove();
  }, [hapi]);

  // Oraret e lira për çdo ditë (llogariten në telefon nga oraret e zëna).
  const liraSipasDites = useMemo(() => {
    if (server) return oraretServer;
    const harta = new Map<number, Date[]>();
    if (sherbimi) for (const d of ditet) harta.set(d.getTime(), oraretELira(d, sherbimi.duration_min, teZena));
    return harta;
  }, [ditet, sherbimi, teZena, server, oraretServer]);

  const lira = dita ? (liraSipasDites.get(dita.getTime()) ?? []) : [];
  const fundi = oraZgjedhur && sherbimi ? new Date(oraZgjedhur.getTime() + sherbimi.duration_min * 60_000) : null;
  const pamja = pamjaEKategorise(sherbimi?.categories?.name, tema);

  function zgjidhDiten(d: Date) {
    setDita(d);
    setOraZgjedhur(null);
    setHapi(3);
  }

  function zgjidhOren(o: Date) {
    Haptics.selectionAsync().catch(() => {});
    setOraZgjedhur(o);
  }

  async function konfirmo() {
    if (!sherbimi || !oraZgjedhur) return;
    // Pa llogari: hyrja hapet sipër këtij ekrani; pas hyrjes kthehesh këtu me gjithçka të zgjedhur.
    if (!perdoruesi) {
      router.push('/hyrja');
      return;
    }
    setDukeRuajtur(true);
    try {
      await rezervo(sherbimi, oraZgjedhur);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      router.replace({
        pathname: '/termini-u-dergua',
        params: {
          emri: sherbimi.name,
          kategoria: sherbimi.categories?.name ?? '',
          fillimi: oraZgjedhur.toISOString(),
          zonaSallonit: server ? '1' : '0',
          minuta: String(sherbimi.duration_min),
          cmimi: String(sherbimi.price),
        },
      });
    } catch (e) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      Alert.alert('Rezervimi nuk u krye',
        e && typeof e === 'object' && 'code' in e && e.code === 'PT422'
          ? 'Ora nuk është më e lirë në orarin e sallonit.' : neShqip(e));
      // Ndoshta dikush e zuri orën ndërkohë: rifreskohen oraret dhe kthehemi te zgjedhja e orës.
      setOraZgjedhur(null);
      setHapi(3);
      setDukeNgarkuar(true);
      void lexoOraret(sherbimi);
    } finally {
      setDukeRuajtur(false);
    }
  }

  if (ditet.length === 0) {
    return <Text style={styles.bosh}>Salloni nuk ka ditë pune në javët në vijim.</Text>;
  }

  // Ditët, të ndara sipas muajit
  const muajt: { titulli: string; ditet: Date[] }[] = [];
  for (const d of ditet) {
    const titulli = muajiDheViti(d);
    const iFundit = muajt[muajt.length - 1];
    if (iFundit?.titulli === titulli) iFundit.ditet.push(d);
    else muajt.push({ titulli, ditet: [d] });
  }

  return (
    <View style={styles.ekrani}>
      <ScrollView contentContainerStyle={styles.permbajtja}>
        <HapatERezervimit hapi={hapi} onZgjidh={setHapi} />

        {/* Shërbimi i zgjedhur (hapi 1) */}
        {sherbimi && (
          <View style={styles.sherbimi}>
            <View style={[styles.ikona, { backgroundColor: pamja.sfondi }]}>
              <Ikona emri={pamja.ikona} ngjyra={pamja.ngjyra} madhesia={22} />
            </View>
            <View style={styles.mesi}>
              <Text style={styles.sherbimiEmri}>{sherbimi.name}</Text>
              <Text style={styles.sherbimiInfo}>
                {kohezgjatja(sherbimi.duration_min)} · {formatoEuro(sherbimi.price)}
              </Text>
            </View>
          </View>
        )}

        {dukeNgarkuar && (
          <View style={styles.ngarkimi} accessible accessibilityLabel="Duke u ngarkuar oraret">
            <Skeleton gjeresia="60%" lartesia={28} />
            <View style={styles.rrjeta}>
              {Array.from({ length: 8 }, (_, i) => (
                <Skeleton key={i} gjeresia="23%" lartesia={76} rrezja={16} />
              ))}
            </View>
          </View>
        )}
        {gabimi && <GjendjaEGabimit titulli="Nuk u ngarkuan oraret" gabimi={gabimi} onProvo={provoPerseri} />}

        {/* Hapi 2: dita */}
        {!dukeNgarkuar && !gabimi && hapi === 2 && (
          <>
            <Text style={styles.titulli} accessibilityRole="header">
              Cila ditë të vjen mirë?
            </Text>
            {muajt.map((m) => (
              <View key={m.titulli}>
                <Text style={styles.muaji}>{m.titulli}</Text>
                <View style={styles.rrjeta}>
                  {m.ditet.map((d) => {
                    const numri = liraSipasDites.get(d.getTime())?.length ?? 0;
                    const plot = numri === 0;
                    const aktive = dita?.getTime() === d.getTime();
                    return (
                      <Pressable
                        key={d.getTime()}
                        onPress={() => zgjidhDiten(d)}
                        disabled={plot && !server}
                        style={[styles.dita, aktive && styles.aktive, plot && styles.plot]}
                        accessibilityRole="button"
                        accessibilityState={{ selected: aktive, disabled: plot && !server }}
                        accessibilityLabel={`${emriDites(d)}, ${dataShkurt(d)}, ${plot ? 'e zënë' : `${numri} orë të lira`}`}
                      >
                        {aktive && <Gradienti />}
                        <Text style={[styles.ditaEmri, aktive && styles.tekstAktiv]}>{ditaShkurt(d)}</Text>
                        <Text style={[styles.ditaData, aktive && styles.tekstAktiv]}>{d.getDate()}</Text>
                        <Text style={[styles.ditaLira, aktive && styles.tekstAktiv]}>
                          {plot ? 'Plot' : `${numri} të lira`}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ))}
          </>
        )}

        {/* Hapi 3: ora */}
        {!dukeNgarkuar && !gabimi && hapi === 3 && dita && (
          <>
            <Text style={styles.titulli} accessibilityRole="header">
              Në çfarë ore?
            </Text>
            <Text style={styles.nentitulli}>
              {emriDites(dita)}, {dataShkurt(dita)}
            </Text>
            {lira.length === 0 && (
                            <View>
                <Text style={styles.bosh}>Nuk ka orë të lira këtë ditë.</Text>
                {sherbimi && server && <OraretAlternative key={dita.getTime()} service={sherbimi.id}
                  day={dita.getFullYear() + '-' + String(dita.getMonth()+1).padStart(2,'0') + '-' + String(dita.getDate()).padStart(2,'0')}
                  zgjidh={(ora) => {
                    setDita(new Date(ditaESallonit(ora) + 'T12:00:00'));
                    setOraZgjedhur(ora);
                    setHapi(4);
                  }}/>}
              </View>
            )}
            {PJESET.map((p) => {
              const oret = lira.filter((o) => pjesaEDites(server ? new Date('2000-01-01T' + oraEkranit(o) + ':00') : o) === p.emri);
              if (oret.length === 0) return null;
              return (
                <View key={p.emri}>
                  <View style={styles.pjesa}>
                    <Ikona emri={p.ikona} ngjyra={n.tekstiDyte} madhesia={14} />
                    <Text style={styles.pjesaEmri}>{p.emri}</Text>
                  </View>
                  <View style={styles.oraret}>
                    {oret.map((o) => {
                      const aktive = oraZgjedhur?.getTime() === o.getTime();
                      return (
                        <Pressable
                          key={o.getTime()}
                          onPress={() => zgjidhOren(o)}
                          style={[styles.ora, aktive && styles.aktive]}
                          accessibilityRole="button"
                          accessibilityState={{ selected: aktive }}
                          accessibilityLabel={`Ora ${oraEkranit(o)}`}
                        >
                          {aktive && <Gradienti />}
                          <Text style={[styles.oraTeksti, aktive && styles.tekstAktiv]}>{oraEkranit(o)}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              );
            })}
          </>
        )}

        {/* Hapi 4: përmbledhja */}
        {hapi === 4 && sherbimi && oraZgjedhur && fundi && (
          <>
            <Text style={styles.titulli} accessibilityRole="header">
              Kontrollo dhe konfirmo
            </Text>
            <View style={styles.permbledhja}>
              <Rreshti
                ikona="kalendari"
                titulli="Dita"
                vlera={`${emriDites(ditaEkranit(oraZgjedhur))}, ${dataShkurt(ditaEkranit(oraZgjedhur))}`}
              />
              <Rreshti ikona="ora" titulli="Ora" vlera={`${oraEkranit(oraZgjedhur)} – ${oraEkranit(fundi)}`} />
              <Rreshti ikona="shkendija" titulli="Kohëzgjatja" vlera={kohezgjatja(sherbimi.duration_min)} />
              <Rreshti ikona="vendi" titulli="Vendi" vlera={`${emriSallonit}, ${salloni.qyteti}`} />
              <View style={styles.totali}>
                <Text style={styles.totaliTitulli}>Çmimi</Text>
                <Text style={styles.totaliVlera}>{formatoEuro(sherbimi.price)}</Text>
              </View>
            </View>
            <View style={styles.shenim}>
              <Ikona emri="pritje" ngjyra={n.kryesorja} madhesia={18} />
              <Text style={styles.shenimTeksti}>
                Salloni e konfirmon terminin dhe statusin e sheh te Terminet. Pagesa bëhet në sallon.
              </Text>
            </View>
            {!perdoruesi && (
              <View style={styles.shenim}>
                <Ikona emri="perdoruesi" ngjyra={n.kryesorja} madhesia={18} />
                <Text style={styles.shenimTeksti}>Për ta dërguar duhet të hysh. Dita dhe ora që zgjodhe ruhen.</Text>
              </View>
            )}
          </>
        )}
      </ScrollView>

      {/* Paneli poshtë: veprimi i hapit */}
      {hapi > 2 && (
        <SafeAreaView edges={['bottom']} style={styles.paneliJashte}>
          <View style={styles.paneli}>
            <View style={styles.mesi}>
              {oraZgjedhur && fundi ? (
                <>
                  <Text style={styles.paneliDita}>
                    {emriDites(ditaEkranit(oraZgjedhur))}, {dataShkurt(ditaEkranit(oraZgjedhur))}
                  </Text>
                  <Text style={styles.paneliOra}>
                    {oraEkranit(oraZgjedhur)} – {oraEkranit(fundi)}
                  </Text>
                </>
              ) : (
                <Text style={styles.paneliDita}>Zgjidh një orë</Text>
              )}
            </View>
            {hapi === 3 ? (
              <Butoni teksti="Vazhdo" joAktiv={!oraZgjedhur} onPress={() => setHapi(4)} />
            ) : (
              <Butoni
                teksti={perdoruesi ? 'Konfirmo' : 'Hyr dhe konfirmo'}
                dukeNgarkuar={dukeRuajtur}
                onPress={konfirmo}
              />
            )}
          </View>
        </SafeAreaView>
      )}
    </View>
  );
}

function Rreshti({ ikona, titulli, vlera }: { ikona: EmriIkones; titulli: string; vlera: string }) {
  const styles = useStilet();
  const n = useTema().tema.ngjyrat;
  return (
    <View style={styles.rreshti}>
      <Ikona emri={ikona} ngjyra={n.tekstiDyte} madhesia={18} />
      <Text style={styles.rreshtiTitulli}>{titulli}</Text>
      <Text style={styles.rreshtiVlera}>{vlera}</Text>
    </View>
  );
}

const useStilet = krijoStilet((n) => ({
  ekrani: { flex: 1, backgroundColor: n.sfondi },
  permbajtja: { padding: hapesira.l, paddingBottom: hapesira.xxxl },
  sherbimi: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: hapesira.s,
    marginTop: hapesira.l,
    padding: hapesira.s,
    borderRadius: rrezja.e_madhe,
    backgroundColor: n.siperfaqja,
    borderWidth: 1,
    borderColor: n.kufiri,
  },
  ikona: { width: 44, height: 44, borderRadius: rrezja.mesatare, alignItems: 'center', justifyContent: 'center' },
  mesi: { flex: 1, gap: hapesira.xxs },
  sherbimiEmri: { ...tipografia.emriSherbimit, color: n.teksti },
  sherbimiInfo: { ...tipografia.pershkrimi, color: n.tekstiDyte },
  ngarkimi: { marginTop: hapesira.xl, gap: hapesira.m },
  gabimi: { ...tipografia.gabimi, color: n.gabim, marginTop: hapesira.m },
  bosh: { ...tipografia.pershkrimi, color: n.tekstiDyte, textAlign: 'center', marginTop: hapesira.l },
  titulli: { ...tipografia.titulliEkranit, fontSize: 28, lineHeight: 32, color: n.teksti, marginTop: hapesira.xl },
  nentitulli: { ...tipografia.teksti, color: n.tekstiDyte, marginTop: hapesira.xxs },
  muaji: { ...tipografia.mbititull, color: n.tekstiDyte, marginTop: hapesira.l, marginBottom: hapesira.xs },
  rrjeta: { flexDirection: 'row', flexWrap: 'wrap', gap: hapesira.xs },
  dita: {
    width: '23%',
    paddingVertical: hapesira.s,
    alignItems: 'center',
    borderRadius: rrezja.e_madhe,
    backgroundColor: n.siperfaqja,
    borderWidth: 1,
    borderColor: n.kufiri,
    overflow: 'hidden',
  },
  plot: { opacity: 0.4 },
  ditaEmri: { ...tipografia.etiketa, color: n.tekstiDyte },
  ditaData: { fontFamily: fontet.serif, fontSize: 24, lineHeight: 28, color: n.teksti },
  ditaLira: { fontFamily: fontet.mesatar, fontSize: 10, color: n.tekstiZbehte },
  pjesa: { flexDirection: 'row', alignItems: 'center', gap: hapesira.xs, marginTop: hapesira.l, marginBottom: hapesira.xs },
  pjesaEmri: { ...tipografia.mbititull, color: n.tekstiDyte },
  oraret: { flexDirection: 'row', flexWrap: 'wrap', gap: hapesira.xs },
  ora: {
    width: '23%',
    minHeight: prekjaMin,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: rrezja.mesatare,
    borderWidth: 1,
    borderColor: n.kufiri,
    backgroundColor: n.siperfaqja,
    overflow: 'hidden',
  },
  oraTeksti: { fontFamily: fontet.gjysmeITrashe, fontSize: 15, color: n.teksti },
  aktive: { backgroundColor: n.kryesorja, borderColor: 'transparent' },
  tekstAktiv: { color: n.mbiKryesoren },
  permbledhja: {
    marginTop: hapesira.m,
    padding: hapesira.m,
    gap: hapesira.s,
    borderRadius: rrezja.shume_e_madhe,
    backgroundColor: n.siperfaqja,
    borderWidth: 1,
    borderColor: n.kufiri,
  },
  rreshti: { flexDirection: 'row', alignItems: 'center', gap: hapesira.s },
  rreshtiTitulli: { ...tipografia.pershkrimi, color: n.tekstiDyte, width: 92 },
  rreshtiVlera: { flex: 1, fontFamily: fontet.gjysmeITrashe, fontSize: 15, color: n.teksti },
  totali: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginTop: hapesira.xs,
    paddingTop: hapesira.s,
    borderTopWidth: 1,
    borderTopColor: n.kufiri,
  },
  totaliTitulli: { ...tipografia.emriSherbimit, color: n.teksti },
  totaliVlera: { fontFamily: fontet.serif, fontSize: 28, lineHeight: 32, color: n.teksti },
  shenim: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: hapesira.xs,
    marginTop: hapesira.s,
    padding: hapesira.s,
    borderRadius: rrezja.mesatare,
    backgroundColor: n.kryesorjaEButë,
  },
  shenimTeksti: { flex: 1, fontFamily: fontet.mesatar, fontSize: 13, lineHeight: 18, color: n.teksti },
  paneliJashte: { backgroundColor: n.siperfaqja, borderTopWidth: 1, borderTopColor: n.kufiri },
  paneli: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: hapesira.m,
    paddingHorizontal: hapesira.l,
    paddingVertical: hapesira.s,
  },
  paneliDita: { ...tipografia.etiketa, color: n.tekstiDyte },
  paneliOra: { ...tipografia.cmimi, color: n.teksti },
}));
