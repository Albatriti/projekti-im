import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';

import { Ikona } from '@/components/Ikona';
import Butoni from '@/components/ui/Butoni';
import GjendjaBosh from '@/components/ui/GjendjaBosh';
import GjendjaEGabimit from '@/components/ui/GjendjaEGabimit';
import { Skeleton } from '@/components/ui/Skeleton';
import { ditaMeFjale } from '@/lib/salloni/datat';
import { oraESallonit, rpcSalloni, useLeximSalloni } from '@/lib/salloni/operacionet';
import { useVeprim } from '@/lib/useVeprim';
import { krijoStilet, useTema } from '@/theme/Tema';
import { hapesira, rrezja, tipografia } from '@/theme/tokenat';

type Rreshti = { id: number; service_name: string; day: string; first_slot: string | null; service_id?: number };
const MADHESIA_E_FAQES = 50; // si te funksioni lista_e_pritjes

// Ditët që klientja po pret të lirohen. Rezervimi bëhet veçmas, prandaj ora këtu nuk është e rezervuar.
export default function Pritja() {
  const styles = useStilet();
  const n = useTema().tema.ngjyrat;
  const [pas, setPas] = useState<number | null>(null);
  const lexo = useCallback((s: AbortSignal) => rpcSalloni<Rreshti[]>('lista_e_pritjes', { pronari: false, pas }, s), [pas]);
  const { data, duke, gabim, rifresko } = useLeximSalloni(lexo, true);
  const { duke: dukeRuajtur, gabimi, vepro } = useVeprim();

  return (
    <ScrollView
      style={styles.ekrani}
      contentContainerStyle={styles.permbajtja}
      refreshControl={<RefreshControl refreshing={duke && !!data} tintColor={n.kryesorja} colors={[n.kryesorja]}
        progressBackgroundColor={n.siperfaqja} onRefresh={() => void rifresko()} />}
    >
      {!data && duke && (
        <View style={styles.permbajtjaNgarkimit} accessible accessibilityLabel="Duke u ngarkuar">
          {[0, 1].map((i) => <Skeleton key={i} lartesia={132} rrezja={rrezja.shume_e_madhe} />)}
        </View>
      )}
      {gabim && (
        <GjendjaEGabimit titulli="Nuk u ngarkua lista" gabimi="Kontrollo internetin dhe provo sërish."
          onProvo={() => void rifresko()} />
      )}
      {!!data?.length && <Text style={styles.shpjegimi}>Të vjen njoftim në aplikacion kur lirohet një orë. Ora nuk ruhet për ty derisa ta rezervosh.</Text>}
      {data?.map((r) => (
        <View key={r.id} style={styles.karta}>
          <Text style={styles.emri}>{r.service_name}</Text>
          <Text style={styles.dita}>{ditaMeFjale(r.day)}</Text>
          <View style={[styles.gjendja, { backgroundColor: r.first_slot ? n.suksesSfondi : n.pritjeSfondi }]}>
            <Ikona emri={r.first_slot ? 'ok' : 'pritje'} ngjyra={r.first_slot ? n.sukses : n.pritje} madhesia={14} />
            <Text style={[styles.gjendjaTeksti, { color: r.first_slot ? n.sukses : n.pritje }]}>
              {r.first_slot ? `Ka orë të lirë nga ${oraESallonit(r.first_slot)}` : 'Ende pa orë të lirë'}
            </Text>
          </View>
          {!!r.first_slot && !!r.service_id && (
            <Butoni teksti="Rezervo" iPlote joAktiv={dukeRuajtur} style={styles.hiqe}
              onPress={() => router.push({ pathname: '/rezervo/[id]', params: { id: String(r.service_id), dita: r.day } })} />
          )}
          <Butoni teksti="Hiqe nga lista" varianti={r.first_slot ? 'tekst' : 'dytesor'} iPlote joAktiv={dukeRuajtur} style={styles.hiqe}
            onPress={() => void vepro(async () => {
              await rpcSalloni('mbyll_pritjen', { rreshti: r.id, pronari: false });
              await rifresko();
            })} />
        </View>
      ))}
      {!!gabimi && <Text style={styles.gabimi}>{gabimi}</Text>}
      {data?.length === 0 && pas === null && (
        <GjendjaBosh ikona="pritje" titulli="Lista është bosh"
          teksti="Kur një ditë është plot, shtoje në listën e pritjes nga faqja e rezervimit.">
          <Butoni teksti="Shiko shërbimet" onPress={() => router.navigate('/sherbimet')} />
        </GjendjaBosh>
      )}
      {pas !== null && <Butoni teksti="Faqja e parë" varianti="tekst" onPress={() => setPas(null)} />}
      {data?.length === MADHESIA_E_FAQES && (
        <Butoni teksti="Faqja tjetër" varianti="dytesor" onPress={() => setPas(data.at(-1)?.id ?? null)} />
      )}
    </ScrollView>
  );
}

const useStilet = krijoStilet((n) => ({
  ekrani: { flex: 1, backgroundColor: n.sfondi },
  permbajtja: { padding: hapesira.l, paddingBottom: hapesira.xxxl, gap: hapesira.s },
  permbajtjaNgarkimit: { gap: hapesira.s },
  shpjegimi: { ...tipografia.pershkrimi, color: n.tekstiDyte },
  karta: {
    padding: hapesira.m,
    gap: hapesira.xxs,
    borderRadius: rrezja.shume_e_madhe,
    backgroundColor: n.siperfaqja,
    borderWidth: 1,
    borderColor: n.kufiri,
  },
  emri: { ...tipografia.emriSherbimit, color: n.teksti },
  dita: { ...tipografia.pershkrimi, color: n.tekstiDyte },
  gjendja: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: hapesira.xxs,
    marginTop: hapesira.xxs,
    paddingHorizontal: hapesira.xs,
    paddingVertical: hapesira.xxs,
    borderRadius: rrezja.plote,
  },
  gjendjaTeksti: { ...tipografia.statusi },
  hiqe: { marginTop: hapesira.s },
  gabimi: { ...tipografia.gabimi, color: n.gabim },
}));
