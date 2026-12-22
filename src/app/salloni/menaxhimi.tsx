import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import TerminiPamja from '@/components/salloni/TerminiPamja';
import Zgjedhja from '@/components/salloni/Zgjedhja';
import Butoni from '@/components/ui/Butoni';
import Fusha from '@/components/ui/Fusha';
import GjendjaEGabimit from '@/components/ui/GjendjaEGabimit';
import { pamjaEStatusit } from '@/components/terminet/statusi';
import type { Statusi } from '@/data/api';
import { type Filtrat, type Renditja } from '@/lib/salloni/terminet';
import { useKategoriteESallonit } from '@/lib/salloni/useKategoriteESallonit';
import { useTerminetESallonit } from '@/lib/salloni/useTerminetESallonit';
import { krijoStilet, useTema } from '@/theme/Tema';
import { hapesira, tipografia } from '@/theme/tokenat';

const statuset: Statusi[] = ['ne_pritje', 'konfirmuar', 'refuzuar', 'anuluar'];
const filtratFillestare: Filtrat = { kerkimi: '', data: '', kategoria: null, statusi: null, renditja: 'fillimi_asc' };

const renditjet: { vlera: Renditja; etiketa: string }[] = [
  { vlera: 'fillimi_asc', etiketa: 'Fillimi në rritje' },
  { vlera: 'fillimi_desc', etiketa: 'Fillimi në zbritje' },
  { vlera: 'krijimi_desc', etiketa: 'Të krijuar së fundi' },
  { vlera: 'krijimi_asc', etiketa: 'Të krijuar më herët' },
];

