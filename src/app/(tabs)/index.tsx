import { useInformacioninPublik } from '@/lib/InformacioniPublik';
import { Image } from 'expo-image';
import { Link, router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Ikona } from '@/components/Ikona';
import InfoESallonit from '@/components/kreu/InfoESallonit';
import TerminiIArdhshem from '@/components/kreu/TerminiIArdhshem';
import { Simboli } from '@/components/Logo';
import RreshtiSherbimit from '@/components/RreshtiSherbimit';
import Butoni from '@/components/ui/Butoni';
import GjendjaEGabimit from '@/components/ui/GjendjaEGabimit';
import { SkeletonLista } from '@/components/ui/Skeleton';
import Aura from '@/components/ui/Aura';
import Gradienti from '@/components/ui/Gradienti';
import TitulliSeksionit from '@/components/ui/TitulliSeksionit';
import { KartaVleresimit, Mesatarja } from '@/components/vleresimet/PjesetEVleresimeve';
import { salloni } from '@/constants/salloni';
import {
  merrKategorite,
  merrSherbimet,
  merrProfilin,
  merrTerminetEMia,
  type Kategoria,
  type Sherbimi,
  type Termini,
} from '@/data/api';
import { merrFotot, type FotoSalloni } from '@/data/saloniPublik';
import { merrVleresimet, type Vleresimet } from '@/data/vleresimet';
import { neShqip } from '@/lib/gabimet';
import { statusiOraritPublik } from '@/lib/orariPublik';
import { pershendetja } from '@/lib/koha';
import { sinkronizoKujtesat } from '@/lib/kujtesat';
import { useSinjaliITermineve } from '@/lib/njoftimet';
import { useSesioni } from '@/lib/sesioni';
import { useTePreferuarit } from '@/lib/tePreferuarit';
import { pamjaEKategorise } from '@/theme/kategorite';
import { krijoStilet, useTema } from '@/theme/Tema';
import { fontet, hapesira, prekjaMin, rrezja, tipografia } from '@/theme/tokenat';

