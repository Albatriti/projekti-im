import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import Faqja, { ButonIkone } from '@/components/salloni/KornizaSallonit';
import PaneliSallonit from '@/components/salloni/PaneliSallonit';
import { Bosh, ListaNeKarte, Mesazhi, Rreshti, Seksioni } from '@/components/salloni/Pjeset';
import Zgjedhja from '@/components/salloni/Zgjedhja';
import Butoni from '@/components/ui/Butoni';
import Fusha from '@/components/ui/Fusha';
import { useToast } from '@/components/ui/Toast';
import { merrKategorite, type Kategoria, type Sherbimi } from '@/data/api';
import { formatoEuro } from '@/lib/cmimiTerminit';
import { kohezgjatja } from '@/lib/koha';
import { hyrjaESherbimit } from '@/lib/salloni/katalogu';
import { rpcSalloni, useLeximSalloni } from '@/lib/salloni/operacionet';
import { useRuaj } from '@/lib/salloni/useRuaj';
import { krijoStilet } from '@/theme/Tema';
import { fontet, hapesira } from '@/theme/tokenat';

type Sherbim = Sherbimi & { description: string | null; archived_at: string | null };
type Forma = { id: number | null; arkivuar: boolean; emri: string; pershkrimi: string; cmimi: string; minutat: string; kategoria: number };
const lexo = (s: AbortSignal) => rpcSalloni<Sherbim[]>('katalogu_i_pronarit', {}, s);
const BOSH: Forma = { id: null, arkivuar: false, emri: '', pershkrimi: '', cmimi: '', minutat: '30', kategoria: 0 };
const KOHET = ['15', '30', '45', '60', '90', '120'];

