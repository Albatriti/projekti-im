import { useState } from 'react';
import { FlatList, RefreshControl, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ButonIkone } from '@/components/salloni/KornizaSallonit';
import KartaMeVeprime from '@/components/salloni/KartaMeVeprime';
import PaneliSallonit from '@/components/salloni/PaneliSallonit';
import { Bosh, Kerkimi } from '@/components/salloni/Pjeset';
import { FushaDates } from '@/components/salloni/ZgjedhesitEKohes';
import Zgjedhja, { RreshtZgjedhjesh } from '@/components/salloni/Zgjedhja';
import Butoni from '@/components/ui/Butoni';
import GjendjaEGabimit from '@/components/ui/GjendjaEGabimit';
import { SkeletonKarta } from '@/components/ui/Skeleton';
import { ditaMeFjale } from '@/lib/salloni/datat';
import type { Filtrat, Renditja } from '@/lib/salloni/terminet';
import { useKategoriteESallonit } from '@/lib/salloni/useKategoriteESallonit';
import { useTani } from '@/lib/salloni/useTani';
import { useTerminetESallonit } from '@/lib/salloni/useTerminetESallonit';
import { krijoStilet, useTema } from '@/theme/Tema';
import { fontet, hapesira, tipografia } from '@/theme/tokenat';

const statuset: { vlera: Filtrat['statusi']; etiketa: string }[] = [
  { vlera: 'ne_pritje', etiketa: 'Në pritje' },
  { vlera: 'konfirmuar', etiketa: 'Të konfirmuara' },
  { vlera: 'kryer', etiketa: 'Të përfunduara' },
  { vlera: null, etiketa: 'Të gjitha' },
  { vlera: 'anuluar', etiketa: 'Të anuluara' },
  { vlera: 'refuzuar', etiketa: 'Të refuzuara' },
];
const renditjet: { vlera: Renditja; etiketa: string }[] = [
  { vlera: 'fillimi_asc', etiketa: 'Termini më i hershëm' },
  { vlera: 'fillimi_desc', etiketa: 'Termini më i vonshëm' },
  { vlera: 'krijimi_desc', etiketa: 'Kërkuar së fundi' },
  { vlera: 'krijimi_asc', etiketa: 'Kërkuar më herët' },
];
// Hapet te ato që presin përgjigje: kjo është puna që të sjell te kjo skedë.
const filtratFillestare: Filtrat = { kerkimi: '', data: '', kategoria: null, statusi: 'ne_pritje', renditja: 'fillimi_asc' };

