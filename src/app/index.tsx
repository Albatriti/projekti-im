import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
} from 'react-native';
import Karta from '../components/Karta';
import { ngjyrat } from '@/constants/ngjyrat';
import { merrKategorite, merrOfruesit, type Kategoria, type Ofruesi } from '../data/api';
import { useSesioni } from '@/lib/sesioni';

export default function Kreu() {
  const { perdoruesi } = useSesioni();
  const [kategorite, setKategorite] = useState<Kategoria[]>([]);
  const [ofruesit, setOfruesit] = useState<Ofruesi[]>([]);
  const [dukeNgarkuar, setDukeNgarkuar] = useState(true);
  const [dukeRifreskuar, setDukeRifreskuar] = useState(false);
  const [gabimi, setGabimi] = useState<string | null>(null);

  const [kerkimi, setKerkimi] = useState('');
  // null = "Të gjitha"
  const [kategoriaId, setKategoriaId] = useState<number | null>(null);

  const ngarko = useCallback(async () => {
    try {
      setGabimi(null);
      const [k, o] = await Promise.all([merrKategorite(), merrOfruesit()]);
      setKategorite(k);
      setOfruesit(o);
    } catch (e) {
      setGabimi(e instanceof Error ? e.message : 'Diçka shkoi keq.');
    } finally {
      setDukeNgarkuar(false);
      setDukeRifreskuar(false);
    }
  }, []);

  // Ngarkon sa herë që ekrani shfaqet, p.sh. kur kthehesh nga "Shto sallon".
  useFocusEffect(
    useCallback(() => {
      ngarko();
    }, [ngarko]),
  );

  const teFiltruar = ofruesit.filter((o) => {
    const perputhetKategoria = kategoriaId === null || o.category_id === kategoriaId;
    const perputhetEmri = o.business_name.toLowerCase().includes(kerkimi.trim().toLowerCase());
    return perputhetKategoria && perputhetEmri;
  });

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
      <Text style={styles.llogaria}>
        {perdoruesi
          ? `Hyrë si ${perdoruesi.email}`
          : 'Po shfleton pa llogari. Për të rezervuar një termin duhet të hysh.'}
      </Text>
      <Text style={styles.pershendetja}>Çfarë shërbimi të duhet sot?</Text>

      <TextInput
        style={styles.kerkimi}
        placeholder="Kërko sallon, p.sh. Elira, Nail Bar..."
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

      <Text style={styles.seksioni}>Sallonet e rekomanduara</Text>

      {dukeNgarkuar && <ActivityIndicator style={styles.ngarkimi} color={ngjyrat.vjollceEHapur} />}

      {gabimi && (
        <Text style={styles.gabimi}>Nuk u lidh dot me databazën: {gabimi}</Text>
      )}

      {teFiltruar.map((o) => (
        <Karta
          key={o.id}
          titulli={o.business_name}
          pershkrimi={`${o.categories?.name ?? ''} · ${o.city} · ★ ${o.rating > 0 ? o.rating : 'e re'}`}
          cmimi={o.starting_price}
        />
      ))}

      {!dukeNgarkuar && !gabimi && teFiltruar.length === 0 && (
        <Text style={styles.bosh}>Nuk u gjet asnjë sallon.</Text>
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
