import { useInformacioninPublik } from '@/lib/InformacioniPublik';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Alert } from 'react-native';

import Faqja, { GrupSalloni, KarteSalloni, TekstSalloni, TitullSalloni } from '@/components/salloni/FaqjaESallonit';
import Zgjedhja from '@/components/salloni/Zgjedhja';
import Butoni from '@/components/ui/Butoni';
import Fusha from '@/components/ui/Fusha';
import { useQasjaESallonit } from '@/lib/salloni/QasjaESallonit';
import { ditaESallonit, gabimiISallonit, rpcSalloni, useLeximSalloni, type Rregulli } from '@/lib/salloni/operacionet';
import { llojiIGabimit } from '@/lib/salloni/terminet';
import { useKategoriteESallonit } from '@/lib/salloni/useKategoriteESallonit';

const llojet: Record<string, string> = { weekly: 'Javor', exception: 'Hapje e veçantë', block: 'Bllokim', break: 'Pushim', holiday: 'Festë' };
const ditet = ['Hënë','Martë','Mërkurë','Enjte','Premte','Shtunë','Diel'];
const lexo = (signal: AbortSignal) => rpcSalloni<Rregulli[]>('orari_i_sallonit', {}, signal);
function model(kind: string): Omit<Rregulli, 'id'> {
  return { kind, category_id: null, weekday: 1, day: ditaESallonit(), opens: '09:00', closes: '19:00' };
}

export default function Orari() {
  const { pamja } = useLocalSearchParams<{ pamja?: string }>();
  const { data, duke, gabim, rifresko } = useLeximSalloni(lexo, true);
  const { rifresko: rifreskoPublik } = useInformacioninPublik();
  const { qasja, provoPerseri } = useQasjaESallonit();
  const kategorite = useKategoriteESallonit();
  const [f, setF] = useState<Omit<Rregulli, 'id'>>(() => model(pamja === 'bllokime' ? 'block' : 'weekly'));
  const [id, setId] = useState<number>();
  const [ruajtja, setRuajtja] = useState(false);
  const [mesazhi, setMesazhi] = useState('');
  const lock = useRef(false);

  async function ruaj(hiq?: number) {
    if (qasja !== 'pronari' || lock.current) return;
    lock.current = true;
    setRuajtja(true);
    setMesazhi('');
    try {
      await rpcSalloni('ruaj_rregullin_e_orarit', {
        lloji: hiq ? 'remove' : f.kind, kategoria: f.category_id,
        dita_javes: f.kind === 'weekly' ? f.weekday : null, data: f.kind === 'weekly' ? null : f.day,
        hapja: hiq ? null : f.kind === 'holiday' ? '00:00' : f.opens,
        mbyllja: hiq ? null : f.kind === 'holiday' ? '24:00' : f.closes,
        rregulli_id: hiq ?? id ?? null,
      });
      setMesazhi(hiq ? 'Rregulli u hoq.' : 'Orari u ruajt.');
      setId(undefined);
      await Promise.all([rifresko(), rifreskoPublik(true)]);
    } catch (e) {
      if (llojiIGabimit(e) === 'qasja') provoPerseri();
      else setMesazhi(gabimiISallonit(e));
    } finally { lock.current = false; setRuajtja(false); }
  }

  return <Faqja title="Orari i punës" duke={duke} gabim={gabim} rifresko={rifresko}>
    <Butoni teksti="Kthehu" varianti="tekst" onPress={() => router.canGoBack() ? router.back() : router.replace('/salloni/me-shume')} />
    <TekstSalloni>Orët e sallonit · Europe/Belgrade. Orari i kategorisë ka përparësi ndaj orarit të përbashkët.</TekstSalloni>
    <TitullSalloni>{id ? 'Ndrysho rregullin' : 'Rregull i ri'}</TitullSalloni>
    <GrupSalloni>{Object.entries(llojet).map(([kind,label]) => <Zgjedhja key={kind}
      teksti={label} zgjedhur={f.kind === kind} onPress={() => setF({ ...f, kind })} />)}</GrupSalloni>
    <GrupSalloni>
      <Zgjedhja teksti="I gjithë salloni" zgjedhur={f.category_id === null} onPress={() => setF({ ...f, category_id: null })} />
      {kategorite.map((k) => <Zgjedhja key={k.id} teksti={k.name} zgjedhur={f.category_id === k.id}
        onPress={() => setF({ ...f, category_id: k.id })} />)}
    </GrupSalloni>
    {f.kind === 'weekly' ? <GrupSalloni>{ditet.map((d,i) => <Zgjedhja key={d}
      teksti={d} zgjedhur={f.weekday === i+1} onPress={() => setF({ ...f, weekday: i+1 })} />)}</GrupSalloni> :
      <Fusha etiketa="Data (VVVV-MM-DD)" value={f.day ?? ''} maxLength={10} onChangeText={(day) => setF({ ...f, day })} />}
    {f.kind !== 'holiday' && <>
      <Fusha etiketa="Nga (OO:MM)" value={f.opens} maxLength={5} onChangeText={(opens) => setF({ ...f, opens })} />
      <Fusha etiketa="Deri (OO:MM)" value={f.closes} maxLength={5} onChangeText={(closes) => setF({ ...f, closes })} />
    </>}
    <Butoni teksti="Ruaj orarin" dukeNgarkuar={ruajtja} joAktiv={!!gabim} onPress={() => void ruaj()} />
    {id && <Butoni teksti="Rregull i ri" varianti="tekst" onPress={() => { setId(undefined); setF(model(f.kind)); }} />}
    {!!mesazhi && <TekstSalloni>{mesazhi}</TekstSalloni>}
    <TitullSalloni>Rregullat e ruajtura</TitullSalloni>
    {data?.map((r) => <KarteSalloni key={r.id}>
      <TitullSalloni>{llojet[r.kind]} · {r.kind === 'weekly' ? ditet[(r.weekday ?? 1)-1] : r.day}</TitullSalloni>
      <TekstSalloni>{r.opens.slice(0,5)}–{r.closes.slice(0,5)} · {kategorite.find((k) => k.id === r.category_id)?.name ?? 'I gjithë salloni'}</TekstSalloni>
      <GrupSalloni>
        <Butoni teksti="Ndrysho" varianti="dytesor" onPress={() => {
          setId(r.id); setF({ ...r, weekday: r.weekday ?? 1, day: r.day ?? ditaESallonit(), opens: r.opens.slice(0,5), closes: r.closes.slice(0,5) });
        }} />
        <Butoni teksti="Hiq" varianti="rrezik" joAktiv={ruajtja} onPress={() => Alert.alert('Hiq këtë rregull?', undefined, [
          { text: 'Jo', style: 'cancel' }, { text: 'Po, hiqe', style: 'destructive', onPress: () => void ruaj(r.id) },
        ])} />
      </GrupSalloni>
    </KarteSalloni>)}
  </Faqja>;
}
