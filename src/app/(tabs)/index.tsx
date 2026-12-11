import { Link, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Ikona } from '@/components/Ikona';
import RreshtiSherbimit from '@/components/RreshtiSherbimit';
import { ngjyrat, pamjaEKategorise } from '@/constants/ngjyrat';
import { salloni } from '@/constants/salloni';
import { merrKategorite, merrSherbimet, type Kategoria, type Sherbimi } from '@/data/api';
import { statusiISallonit } from '@/lib/koha';
import { useSesioni } from '@/lib/sesioni';

// Kreu: salloni dhe shërbimet e tij. Shihet edhe pa llogari.
export default function Kreu() {
  const { perdoruesi } = useSesioni();
  const [kategorite, setKategorite] = useState<Kategoria[]>([]);
  const [sherbimet, setSherbimet] = useState<Sherbimi[]>([]);
  const [dukeNgarkuar, setDukeNgarkuar] = useState(true);
  const [dukeRifreskuar, setDukeRifreskuar] = useState(false);
  const [gabimi, setGabimi] = useState<string | null>(null);
  const [statusi, setStatusi] = useState(() => statusiISallonit());

  const [kerkimi, setKerkimi] = useState('');
  // null = "Të gjitha"
  const [kategoriaId, setKategoriaId] = useState<number | null>(null);

  const ngarko = useCallback(async () => {
    try {
      setGabimi(null);
      const [k, s] = await Promise.all([merrKategorite(), merrSherbimet()]);
      setKategorite(k);
      setSherbimet(s);
      setStatusi(statusiISallonit());
    } catch (e) {
      setGabimi(e instanceof Error ? e.message : 'Diçka shkoi keq.');
    } finally {
      setDukeNgarkuar(false);
      setDukeRifreskuar(false);
    }
  }, []);

  // Ngarkon sa herë që ekrani shfaqet, p.sh. kur mbyllet hyrja.
  useFocusEffect(
    useCallback(() => {
      ngarko();
    }, [ngarko]),
  );

  const teFiltruara = sherbimet.filter((s) => {
    const perputhetKategoria = kategoriaId === null || s.category_id === kategoriaId;
    const perputhetEmri = s.name.toLowerCase().includes(kerkimi.trim().toLowerCase());
    return perputhetKategoria && perputhetEmri;
  });

  const emriKategorise = (id: number) => kategorite.find((k) => k.id === id)?.name;

  return (
    <SafeAreaView style={styles.ekrani} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.permbajtja}
        keyboardShouldPersistTaps="handled"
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
        {/* Shiriti i sipërm: logo e sallonit majtas, llogaria djathtas */}
        <View style={styles.shiriti}>
          <View style={styles.logo}>
            <Text style={styles.logoTeksti}>{salloni.emri.charAt(0)}</Text>
          </View>
          {perdoruesi ? (
            // Me llogari: rrethi me shkronjën e parë të email-it, të çon te Profili.
            <Link href="/profili" asChild>
              <Pressable style={styles.avatari} accessibilityRole="button" accessibilityLabel="Profili">
                <Text style={styles.avatariTeksti}>{perdoruesi.email.charAt(0).toUpperCase()}</Text>
              </Pressable>
            </Link>
          ) : (
            <Link href="/hyrja" asChild>
              <Pressable style={styles.pill} accessibilityRole="button">
                <Ikona emri="perdoruesi" ngjyra={ngjyrat.vjollceEHapur} madhesia={16} />
                <Text style={styles.pillTeksti}>Hyr</Text>
              </Pressable>
            </Link>
          )}
        </View>

        {/* Salloni */}
        <Text style={styles.mireseerdhe}>Mirë se erdhe te</Text>
        <Text style={styles.sallonEmri}>{salloni.emri}</Text>
        <View style={styles.etiketat}>
          <View style={[styles.statusi, !statusi.hapur && styles.statusiMbyllur]}>
            <Text style={[styles.statusiTeksti, !statusi.hapur && styles.statusiTekstiMbyllur]}>
              {statusi.teksti}
            </Text>
          </View>
          <View style={styles.vendi}>
            <Ikona emri="vendi" ngjyra={ngjyrat.tekstiDyte} madhesia={14} />
            <Text style={styles.vendiTeksti}>{salloni.qyteti}</Text>
          </View>
        </View>

        {!perdoruesi && (
          <Text style={styles.shenim}>Shërbimet i sheh pa llogari. Për të rezervuar duhet të hysh.</Text>
        )}

        {/* Kërkimi */}
        <View style={styles.kerkimi}>
          <Ikona emri="kerko" ngjyra={ngjyrat.tekstiZbehte} madhesia={18} />
          <TextInput
            style={styles.kerkimiFusha}
            placeholder="Kërko manikyr, grim..."
            placeholderTextColor={ngjyrat.tekstiZbehte}
            value={kerkimi}
            onChangeText={setKerkimi}
          />
        </View>

        {/* Kategoritë */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.kategorite}
          style={styles.kategoriteJashte}
        >
          <Pressable
            onPress={() => setKategoriaId(null)}
            style={[styles.chip, kategoriaId === null && styles.chipAktiv]}
          >
            <Text style={[styles.chipTeksti, kategoriaId === null && styles.chipTekstiAktiv]}>Të gjitha</Text>
          </Pressable>
          {kategorite.map((k) => {
            const aktive = k.id === kategoriaId;
            const pamja = pamjaEKategorise(k.name);
            return (
              <Pressable
                key={k.id}
                onPress={() => setKategoriaId(k.id)}
                style={[styles.chip, aktive && styles.chipAktiv]}
              >
                <Ikona emri={pamja.ikona} ngjyra={aktive ? ngjyrat.mbiVjollce : pamja.ngjyra} madhesia={15} />
                <Text style={[styles.chipTeksti, aktive && styles.chipTekstiAktiv]}>{k.name}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <Text style={styles.seksioni}>Shërbimet</Text>

        {dukeNgarkuar && <ActivityIndicator style={styles.ngarkimi} color={ngjyrat.vjollceEHapur} />}

        {gabimi && <Text style={styles.gabimi}>Nuk u lidh dot me databazën: {gabimi}</Text>}

        {teFiltruara.map((s, i) => (
          <RreshtiSherbimit
            key={s.id}
            emri={s.name}
            kategoria={emriKategorise(s.category_id)}
            minuta={s.duration_min}
            cmimi={s.price}
            iFundit={i === teFiltruara.length - 1}
            // Pa llogari: së pari hyrja. Me llogari: direkt te rezervimi.
            onPress={() => router.push(perdoruesi ? `/rezervo/${s.id}` : '/hyrja')}
          />
        ))}

        {!dukeNgarkuar && !gabimi && teFiltruara.length === 0 && (
          <Text style={styles.bosh}>Nuk u gjet asnjë shërbim.</Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  ekrani: { flex: 1, backgroundColor: ngjyrat.sfondi },
  permbajtja: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 40 },
  shiriti: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 22 },
  logo: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: ngjyrat.vjollce,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoTeksti: { color: ngjyrat.mbiVjollce, fontSize: 18, fontWeight: '700' },
  avatari: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: ngjyrat.siperfaqja,
    borderWidth: 1,
    borderColor: ngjyrat.kufiri,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatariTeksti: { color: ngjyrat.vjollceEHapur, fontSize: 16, fontWeight: '700' },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: ngjyrat.siperfaqja,
    borderWidth: 1,
    borderColor: ngjyrat.kufiri,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  pillTeksti: { color: ngjyrat.vjollceEHapur, fontWeight: '600', fontSize: 14 },
  mireseerdhe: { fontSize: 14, color: ngjyrat.tekstiDyte },
  sallonEmri: { fontSize: 30, fontWeight: '800', color: ngjyrat.teksti, marginTop: 2, marginBottom: 10 },
  etiketat: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 18 },
  statusi: {
    backgroundColor: 'rgba(52,211,153,0.12)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  statusiMbyllur: { backgroundColor: 'rgba(248,113,113,0.12)' },
  statusiTeksti: { color: ngjyrat.suksesi, fontSize: 12, fontWeight: '600' },
  statusiTekstiMbyllur: { color: ngjyrat.gabimi },
  vendi: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  vendiTeksti: { color: ngjyrat.tekstiDyte, fontSize: 13 },
  shenim: { color: ngjyrat.tekstiDyte, fontSize: 13, marginBottom: 12 },
  kerkimi: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: ngjyrat.siperfaqja,
    borderWidth: 1,
    borderColor: ngjyrat.kufiri,
    borderRadius: 16,
    paddingHorizontal: 14,
  },
  kerkimiFusha: { flex: 1, paddingVertical: 13, fontSize: 16, color: ngjyrat.teksti },
  kategoriteJashte: { marginHorizontal: -20, marginTop: 14, marginBottom: 8 },
  kategorite: { paddingHorizontal: 20, gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: ngjyrat.siperfaqja,
    borderWidth: 1,
    borderColor: ngjyrat.kufiri,
  },
  chipAktiv: { backgroundColor: ngjyrat.vjollce, borderColor: ngjyrat.vjollce },
  chipTeksti: { fontSize: 14, color: ngjyrat.teksti },
  chipTekstiAktiv: { color: ngjyrat.mbiVjollce, fontWeight: '600' },
  seksioni: { fontSize: 18, fontWeight: '700', color: ngjyrat.teksti, marginTop: 12, marginBottom: 2 },
  ngarkimi: { marginTop: 24 },
  gabimi: { color: ngjyrat.gabimi, marginTop: 16 },
  bosh: { textAlign: 'center', color: ngjyrat.tekstiDyte, marginTop: 24 },
});