export default function MenaxhimiISallonit() {
  const stilet = useStilet();
  const n = useTema().tema.ngjyrat;
  const kategorite = useKategoriteESallonit();
  const tani = useTani();
  const [filtrat, setFiltrat] = useState(filtratFillestare);
  const [shfaqFiltrat, setShfaqFiltrat] = useState(false);
  const [terheq, setTerheq] = useState(false);
  const { terminet, duke, gabim, para, nePritje, ngarko } = useTerminetESallonit(undefined, filtrat);
  const emriIKategorise = (id: number | null) => kategorite.find((k) => k.id === id)?.name;
  const saFiltra = Number(!!filtrat.data) + Number(filtrat.kategoria !== null) + Number(filtrat.renditja !== 'fillimi_asc');
  const pastro = () => setFiltrat({ ...filtrat, data: '', kategoria: null, renditja: 'fillimi_asc' });

  return (
    <SafeAreaView style={stilet.ekrani} edges={['top']}>
      <FlatList
        data={terminet}
        keyExtractor={(t) => String(t.id)}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={stilet.permbajtja}
        refreshControl={<RefreshControl refreshing={terheq && duke === 'rifreskim'} tintColor={n.kryesorja} colors={[n.kryesorja]}
          onRefresh={() => { setTerheq(true); void ngarko('rifreskim').finally(() => setTerheq(false)); }} />}
        renderItem={({ item }) => (
          <KartaMeVeprime termini={item} meDite completed={!!item.completed_at} tani={tani}
            shfaqKrijimin={filtrat.renditja.startsWith('krijimi')}
            kategoria={emriIKategorise(item.category_id)} rifresko={() => ngarko('rifreskim')} />
        )}
        ListHeaderComponent={<View style={stilet.grupi}>
          <View style={stilet.koka}>
            <Text accessibilityRole="header" style={stilet.titulli}>Kërkesat</Text>
            <ButonIkone ikona="filtri" etiketa="Filtrat" shenja={saFiltra} onPress={() => setShfaqFiltrat(true)} />
          </View>
          <Kerkimi etiketa="Kërko klienten ose shërbimin" onKerko={(kerkimi) => setFiltrat((f) => ({ ...f, kerkimi }))} />
          <RreshtZgjedhjesh>
            {statuset.map(({ vlera, etiketa }) => <Zgjedhja key={etiketa} zgjedhur={filtrat.statusi === vlera}
              teksti={vlera === 'ne_pritje' && nePritje ? `${etiketa} · ${nePritje}` : etiketa}
              onPress={() => setFiltrat({ ...filtrat, statusi: vlera })} />)}
          </RreshtZgjedhjesh>
          {saFiltra > 0 && <View style={stilet.aktive}>
            <Text style={stilet.teksti}>
              {[filtrat.data && ditaMeFjale(filtrat.data), emriIKategorise(filtrat.kategoria),
                filtrat.renditja !== 'fillimi_asc' && renditjet.find((r) => r.vlera === filtrat.renditja)?.etiketa].filter(Boolean).join(' · ')}
            </Text>
            <Text style={stilet.pastro} accessibilityRole="button" onPress={pastro}>Pastro</Text>
          </View>}
        </View>}
        ListEmptyComponent={duke ?
          <View accessible accessibilityRole="progressbar" accessibilityLabel="Po ngarkohen terminet">
            <SkeletonKarta /><SkeletonKarta /><SkeletonKarta />
          </View> :
          gabim ? undefined :
          filtrat.kerkimi || saFiltra ? <Bosh ikona="kerko" titulli="Asgjë nuk u gjet" teksti="Provo një emër tjetër ose pastro filtrat." /> :
          filtrat.statusi === 'ne_pritje' ? <Bosh ikona="ok" titulli="Asnjë kërkesë në pritje" teksti="Kërkesat e reja shfaqen këtu, me butonat Prano dhe Refuzo." /> :
          <Bosh ikona="kalendari" titulli="Ende nuk ka termine" />}
        ListFooterComponent={gabim ?
          <GjendjaEGabimit titulli="Terminet nuk u ngarkuan" gabimi="Kontrollo lidhjen me internet dhe provo përsëri."
            onProvo={() => void ngarko('rifreskim')} /> :
          para !== undefined ? <Butoni varianti="dytesor" teksti="Ngarko më shumë"
            dukeNgarkuar={duke === 'faqja'} joAktiv={duke !== null}
            onPress={() => void ngarko('faqja', para)} /> : undefined}
      />
      <PaneliSallonit dukshem={shfaqFiltrat} onMbyll={() => setShfaqFiltrat(false)} titulli="Filtrat">
        {(mbyll) => <>
          <FushaDates etiketa="Data" bosh="Çdo datë" vlera={filtrat.data || null} onZgjidh={(data) => setFiltrat({ ...filtrat, data })} />
          <Text style={stilet.etiketa}>Kategoria</Text>
          <View style={stilet.zgjedhjet}>
            <Zgjedhja teksti="Të gjitha" zgjedhur={filtrat.kategoria === null} onPress={() => setFiltrat({ ...filtrat, kategoria: null })} />
            {kategorite.map((k) => <Zgjedhja key={k.id} teksti={k.name} zgjedhur={filtrat.kategoria === k.id}
              onPress={() => setFiltrat({ ...filtrat, kategoria: k.id })} />)}
          </View>
          <Text style={stilet.etiketa}>Renditja</Text>
          <View style={stilet.zgjedhjet}>
            {renditjet.map(({ vlera, etiketa }) => <Zgjedhja key={vlera} teksti={etiketa} zgjedhur={filtrat.renditja === vlera}
              onPress={() => setFiltrat({ ...filtrat, renditja: vlera })} />)}
          </View>
          <Butoni teksti="Shiko terminet" iPlote onPress={() => mbyll()} />
          {saFiltra > 0 && <Butoni teksti="Pastro filtrat" varianti="tekst" iPlote onPress={pastro} />}
        </>}
      </PaneliSallonit>
    </SafeAreaView>
  );
}

const useStilet = krijoStilet((n) => ({
  ekrani: { flex: 1, backgroundColor: n.sfondi },
  permbajtja: { padding: hapesira.l, paddingTop: hapesira.s, paddingBottom: hapesira.xxxl, gap: hapesira.s },
  grupi: { gap: hapesira.m, marginBottom: hapesira.xxs },
  koka: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  zgjedhjet: { flexDirection: 'row', flexWrap: 'wrap', gap: hapesira.xs },
  titulli: { ...tipografia.titulliEkranit, color: n.teksti },
  teksti: { flex: 1, ...tipografia.pershkrimi, color: n.tekstiDyte },
  etiketa: { fontFamily: fontet.gjysmeITrashe, fontSize: 13, color: n.tekstiDyte },
  aktive: { flexDirection: 'row', alignItems: 'center', gap: hapesira.s },
  pastro: { fontFamily: fontet.gjysmeITrashe, fontSize: 14, color: n.kryesorja, paddingVertical: hapesira.xs },
}));
