import { router, useFocusEffect } from 'expo-router';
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
import Karta from '../components/Karta';
import { merrKategorite, merrSherbimet, type Kategoria, type Sherbimi } from '../data/api';
import { ngjyrat } from '@/constants/ngjyrat';
import { salloni } from '@/constants/salloni';
import { useSesioni } from '@/lib/sesioni';

// Kreu: salloni dhe shërbimet e tij. Shihet edhe pa llogari.
export default function Kreu() {
  const { perdoruesi } = useSesioni();
  const [kategorite, setKategorite] = useState<Kategoria[]>([]);
  const [sherbimet, setSherbimet] = useState<Sherbimi[]>([]);
  const [dukeNgarkuar, setDukeNgarkuar] = useState(true);
  const [dukeRifreskuar, setDukeRifreskuar] = useState(false);
  const [gabimi, setGabimi] = useState<string | null>(null);

  const [kerkimi, setKerkimi] = useState('');
  // null = "Të gjitha"
  const [kategoriaId, setKategoriaId] = useState<number | null>(null);

  const ngarko = useCallback(async () => {
    try {
      setGabimi(null);
      const [k, s] = await Promise.all([merrKategorite(), merrSherbimet()]);
      setKategorite(k);
      setSherbimet(s);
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

  const emriKategorise = (id: number) => kategorite.find((k) => k.id === id)?.name ?? '';
  const butonat = [{ id: null, name: 'Të gjitha' }, ...kategorite];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.permbajtja}
      contentInsetAdjustmentBehavior="automatic"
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
      <View style={styles.salloni}>
        <Text style={styles.sallonEmri}>{salloni.emri}</Text>
        <Text style={styles.sallonInfo}>{salloni.qyteti}</Text>
        <Text style={styles.sallonInfo}>{salloni.orari}</Text>
      </View>

      <Text style={styles.llogaria}>
        {perdoruesi
          ? `Hyrë si ${perdoruesi.email}`
          : 'Po shfleton pa llogari. Për të rezervuar një termin duhet të hysh.'}
      </Text>
      <Text style={styles.pershendetja}>Çfarë shërbimi të duhet sot?</Text>

      <TextInput
        style={styles.kerkimi}
        placeholder="Kërko shërbim, p.sh. manikyr, grim..."
        placeholderTextColor={ngjyrat.tekstiZbehte}
        value={kerkimi}
        onChangeText={setKerkimi}
      />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.kategorite}
      >
        {butonat.map((k) => {
          const aktive = k.id === kategoriaId;
          return (
            <Pressable
              key={k.id ?? 'te-gjitha'}
              onPress={() => setKategoriaId(k.id)}
              style={[styles.kategoria, aktive && styles.kategoriaAktive]}
            >
              <Text style={[styles.kategoriaTeksti, aktive && styles.kategoriaTekstiAktiv]}>
                {k.name}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <Text style={styles.seksioni}>Shërbimet</Text>

      {dukeNgarkuar && <ActivityIndicator style={styles.ngarkimi} color={ngjyrat.vjollceEHapur} />}

      {gabimi && <Text style={styles.gabimi}>Nuk u lidh dot me databazën: {gabimi}</Text>}

      {teFiltruara.map((s) => (
        <Karta
          key={s.id}
          titulli={s.name}
          pershkrimi={`${emriKategorise(s.category_id)} · ${s.duration_min} min`}
          cmimi={s.price}
          // Pa llogari: së pari hyrja. Me llogari: direkt te rezervimi.
          onPress={() => router.push(perdoruesi ? `/rezervo/${s.id}` : '/hyrja')}
        />
      ))}

      {!dukeNgarkuar && !gabimi && teFiltruara.length === 0 && (
        <Text style={styles.bosh}>Nuk u gjet asnjë shërbim.</Text>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: ngjyrat.sfondi,
  },
  permbajtja: {
    paddingVertical: 16,
  },
  salloni: {
    backgroundColor: ngjyrat.siperfaqja,
    borderColor: ngjyrat.kufiri,
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 16,
    gap: 4,
  },
  sallonEmri: {
    fontSize: 22,
    fontWeight: 'bold',
    color: ngjyrat.teksti,
  },
  sallonInfo: {
    fontSize: 14,
    color: ngjyrat.tekstiDyte,
  },
  llogaria: {
    fontSize: 13,
    color: ngjyrat.tekstiDyte,
    marginHorizontal: 16,
    marginBottom: 4,
  },
  pershendetja: {
    fontSize: 24,
    fontWeight: 'bold',
    color: ngjyrat.teksti,
    marginHorizontal: 16,
    marginBottom: 12,
  },
  kerkimi: {
    backgroundColor: ngjyrat.siperfaqja,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: ngjyrat.kufiri,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginHorizontal: 16,
    fontSize: 16,
    color: ngjyrat.teksti,
  },
  kategorite: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  kategoria: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: ngjyrat.siperfaqja,
    borderWidth: 1,
    borderColor: ngjyrat.kufiri,
  },
  kategoriaAktive: {
    backgroundColor: ngjyrat.vjollce,
    borderColor: ngjyrat.vjollce,
  },
  kategoriaTeksti: {
    fontSize: 14,
    color: ngjyrat.teksti,
  },
  kategoriaTekstiAktiv: {
    color: ngjyrat.mbiVjollce,
    fontWeight: '600',
  },
  seksioni: {
    fontSize: 18,
    fontWeight: '600',
    color: ngjyrat.teksti,
    marginHorizontal: 16,
    marginTop: 4,
    marginBottom: 4,
  },
  ngarkimi: {
    marginTop: 24,
  },
  gabimi: {
    color: ngjyrat.gabimi,
    marginHorizontal: 16,
    marginTop: 16,
  },
  bosh: {
    textAlign: 'center',
    color: ngjyrat.tekstiDyte,
    marginTop: 24,
  },
});