export default function MenaxhimiISallonit() {
  const stilet = useStilet();
  const ngjyrat = useTema().tema.ngjyrat;

  const kategorite = useKategoriteESallonit();
  const [filtrat, setFiltrat] = useState(filtratFillestare);
  const [shfaqFiltrat, setShfaqFiltrat] = useState(false);
  const [kerkimi, setKerkimi] = useState('');
  const data = filtrat.data.trim();
  const dataGabim = !!data && (!/^\d{4}-\d{2}-\d{2}$/.test(data) ||
    !Number.isFinite(Date.parse(data)) || new Date(data).toISOString().slice(0, 10) !== data);
  const { terminet, duke, gabim, para, nePritje, ngarko } =
    useTerminetESallonit(undefined, { ...filtrat, data: dataGabim ? '' : data });

  function kerko() {
    setFiltrat((f) => ({ ...f, kerkimi }));
  }

  return (
    <SafeAreaView style={stilet.ekrani}>
      <FlatList
        data={dataGabim ? [] : terminet}
        keyExtractor={(t) => String(t.id)}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={stilet.permbajtja}
        refreshControl={<RefreshControl refreshing={duke === 'rifreskim'} onRefresh={() => void ngarko('rifreskim')} />}
        renderItem={({ item }) => (
          <TerminiPamja shfaqKrijimin={filtrat.renditja.startsWith('krijimi')} termini={item} kategoria={kategorite.find((k) => k.id === item.category_id)?.name}
            onPress={() => router.push({ pathname: '/salloni/termini/[id]', params: { id: String(item.id) } })} />
        )}
        ListHeaderComponent={<View style={stilet.grupi}>
          <Butoni teksti="Përmbledhje" varianti="tekst" onPress={() => router.navigate('/salloni/permbledhje')} />
          <Text accessibilityRole="header" style={stilet.titulli}>Terminet e sallonit</Text>
          <Text accessibilityLiveRegion="polite" style={stilet.teksti}>
            {nePritje !== undefined
              ? `Në pritje: ${nePritje}`
              : gabim ? 'Numri në pritje nuk u ngarkua.' : 'Po ngarkohet numri në pritje…'}
          </Text>
          <View style={stilet.zgjedhjet}>
            <Zgjedhja teksti="Të gjitha" zgjedhur={filtrat.statusi === null}
              onPress={() => setFiltrat({ ...filtrat, statusi: null })} />
            {statuset.map((s) => <Zgjedhja key={s} teksti={pamjaEStatusit(s, ngjyrat).teksti}
              zgjedhur={filtrat.statusi === s} onPress={() => setFiltrat({ ...filtrat, statusi: s })} />)}
          </View>
          <Fusha etiketa="Kërko sipas emrit ose shërbimit" value={kerkimi} maxLength={100}
            onChangeText={setKerkimi} returnKeyType="search" onSubmitEditing={kerko} />
          <Butoni teksti="Kërko" varianti="dytesor" onPress={kerko} />
          <Butoni teksti={shfaqFiltrat ? 'Fshih filtrat' : 'Data, kategoria dhe renditja'}
            varianti="dytesor" onPress={() => setShfaqFiltrat(!shfaqFiltrat)} />
          {shfaqFiltrat && <View style={stilet.grupi}>
            <Fusha etiketa="Data" value={filtrat.data} placeholder="VVVV-MM-DD" maxLength={10}
              gabimi={dataGabim ? 'Shkruaj një datë të vlefshme në formatin VVVV-MM-DD.' : null}
              onChangeText={(data) => setFiltrat((f) => ({ ...f, data }))} />
            {kategorite.length > 0 && <>
              <Text style={stilet.teksti}>Kategoria</Text>
              <View style={stilet.zgjedhjet}>
                <Zgjedhja teksti="Të gjitha kategoritë" zgjedhur={filtrat.kategoria === null}
                  onPress={() => setFiltrat({ ...filtrat, kategoria: null })} />
                {kategorite.map((k) => <Zgjedhja key={k.id} teksti={k.name}
                  zgjedhur={filtrat.kategoria === k.id} onPress={() => setFiltrat({ ...filtrat, kategoria: k.id })} />)}
              </View>
            </>}
            <Text style={stilet.teksti}>Renditja</Text>
            <View style={stilet.zgjedhjet}>
              {renditjet.map(({ vlera, etiketa }) => <Zgjedhja key={vlera} teksti={etiketa}
                zgjedhur={filtrat.renditja === vlera}
                onPress={() => setFiltrat((f) => ({ ...f, renditja: vlera }))} />)}
            </View>
            <Butoni teksti="Pastro filtrat" varianti="tekst" onPress={() => { setKerkimi(''); setFiltrat(filtratFillestare); }} />
          </View>}
        </View>}
        ListEmptyComponent={duke === 'fillimi' ?
          <ActivityIndicator accessibilityLabel="Po ngarkohen terminet" color={ngjyrat.kryesorja} /> :
          !duke && !gabim && !dataGabim ? <Text style={stilet.teksti}>
            {filtrat.kerkimi || data || filtrat.statusi || filtrat.kategoria ? 'Nuk ka rezultate për këta filtra.' : 'Ende nuk ka termine.'}
          </Text> : undefined}
        ListFooterComponent={gabim ?
          <GjendjaEGabimit titulli="Terminet nuk u ngarkuan"
            gabimi="Kontrollo lidhjen dhe qasjen te shërbimi i termineve."
            onProvo={() => void ngarko('rifreskim')} /> :
          para !== undefined ? <Butoni varianti="dytesor" teksti="Ngarko më shumë"
            dukeNgarkuar={duke === 'faqja'} joAktiv={duke !== null}
            onPress={() => void ngarko('faqja', para)} /> : undefined}
      />
    </SafeAreaView>
  );
}

const useStilet = krijoStilet((n) => ({
  ekrani: { flex: 1, backgroundColor: n.sfondi },
  permbajtja: { padding: hapesira.m, gap: hapesira.s },
  grupi: { gap: hapesira.s },
  zgjedhjet: { flexDirection: 'row', flexWrap: 'wrap', gap: hapesira.xs },
  titulli: { ...tipografia.titulliEkranit, color: n.teksti },
  teksti: { ...tipografia.pershkrimi, color: n.tekstiDyte },
}));