// Kreu: përshtypja e parë. Shihet edhe pa llogari.
// Rendi: përshëndetja → hero me "Rezervo termin" → termini i ardhshëm (nëse ka) →
// kategoritë → disa shërbime → (galeria, kur ka foto) → salloni.
export default function Kreu() {
  const styles = useStilet();
  const { tema } = useTema();
  const n = tema.ngjyrat;
  const ndryshimi = useSinjaliITermineve();
  const { perdoruesi } = useSesioni();
  const uid = perdoruesi?.id;

  const [kategorite, setKategorite] = useState<Kategoria[]>([]);
  const [sherbimet, setSherbimet] = useState<Sherbimi[]>([]);
  const [termini, setTermini] = useState<{ uid: string; vlera: Termini | null }>();
  const terminiIArdhshem = termini?.uid === uid ? termini?.vlera ?? null : null;
  const kerkesaETerminit = useRef<AbortController | null>(null);
  const [dukeNgarkuar, setDukeNgarkuar] = useState(true);
  const [dukeRifreskuar, setDukeRifreskuar] = useState(false);
  const [gabimi, setGabimi] = useState<string | null>(null);
  // Ora ruhet kur ngarkohet ekrani, për statusin "Hapur tani" dhe përshëndetjen.
  const [tani, setTani] = useState(() => new Date());
  // Emri nga profili, për përshëndetjen ("Mirëdita, Arta")
  const [profili, setEmri] = useState<{ uid: string; vlera: string | null }>();
  const emri = profili?.uid === uid ? profili?.vlera ?? null : null;
  const { ids: tePreferuarit } = useTePreferuarit();
  const { info, emri: emriSallonit, orari, pershkrimiOrarit, rifresko: rifreskoSallonin } = useInformacioninPublik();
  const [foto, setFoto] = useState<FotoSalloni[]>([]);
  const [vleresimet, setVleresimet] = useState<Vleresimet | null>(null);

  const ngarko = useCallback(async (rifreskim = false) => {
    void rifreskoSallonin(rifreskim);
    void merrFotot().then(setFoto).catch(() => {});
    void merrVleresimet({ sa: 3 }).then(setVleresimet).catch(() => {});
    try {
      setGabimi(null);
      const [k, s] = await Promise.all([merrKategorite(), merrSherbimet()]);
      setKategorite(k);
      setSherbimet(s);
      setTani(new Date());
    } catch (e) {
      setGabimi(neShqip(e));
    } finally {
      setDukeNgarkuar(false);
      setDukeRifreskuar(false);
    }
  }, [rifreskoSallonin]);

  const ngarkoTerminin = useCallback(async () => {
    kerkesaETerminit.current?.abort();
    if (!uid) return;
    const abort = new AbortController();
    kerkesaETerminit.current = abort;
    try {
      const terminet = await merrTerminetEMia(abort.signal);
      if (abort.signal.aborted) return;
      const ora = Date.now();
      const iArdhshmi = terminet
        .filter((t) => (t.status === 'ne_pritje' || t.status === 'konfirmuar') && Date.parse(t.starts_at) > ora)
        .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at))[0];
      setTermini({ uid, vlera: iArdhshmi ?? null });
      void sinkronizoKujtesat(terminet, emriSallonit);
    } catch {
      if (!abort.signal.aborted) setTermini({ uid, vlera: null });
    }
  }, [uid, emriSallonit]);

  useFocusEffect(useCallback(() => {
    void ngarko();
    return undefined;
  }, [ngarko]));

  useFocusEffect(useCallback(() => {
    if (!uid) return;
    let aktiv = true;
    void merrProfilin()
      .then((p) => { if (aktiv) setEmri({ uid, vlera: p?.emri.trim().split(/\s+/)[0] ?? null }); })
      .catch(() => { if (aktiv) setEmri({ uid, vlera: null }); });
    return () => { aktiv = false; };
  }, [uid]));

  useFocusEffect(useCallback(() => {
    // An appointment event only invalidates the signed-in appointment preview.
    void ndryshimi;
    void ngarkoTerminin();
    return () => kerkesaETerminit.current?.abort();
  }, [ngarkoTerminin, ndryshimi]));

  const statusi = statusiOraritPublik(orari, tani);
  const numriNeKategori = (id: number) => sherbimet.filter((s) => s.category_id === id).length;
  const emriKategorise = (id: number) => kategorite.find((k) => k.id === id)?.name;
  // Disa shërbime për zbulim: i pari i secilës kategori (sipas renditjes së sallonit).
  // Nuk i quajmë "më të kërkuarat", sepse për këtë s'kemi të dhëna.
  const tePreferuaratLista = sherbimet.filter((s) => tePreferuarit.has(s.id));
  const teZgjedhura = kategorite
    .map((k) => sherbimet.find((s) => s.category_id === k.id))
    .filter((s): s is Sherbimi => !!s);
  const kaFoto = salloni.fotoKryesore !== null;

  return (
    <SafeAreaView style={styles.ekrani} edges={['top']}>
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
              void ngarko(true);
              void ngarkoTerminin();
            }}
          />
        }
      >
        {/* Koka: simboli dhe emri i sallonit, llogaria djathtas */}
        <View style={styles.koka}>
          <View style={styles.marka}>
            <Simboli madhesia={30} />
            <Text style={styles.markaEmri} numberOfLines={1}>
              {emriSallonit}
            </Text>
          </View>
          {perdoruesi ? (
            <Link href="/profili" asChild>
              <Pressable style={styles.avatari} accessibilityRole="button" accessibilityLabel="Profili">
                <Text style={styles.avatariTeksti}>{perdoruesi.email.charAt(0).toUpperCase()}</Text>
              </Pressable>
            </Link>
          ) : (
            <Link href="/hyrja" asChild>
              <Pressable style={styles.hyr} accessibilityRole="button">
                <Text style={styles.hyrTeksti}>Hyr</Text>
              </Pressable>
            </Link>
          )}
        </View>

        {/* Përshëndetja */}
        <Text style={styles.pershendetja}>
          {pershendetja(tani)}
          {emri ? `, ${emri}` : ''}
        </Text>
        <Text style={styles.motoja}>Pak kohë vetëm për ty.</Text>

        {/* Hero */}
        <Animated.View entering={FadeInDown.duration(420)} style={styles.hero}>
          {salloni.fotoKryesore !== null ? (
            <>
              <Image source={salloni.fotoKryesore} style={styles.mbuloje} contentFit="cover" transition={250} />
              <View style={[styles.mbuloje, styles.heroErresimi]} />
            </>
          ) : (
            // Pa foto: kompozim tipografik, me simbolin si dekor të zbehur
            <>
              <Gradienti tejdukshmeria={tema.emri === 'errët' ? 0.16 : 0.1} />
              <Aura forca={1.6} />
              <View style={styles.heroDekori} pointerEvents="none">
                <Simboli madhesia={220} />
              </View>
            </>
          )}
          <View style={[styles.statusi, { backgroundColor: statusi.hapur ? n.suksesSfondi : n.neutralSfondi }]}>
            <View style={[styles.statusiPika, { backgroundColor: statusi.hapur ? n.sukses : n.neutral }]} />
            <Text style={[styles.statusiTeksti, { color: statusi.hapur ? n.sukses : n.tekstiDyte }]}>
              {statusi.teksti}
            </Text>
          </View>
          <Text style={[styles.heroTitulli, kaFoto && styles.mbiFoto]}>
            Bukuria fillon me pak kohë <Text style={[styles.heroKursiv, kaFoto && styles.mbiFoto]}>për veten.</Text>
          </Text>
          <Text style={[styles.heroTeksti, kaFoto && styles.mbiFoto]}>
            Shiko shërbimet dhe çmimet, zgjidh orën që të përshtatet dhe rezervo pa telefonata.
          </Text>
          <Butoni
            teksti="Rezervo termin"
            ikona="kalendari"
            onPress={() => router.navigate('/termin-i-ri')}
            style={styles.heroButoni}
          />
        </Animated.View>

        {/* Termini i ardhshëm (vetëm kur ekziston) */}
        {terminiIArdhshem && (
          <>
            <TitulliSeksionit
              titulli="Termini yt i ardhshëm"
              veprimi="Të gjitha"
              onVeprimi={() => router.navigate('/terminet')}
            />
            <TerminiIArdhshem t={terminiIArdhshem} />
          </>
        )}

        {dukeNgarkuar && (
          <View style={styles.ngarkimi}>
            <SkeletonLista sa={4} />
          </View>
        )}
        {gabimi && (
          <GjendjaEGabimit
            titulli="Nuk u ngarkuan shërbimet"
            gabimi={gabimi}
            onProvo={() => {
              setDukeNgarkuar(true);
              ngarko();
            }}
          />
        )}

        {/* Kategoritë: të çojnë te Shërbimet me filtrin e zgjedhur */}
        {kategorite.length > 0 && (
          <>
            <TitulliSeksionit titulli="Kategoritë" />
            <View style={styles.rrjeta}>
              {kategorite.map((k, i) => {
                const pamja = pamjaEKategorise(k.name, tema);
                const numri = numriNeKategori(k.id);
                return (
                  <Animated.View
                    key={k.id}
                    entering={FadeInDown.delay(120 + i * 70).duration(380)}
                    style={styles.kategoriaVendi}
                  >
                    <Pressable
                      onPress={() => router.navigate({ pathname: '/sherbimet', params: { kategoria: String(k.id) } })}
                      style={({ pressed }) => [
                        styles.kategoria,
                        { backgroundColor: pamja.sfondi },
                        pressed && styles.shtypur,
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel={`${k.name}, ${numri} shërbime`}
                    >
                      {/* Ikona e madhe e zbehur në qoshe: dekor, jo përmbajtje */}
                      <View style={styles.kategoriaDekori} pointerEvents="none">
                        <Ikona emri={pamja.ikona} ngjyra={pamja.ngjyra} madhesia={84} />
                      </View>
                      <View style={styles.kategoriaIkona}>
                        <Ikona emri={pamja.ikona} ngjyra={pamja.ngjyra} madhesia={22} />
                      </View>
                      <Text style={styles.kategoriaEmri}>{k.name}</Text>
                      <Text style={styles.kategoriaNumri}>{numri === 1 ? '1 shërbim' : `${numri} shërbime`}</Text>
                    </Pressable>
                  </Animated.View>
                );
              })}
            </View>
          </>
        )}

        {/* Të preferuarit (vetëm kur ka) */}
        {tePreferuaratLista.length > 0 && (
          <>
            <TitulliSeksionit titulli="Të preferuarit e tu" />
            {tePreferuaratLista.map((s, i) => (
              <RreshtiSherbimit
                key={s.id}
                emri={s.name}
                kategoria={emriKategorise(s.category_id)}
                minuta={s.duration_min}
                cmimi={s.price}
                iFundit={i === tePreferuaratLista.length - 1}
                onPress={() => router.push(`/sherbimi/${s.id}`)}
              />
            ))}
          </>
        )}

        {/* Disa shërbime */}
        {teZgjedhura.length > 0 && (
          <>
            <TitulliSeksionit
              titulli="Zbulo shërbimet"
              veprimi="Shiko të gjitha"
              onVeprimi={() => router.navigate('/sherbimet')}
            />
            {teZgjedhura.map((s, i) => (
              <RreshtiSherbimit
                key={s.id}
                emri={s.name}
                kategoria={emriKategorise(s.category_id)}
                minuta={s.duration_min}
                cmimi={s.price}
                iFundit={i === teZgjedhura.length - 1}
                onPress={() => router.push(`/sherbimi/${s.id}`)}
              />
            ))}
          </>
        )}

        {/* Galeria: vetëm kur salloni na jep fotot e veta */}
        {(foto.length > 0 || salloni.galeria.length > 0) && (
          <>
            <TitulliSeksionit titulli="Nga puna jonë" />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.galeria}>
              {(foto.length ? foto.map((f) => ({ uri: f.url })) : salloni.galeria).map((foto, i) => (
                <Image
                  key={i}
                  source={foto}
                  style={styles.galeriaFoto}
                  contentFit="cover"
                  transition={200}
                  accessibilityLabel={`Foto ${i + 1} nga puna e sallonit`}
                />
              ))}
            </ScrollView>
          </>
        )}

        {/* Vlerësimet: vetëm kur ka të vërteta */}
        {!!vleresimet?.count && (
          <>
            <TitulliSeksionit
              titulli="Çfarë thonë klientet"
              veprimi={vleresimet.count > vleresimet.list.length ? 'Të gjitha' : undefined}
              onVeprimi={() => router.push('/vleresimet')}
            />
            <Mesatarja v={vleresimet} />
            {vleresimet.list.map((v) => <KartaVleresimit key={v.id} v={v} />)}
          </>
        )}

        {/* Salloni */}
        <TitulliSeksionit titulli="Salloni" />
        <InfoESallonit info={info} orari={pershkrimiOrarit} />
      </ScrollView>
    </SafeAreaView>
  );
}

