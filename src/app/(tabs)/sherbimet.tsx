import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Ikona } from '@/components/Ikona';
import RreshtiSherbimit from '@/components/RreshtiSherbimit';
import Gradienti from '@/components/ui/Gradienti';
import GjendjaEGabimit from '@/components/ui/GjendjaEGabimit';
import { SkeletonLista } from '@/components/ui/Skeleton';
import { merrKategorite, merrSherbimet, type Kategoria, type Sherbimi } from '@/data/api';
import { neShqip } from '@/lib/gabimet';
import { normalizo } from '@/lib/koha';
import { pamjaEKategorise } from '@/theme/kategorite';
import { krijoStilet, useTema } from '@/theme/Tema';
import { fontet, hapesira, prekjaMin, rrezja, tipografia } from '@/theme/tokenat';

type Renditja = 'parazgjedhur' | 'cmimi' | 'kohezgjatja';
const RENDITJET: { id: Renditja; teksti: string }[] = [
  { id: 'parazgjedhur', teksti: 'Sipas sallonit' },
  { id: 'cmimi', teksti: 'Çmimi' },
  { id: 'kohezgjatja', teksti: 'Kohëzgjatja' },
];

// Shërbimet: kërkimi (edhe pa ë/ç), filtri sipas kategorisë dhe renditja. Shihet pa llogari.
export default function Sherbimet() {
  const styles = useStilet();
  const { tema } = useTema();
  const n = tema.ngjyrat;
  // Kreu mund të na dërgojë këtu me një kategori të zgjedhur: /sherbimet?kategoria=3
  const params = useLocalSearchParams<{ kategoria?: string }>();

  const [kategorite, setKategorite] = useState<Kategoria[]>([]);
  const [sherbimet, setSherbimet] = useState<Sherbimi[]>([]);
  const [dukeNgarkuar, setDukeNgarkuar] = useState(true);
  const [dukeRifreskuar, setDukeRifreskuar] = useState(false);
  const [gabimi, setGabimi] = useState<string | null>(null);
  const [kerkimi, setKerkimi] = useState('');
  const [renditja, setRenditja] = useState<Renditja>('parazgjedhur');
  // null = "Të gjitha". Zgjedhja nga Kreu vlen derisa klientja të zgjedhë vetë.
  const [zgjedhurVete, setZgjedhurVete] = useState<number | null | undefined>(undefined);
  const kategoriaId = zgjedhurVete !== undefined ? zgjedhurVete : params.kategoria ? Number(params.kategoria) : null;

  const ngarko = useCallback(async () => {
    try {
      setGabimi(null);
      const [k, s] = await Promise.all([merrKategorite(), merrSherbimet()]);
      setKategorite(k);
      setSherbimet(s);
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

  const teFiltruara = useMemo(() => {
    const k = normalizo(kerkimi);
    const lista = sherbimet.filter(
      (s) => (kategoriaId === null || s.category_id === kategoriaId) && normalizo(s.name).includes(k),
    );
    if (renditja === 'cmimi') lista.sort((a, b) => a.price - b.price);
    if (renditja === 'kohezgjatja') lista.sort((a, b) => a.duration_min - b.duration_min);
    return lista;
  }, [sherbimet, kerkimi, kategoriaId, renditja]);

  const emriKategorise = (id: number) => kategorite.find((k) => k.id === id)?.name;

  function zgjidhKategorine(id: number | null) {
    setZgjedhurVete(id);
  }

  return (
    <SafeAreaView style={styles.ekrani} edges={['top']}>
      <View style={styles.koka}>
        <Text style={styles.titulli} accessibilityRole="header">
          Shërbimet
        </Text>
        <View style={styles.kerkimi}>
          <Ikona emri="kerko" ngjyra={n.tekstiZbehte} madhesia={18} />
          <TextInput
            style={styles.kerkimiFusha}
            placeholder="Kërko manikyr, grim, ngjyrosje..."
            placeholderTextColor={n.tekstiZbehte}
            value={kerkimi}
            onChangeText={setKerkimi}
            returnKeyType="search"
            accessibilityLabel="Kërko shërbim"
          />
          {kerkimi.length > 0 && (
            <Pressable
              onPress={() => setKerkimi('')}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="Pastro kërkimin"
            >
              <Ikona emri="x" ngjyra={n.tekstiZbehte} madhesia={18} />
            </Pressable>
          )}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipat}
          style={styles.chipatJashte}
        >
          <Pressable
            onPress={() => zgjidhKategorine(null)}
            style={[styles.chip, kategoriaId === null && styles.chipAktiv]}
            accessibilityRole="button"
            accessibilityState={{ selected: kategoriaId === null }}
          >
            {kategoriaId === null && <Gradienti />}
            <Text style={[styles.chipTeksti, kategoriaId === null && styles.chipTekstiAktiv]}>Të gjitha</Text>
          </Pressable>
          {kategorite.map((k) => {
            const aktive = k.id === kategoriaId;
            const pamja = pamjaEKategorise(k.name, tema);
            return (
              <Pressable
                key={k.id}
                onPress={() => zgjidhKategorine(k.id)}
                style={[styles.chip, aktive && styles.chipAktiv]}
                accessibilityRole="button"
                accessibilityState={{ selected: aktive }}
              >
                {aktive && <Gradienti />}
                <Ikona emri={pamja.ikona} ngjyra={aktive ? n.mbiKryesoren : pamja.ngjyra} madhesia={14} />
                <Text style={[styles.chipTeksti, aktive && styles.chipTekstiAktiv]}>{k.name}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.renditja}>
          <Ikona emri="rendit" ngjyra={n.tekstiZbehte} madhesia={14} />
          {RENDITJET.map((r) => (
            <Pressable
              key={r.id}
              onPress={() => setRenditja(r.id)}
              style={styles.renditjaPrekja}
              accessibilityRole="button"
              accessibilityState={{ selected: renditja === r.id }}
            >
              <Text style={[styles.renditjaTeksti, renditja === r.id && styles.renditjaAktive]}>{r.teksti}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.lista}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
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
          <View style={styles.ngarkimi}>
            <SkeletonLista sa={6} />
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

        {!dukeNgarkuar && !gabimi && (
          <Text style={styles.numri}>
            {teFiltruara.length === 1 ? '1 shërbim' : `${teFiltruara.length} shërbime`}
          </Text>
        )}

        {teFiltruara.map((s, i) => (
          <RreshtiSherbimit
            key={s.id}
            emri={s.name}
            kategoria={emriKategorise(s.category_id)}
            minuta={s.duration_min}
            cmimi={s.price}
            iFundit={i === teFiltruara.length - 1}
            onPress={() => router.push(`/sherbimi/${s.id}`)}
          />
        ))}

        {!dukeNgarkuar && !gabimi && teFiltruara.length === 0 && (
          <View style={styles.bosh}>
            <Text style={styles.boshTitulli}>Nuk gjetëm asgjë</Text>
            <Text style={styles.boshTeksti}>
              {kerkimi ? `Asnjë shërbim nuk përputhet me “${kerkimi}”. Provo një fjalë tjetër.` : 'Kjo kategori ende s’ka shërbime.'}
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const useStilet = krijoStilet((n) => ({
  ekrani: { flex: 1, backgroundColor: n.sfondi },
  koka: { paddingHorizontal: hapesira.l, paddingTop: hapesira.s },
  titulli: { ...tipografia.titulliEkranit, color: n.teksti, marginBottom: hapesira.m },
  kerkimi: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: hapesira.s,
    minHeight: prekjaMin + 4,
    backgroundColor: n.siperfaqja,
    borderWidth: 1,
    borderColor: n.kufiri,
    borderRadius: rrezja.mesatare,
    paddingHorizontal: hapesira.m,
  },
  kerkimiFusha: { flex: 1, paddingVertical: hapesira.s, ...tipografia.teksti, color: n.teksti },
  chipatJashte: { marginHorizontal: -hapesira.l, marginTop: hapesira.m, flexGrow: 0 },
  chipat: { paddingHorizontal: hapesira.l, gap: hapesira.xs },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: hapesira.xs,
    minHeight: prekjaMin,
    paddingHorizontal: hapesira.m,
    borderRadius: rrezja.plote,
    backgroundColor: n.siperfaqja,
    borderWidth: 1,
    borderColor: n.kufiri,
    overflow: 'hidden',
  },
  chipAktiv: { backgroundColor: n.kryesorja, borderColor: 'transparent' },
  chipTeksti: { fontFamily: fontet.mesatar, fontSize: 14, color: n.teksti },
  chipTekstiAktiv: { color: n.mbiKryesoren, fontFamily: fontet.gjysmeITrashe },
  renditja: { flexDirection: 'row', alignItems: 'center', gap: hapesira.m, marginTop: hapesira.xxs },
  renditjaPrekja: { minHeight: prekjaMin, justifyContent: 'center' },
  renditjaTeksti: { ...tipografia.ndihmes, color: n.tekstiZbehte },
  renditjaAktive: { fontFamily: fontet.gjysmeITrashe, color: n.kryesorja },
  lista: { paddingHorizontal: hapesira.l, paddingBottom: hapesira.xxxl },
  numri: { ...tipografia.etiketa, color: n.tekstiZbehte, marginTop: hapesira.m, marginBottom: hapesira.xxs },
  ngarkimi: { marginTop: hapesira.xl },
  gabimi: { ...tipografia.gabimi, color: n.gabim, marginTop: hapesira.m },
  bosh: { alignItems: 'center', marginTop: hapesira.xxl, gap: hapesira.xs },
  boshTitulli: { ...tipografia.titulliSeksionit, color: n.teksti },
  boshTeksti: { ...tipografia.pershkrimi, color: n.tekstiDyte, textAlign: 'center' },
}));
