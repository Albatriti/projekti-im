import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Ikona } from '@/components/Ikona';
import RreshtiSherbimit from '@/components/RreshtiSherbimit';
import GjendjaEGabimit from '@/components/ui/GjendjaEGabimit';
import { SkeletonLista } from '@/components/ui/Skeleton';
import { merrKategorite, merrSherbimet, type Kategoria, type Sherbimi } from '@/data/api';
import { neShqip } from '@/lib/gabimet';
import { useSesioni } from '@/lib/sesioni';
import { pamjaEKategorise } from '@/theme/kategorite';
import { krijoStilet, useTema } from '@/theme/Tema';
import { fontet, hapesira, rrezja, tipografia } from '@/theme/tokenat';

// Skeda "Rezervo": hapi i parë i rezervimit, zgjedhja e shërbimit (sipas kategorive).
// Hapat e tjerë (data, ora, përmbledhja) janë te /rezervo/[id].
export default function TerminIRi() {
  const styles = useStilet();
  const { tema } = useTema();
  const n = tema.ngjyrat;
  const { perdoruesi } = useSesioni();
  const [kategorite, setKategorite] = useState<Kategoria[]>([]);
  const [sherbimet, setSherbimet] = useState<Sherbimi[]>([]);
  const [dukeNgarkuar, setDukeNgarkuar] = useState(true);
  const [gabimi, setGabimi] = useState<string | null>(null);

  const ngarko = useCallback(() => {
    Promise.all([merrKategorite(), merrSherbimet()])
      .then(([k, s]) => {
        setKategorite(k);
        setSherbimet(s);
        setGabimi(null);
      })
      .catch((e) => setGabimi(neShqip(e)))
      .finally(() => setDukeNgarkuar(false));
  }, []);

  useFocusEffect(ngarko);

  return (
    <SafeAreaView style={styles.ekrani} edges={['top']}>
      <ScrollView contentContainerStyle={styles.permbajtja}>
        <Text style={styles.hapi}>HAPI 1 NGA 4</Text>
        <Text style={styles.titulli} accessibilityRole="header">
          Çfarë do të rezervosh?
        </Text>
        <Text style={styles.nentitulli}>
          Zgjidh shërbimin. Pastaj zgjedh ditën dhe orën që të përshtatet.
        </Text>
        {!perdoruesi && (
          <View style={styles.shenim}>
            <Ikona emri="perdoruesi" ngjyra={n.kryesorja} madhesia={18} />
            <Text style={styles.shenimTeksti}>Për ta dërguar rezervimin do të të kërkojmë të hysh.</Text>
          </View>
        )}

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

        {kategorite.map((k) => {
          const teKategorise = sherbimet.filter((s) => s.category_id === k.id);
          if (teKategorise.length === 0) return null;
          const pamja = pamjaEKategorise(k.name, tema);
          return (
            <View key={k.id} style={styles.grupi}>
              <View style={styles.grupiKoka}>
                <Ikona emri={pamja.ikona} ngjyra={pamja.ngjyra} madhesia={18} />
                <Text style={styles.grupiEmri}>{k.name}</Text>
              </View>
              {teKategorise.map((s, i) => (
                <RreshtiSherbimit
                  key={s.id}
                  emri={s.name}
                  kategoria={k.name}
                  minuta={s.duration_min}
                  cmimi={s.price}
                  iFundit={i === teKategorise.length - 1}
                  onPress={() => router.push(`/rezervo/${s.id}`)}
                />
              ))}
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const useStilet = krijoStilet((n) => ({
  ekrani: { flex: 1, backgroundColor: n.sfondi },
  permbajtja: { paddingHorizontal: hapesira.l, paddingTop: hapesira.s, paddingBottom: hapesira.xxxl },
  hapi: { ...tipografia.mbititull, color: n.kryesorja, marginBottom: hapesira.xs },
  titulli: { ...tipografia.titulliEkranit, color: n.teksti },
  nentitulli: { ...tipografia.teksti, color: n.tekstiDyte, marginTop: hapesira.xs },
  shenim: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: hapesira.xs,
    marginTop: hapesira.m,
    padding: hapesira.s,
    borderRadius: rrezja.mesatare,
    backgroundColor: n.kryesorjaEButë,
  },
  shenimTeksti: { flex: 1, fontFamily: fontet.mesatar, fontSize: 13, color: n.teksti },
  ngarkimi: { marginTop: hapesira.xl },
  gabimi: { ...tipografia.gabimi, color: n.gabim, marginTop: hapesira.m },
  grupi: { marginTop: hapesira.xl },
  grupiKoka: { flexDirection: 'row', alignItems: 'center', gap: hapesira.xs, marginBottom: hapesira.xxs },
  grupiEmri: { ...tipografia.mbititull, color: n.tekstiDyte, textTransform: 'uppercase' },
}));