const useStilet = krijoStilet((n, tema) => ({
  ekrani: { flex: 1, backgroundColor: n.sfondi },
  permbajtja: { paddingHorizontal: hapesira.l, paddingTop: hapesira.xs, paddingBottom: hapesira.xxxl },
  koka: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: hapesira.xl },
  marka: { flexDirection: 'row', alignItems: 'center', gap: hapesira.xs, flexShrink: 1 },
  markaEmri: { ...tipografia.titulliIVogel, color: n.teksti, flexShrink: 1 },
  avatari: {
    width: prekjaMin,
    height: prekjaMin,
    borderRadius: prekjaMin / 2,
    backgroundColor: n.kryesorjaEButë,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatariTeksti: { ...tipografia.titulliIVogel, color: n.kryesorja },
  hyr: {
    minHeight: prekjaMin,
    paddingHorizontal: hapesira.m,
    borderRadius: rrezja.plote,
    borderWidth: 1,
    borderColor: n.kufiri,
    justifyContent: 'center',
  },
  hyrTeksti: { fontFamily: fontet.gjysmeITrashe, fontSize: 14, color: n.kryesorja },
  pershendetja: { ...tipografia.titulliEkranit, color: n.teksti },
  motoja: {
    fontFamily: fontet.serifKursiv,
    fontSize: 20,
    lineHeight: 26,
    color: tema.emri === 'errët' ? n.theksi : n.gradientiFund,
    marginTop: hapesira.xxs,
  },
  hero: {
    marginTop: hapesira.xl,
    padding: hapesira.xl,
    paddingTop: hapesira.l,
    borderRadius: rrezja.shume_e_madhe,
    backgroundColor: n.siperfaqjaENgritur,
    overflow: 'hidden',
    minHeight: 280,
    justifyContent: 'flex-end',
  },
  mbuloje: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  heroErresimi: { backgroundColor: n.erresimiIFotos },
  heroDekori: { position: 'absolute', right: -40, top: -30, opacity: tema.emri === 'errët' ? 0.12 : 0.1 },
  statusi: {
    position: 'absolute',
    top: hapesira.l,
    left: hapesira.xl,
    flexDirection: 'row',
    alignItems: 'center',
    gap: hapesira.xs,
    paddingHorizontal: hapesira.s,
    paddingVertical: hapesira.xxs,
    borderRadius: rrezja.plote,
  },
  statusiPika: { width: 7, height: 7, borderRadius: 4 },
  statusiTeksti: { ...tipografia.statusi },
  heroTitulli: { ...tipografia.titulliEkranit, color: n.teksti, marginTop: hapesira.xxxl },
  // "për veten." me kursiv trëndafili, si motoja
  heroKursiv: { fontFamily: fontet.serifKursiv, color: tema.emri === 'errët' ? n.theksi : n.gradientiFund },
  heroTeksti: { ...tipografia.pershkrimi, color: n.tekstiDyte, marginTop: hapesira.xs },
  // Teksti mbi foton e errësuar mbetet gjithmonë i çelët
  mbiFoto: { color: n.mbiFoto },
  heroButoni: { alignSelf: 'flex-start', marginTop: hapesira.l },
  ngarkimi: { marginTop: hapesira.xl },
  gabimi: { ...tipografia.gabimi, color: n.gabim, marginTop: hapesira.m },
  rrjeta: { flexDirection: 'row', flexWrap: 'wrap', gap: hapesira.s },
  kategoriaVendi: { width: '48%', flexGrow: 1 },
  kategoria: {
    minHeight: 132,
    padding: hapesira.m,
    gap: hapesira.xxs,
    borderRadius: rrezja.shume_e_madhe,
    overflow: 'hidden',
  },
  shtypur: { opacity: 0.75 },
  kategoriaDekori: { position: 'absolute', right: -14, bottom: -14, opacity: 0.16, transform: [{ rotate: '-12deg' }] },
  kategoriaIkona: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: n.siperfaqja,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: hapesira.xs,
  },
  kategoriaEmri: { ...tipografia.emriSherbimit, color: n.teksti },
  kategoriaNumri: { ...tipografia.etiketa, color: n.tekstiDyte },
  galeria: { gap: hapesira.s },
  galeriaFoto: { width: 160, height: 200, borderRadius: rrezja.e_madhe },
}));