export default function SherbimetESallonit() {
  const s = useStilet();
  const lista = useLeximSalloni(lexo);
  const kategorite = useLeximSalloni(merrKategorite);
  const toast = useToast();
  const { duke, mesazhi, setMesazhi, ruaj } = useRuaj();
  const { shto } = useLocalSearchParams<{ shto?: string }>();
  const [forma, setForma] = useState<Forma | null>(() => shto ? BOSH : null);
  const [kategoria, setKategoria] = useState<{ id: number | null; name: string } | null>(null);
  const [provoi, setProvoi] = useState(false);
  const [shfaqArkivin, setShfaqArkivin] = useState(false);
  const hyrja = forma && hyrjaESherbimit(forma.emri, forma.pershkrimi, forma.cmimi, forma.minutat);
  const aktive = lista.data?.filter((x) => !x.archived_at) ?? [];
  const arkiva = lista.data?.filter((x) => x.archived_at) ?? [];
  const emriK = (id: number) => kategorite.data?.find((k) => k.id === id)?.name ?? '';

  function hap(x?: Sherbim, k?: Kategoria) {
    setMesazhi(''); setProvoi(false);
    setForma(x
      ? { id: x.id, arkivuar: !!x.archived_at, emri: x.name, pershkrimi: x.description ?? '', cmimi: String(x.price), minutat: String(x.duration_min), kategoria: x.category_id }
      : { ...BOSH, kategoria: k?.id ?? 0 });
  }
  async function ruajSherbimin(arkivuar: boolean, mbyll: () => void) {
    setProvoi(true);
    if (!forma || !hyrja || !forma.kategoria) return;
    const ndryshoiArkivi = arkivuar !== forma.arkivuar;
    const ok = await ruaj(() => rpcSalloni('ruaj_sherbimin', { ...hyrja, kategoria: forma.kategoria, sherbimi: forma.id, arkivuar }), '');
    if (!ok) return;
    toast(!ndryshoiArkivi ? 'Shërbimi u ruajt' : arkivuar ? 'Shërbimi u hoq nga lista' : 'Shërbimi u rikthye');
    mbyll();
    await lista.rifresko();
  }
  async function rendit(drejtimi: 'lart' | 'poshte') {
    if (await ruaj(() => rpcSalloni('rendit_sherbimin', { sherbimi: forma?.id, drejtimi }), '')) await lista.rifresko();
  }
  const teKategorise = forma?.id ? aktive.filter((x) => x.category_id === aktive.find((a) => a.id === forma.id)?.category_id) : [];
  const vendi = teKategorise.findIndex((x) => x.id === forma?.id);
  async function ruajKategorine(mbyll: () => void) {
    if (!kategoria) return;
    if (!await ruaj(() => rpcSalloni('ruaj_kategorine', { emri: kategoria.name, kategoria: kategoria.id }), '')) return;
    toast('Kategoria u ruajt');
    mbyll();
    await kategorite.rifresko();
  }
  const rreshti = (x: Sherbim) => <Rreshti key={x.id} kategoria={emriK(x.category_id)} teksti={x.name} zbehte={!!x.archived_at}
    pershkrimi={kohezgjatja(x.duration_min)} vlera={formatoEuro(x.price)} onPress={() => hap(x)} />;

  return (
    <Faqja title="Shërbimet" nentitulli={lista.data && `${aktive.length} shërbime që i shohin klientet`} mbrapa="/salloni/me-shume"
      duke={lista.duke || kategorite.duke} gabim={lista.gabim || kategorite.gabim} skelet={!lista.data || !kategorite.data}
      rifresko={() => { void lista.rifresko(); void kategorite.rifresko(); }}
      veprimet={<ButonIkone ikona="plus" etiketa="Shto një shërbim" onPress={() => hap()} />}>
      {lista.data && kategorite.data && <>
        {kategorite.data.map((k) => {
          const eKategorise = aktive.filter((x) => x.category_id === k.id);
          return (
            <View key={k.id} style={s.grupi}>
              <Seksioni titulli={k.name} veprimi="Riemërto" onVeprimi={() => { setMesazhi(''); setKategoria({ id: k.id, name: k.name }); }} />
              <ListaNeKarte>
                {eKategorise.length ? eKategorise.map(rreshti) :
                  <Rreshti ikona="plus" teksti="Shto shërbimin e parë" onPress={() => hap(undefined, k)} />}
              </ListaNeKarte>
            </View>
          );
        })}
        {!kategorite.data.length && <Bosh ikona="etiketa" titulli="Fillo me një kategori" teksti="P.sh. Flokë ose Thonj. Pastaj shton shërbimet." />}
        <Butoni teksti="Kategori e re" ikona="plus" varianti="tekst" onPress={() => { setMesazhi(''); setKategoria({ id: null, name: '' }); }} />
        {!!arkiva.length && <>
          <Seksioni titulli={`Të hequra (${arkiva.length})`} veprimi={shfaqArkivin ? 'Fshih' : 'Shfaq'} onVeprimi={() => setShfaqArkivin(!shfaqArkivin)} />
          {shfaqArkivin && <ListaNeKarte>{arkiva.map(rreshti)}</ListaNeKarte>}
        </>}
      </>}

      <PaneliSallonit dukshem={!!forma} onMbyll={() => setForma(null)} titulli={forma?.id ? 'Ndrysho shërbimin' : 'Shërbim i ri'}>
        {(mbyll) => forma && <>
          <Fusha etiketa="Emri" value={forma.emri} maxLength={80} onChangeText={(emri) => setForma({ ...forma, emri })}
            gabimi={provoi && forma.emri.trim().length < 2 ? 'Shkruaj emrin e shërbimit.' : null} />
          <Text style={s.etiketa}>Kategoria</Text>
          <View style={s.pilulat}>
            {kategorite.data?.map((k) => <Zgjedhja key={k.id} teksti={k.name} zgjedhur={forma.kategoria === k.id}
              onPress={() => setForma({ ...forma, kategoria: k.id })} />)}
          </View>
          {provoi && !forma.kategoria && <Mesazhi gabim>Zgjidh kategorinë.</Mesazhi>}
          <Fusha etiketa="Çmimi (€)" value={forma.cmimi} keyboardType="decimal-pad" maxLength={9} onChangeText={(cmimi) => setForma({ ...forma, cmimi })}
            gabimi={provoi && !/^\d{1,6}(?:[.,]\d{1,2})?$/.test(forma.cmimi.trim()) ? 'Shkruaj çmimin, p.sh. 15 ose 12,50.' : null} />
          <Text style={s.etiketa}>Sa zgjat</Text>
          <View style={s.pilulat}>
            {KOHET.map((m) => <Zgjedhja key={m} teksti={kohezgjatja(Number(m))} zgjedhur={forma.minutat === m} onPress={() => setForma({ ...forma, minutat: m })} />)}
          </View>
          <Fusha etiketa="Ose shkruaj minutat" value={forma.minutat} keyboardType="number-pad" maxLength={3} onChangeText={(minutat) => setForma({ ...forma, minutat })}
            gabimi={provoi && !(Number(forma.minutat) >= 5 && Number(forma.minutat) <= 480) ? 'Nga 5 deri në 480 minuta.' : null} />
          <Fusha etiketa="Përshkrimi (opsional)" value={forma.pershkrimi} maxLength={500} multiline onChangeText={(pershkrimi) => setForma({ ...forma, pershkrimi })} />
          {!!mesazhi && <Mesazhi gabim>{mesazhi}</Mesazhi>}
          <Butoni teksti={forma.arkivuar ? 'Ruaj dhe riktheje në listë' : 'Ruaj'} iPlote dukeNgarkuar={duke} onPress={() => void ruajSherbimin(false, mbyll)} />
          {vendi >= 0 && teKategorise.length > 1 && <>
            <Text style={s.etiketa}>Vendi në listë: {vendi + 1} nga {teKategorise.length}</Text>
            <View style={s.pilulat}>
              <Zgjedhja teksti="Më lart" ikona="lart" zgjedhur={false} ndalur={duke || vendi === 0} onPress={() => void rendit('lart')} />
              <Zgjedhja teksti="Më poshtë" ikona="poshte" zgjedhur={false} ndalur={duke || vendi === teKategorise.length - 1} onPress={() => void rendit('poshte')} />
            </View>
          </>}
          {forma.id && !forma.arkivuar && <Butoni teksti="Hiqe nga lista e klienteve" varianti="rrezik" iPlote joAktiv={duke} onPress={() => void ruajSherbimin(true, mbyll)} />}
        </>}
      </PaneliSallonit>

      <PaneliSallonit dukshem={!!kategoria} onMbyll={() => setKategoria(null)} titulli={kategoria?.id ? 'Riemërto kategorinë' : 'Kategori e re'}>
        {(mbyll) => kategoria && <>
          <Fusha etiketa="Emri" value={kategoria.name} maxLength={60} onChangeText={(name) => setKategoria({ ...kategoria, name })} />
          {!!mesazhi && <Mesazhi gabim>{mesazhi}</Mesazhi>}
          <Butoni teksti="Ruaj" iPlote dukeNgarkuar={duke} joAktiv={kategoria.name.trim().length < 2} onPress={() => void ruajKategorine(mbyll)} />
        </>}
      </PaneliSallonit>
    </Faqja>
  );
}

const useStilet = krijoStilet((n) => ({
  grupi: { gap: hapesira.s },
  pilulat: { flexDirection: 'row', flexWrap: 'wrap', gap: hapesira.xs },
  etiketa: { fontFamily: fontet.gjysmeITrashe, fontSize: 13, color: n.tekstiDyte },
}));
