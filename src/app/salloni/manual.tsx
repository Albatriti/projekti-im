import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Alert } from 'react-native';

import Faqja, { GrupSalloni, TekstSalloni, TitullSalloni } from '@/components/salloni/FaqjaESallonit';
import Zgjedhja from '@/components/salloni/Zgjedhja';
import Butoni from '@/components/ui/Butoni';
import Fusha from '@/components/ui/Fusha';
import { useToast } from '@/components/ui/Toast';
import { merrSherbimet } from '@/data/api';
import { kohezgjatja } from '@/lib/koha';
import { useMundTeVeproje, useQasjaESallonit } from '@/lib/salloni/QasjaESallonit';
import { ditaESallonit, gabimiISallonit, oraESallonit, rpcSalloni, shtoDite, useLeximSalloni, type OraELire } from '@/lib/salloni/operacionet';
import { llojiIGabimit } from '@/lib/salloni/terminet';
import { useKategoriteESallonit } from '@/lib/salloni/useKategoriteESallonit';

export default function TerminManual() {
  const { dita: param } = useLocalSearchParams<{ dita?: string }>();
  const sot = ditaESallonit();
  const [dita, setDita] = useState(param && /^\d{4}-\d{2}-\d{2}$/.test(param) && Number.isFinite(Date.parse(param)) && param >= sot && param <= shtoDite(sot,60) ? param : sot);
  const [id, setId] = useState<number>();
  const [ora, setOra] = useState<string>();
  const [emri, setEmri] = useState('');
  const [shenime, setShenime] = useState('');
  const [ruajtja, setRuajtja] = useState(false);
  const [gabimi, setGabimi] = useState('');
  const mundTeVeproje = useMundTeVeproje();
  const lock = useRef(false);
  const { provoPerseri } = useQasjaESallonit();
  const toast = useToast();
  const katalogu = useLeximSalloni(merrSherbimet);
  const kategorite = useKategoriteESallonit();
  const sherbimi = katalogu.data?.find((s) => s.id === id);
  const lexo = useCallback((s: AbortSignal) => id
    ? rpcSalloni<OraELire[]>('oraret_e_rezervimit', { sherbimi: id, nga: dita }, s)
    : Promise.resolve([]), [id, dita]);
  const oraret = useLeximSalloni(lexo, true);
  const zgjedhur = oraret.data?.some((r) => r.starts_at === ora);

  async function ruaj() {
    if (!mundTeVeproje() || !sherbimi || !ora || !zgjedhur || lock.current || emri.trim().length < 2) return;
    lock.current = true; setRuajtja(true); setGabimi('');
    try {
      const krijuar = await rpcSalloni<number>('shto_termin_manual', { sherbimi: sherbimi.id, fillimi: ora, emri, shenime });
      toast('Termini manual u konfirmua.');
      router.replace({ pathname: '/salloni/termini/[id]', params: { id: String(krijuar) } });
    } catch (e) {
      if (llojiIGabimit(e) === 'qasja') provoPerseri();
      else { setGabimi(gabimiISallonit(e)); setOra(undefined); await oraret.rifresko(); }
    } finally { lock.current = false; setRuajtja(false); }
  }
  return <Faqja title="Termin manual" duke={katalogu.duke || oraret.duke} gabim={katalogu.gabim || oraret.gabim}
    rifresko={() => { void katalogu.rifresko(); void oraret.rifresko(); }}>
    <Butoni teksti="Kthehu" varianti="tekst" onPress={() => router.canGoBack() ? router.back() : router.replace('/salloni/kalendari')} />
    <TitullSalloni>Shërbimi</TitullSalloni>
    <GrupSalloni>{katalogu.data?.map((s) => <Zgjedhja key={s.id} teksti={s.name}
      zgjedhur={s.id === id} onPress={() => { setId(s.id); setOra(undefined); }} />)}</GrupSalloni>
    {sherbimi && <TekstSalloni>{kategorite.find((k) => k.id === sherbimi.category_id)?.name} · {kohezgjatja(sherbimi.duration_min)}</TekstSalloni>}
    <TitullSalloni>{dita} · Ora e sallonit</TitullSalloni>
    <GrupSalloni>
      <Butoni teksti="Mbrapa" varianti="dytesor" joAktiv={dita <= sot} onPress={() => { setDita(shtoDite(dita,-1)); setOra(undefined); }} />
      <Butoni teksti="Sot" varianti="dytesor" onPress={() => { setDita(sot); setOra(undefined); }} />
      <Butoni teksti="Para" varianti="dytesor" joAktiv={dita >= shtoDite(sot,60)} onPress={() => { setDita(shtoDite(dita,1)); setOra(undefined); }} />
    </GrupSalloni>
    <GrupSalloni>{oraret.data?.map((r) => <Zgjedhja key={r.starts_at} teksti={oraESallonit(r.starts_at)}
      zgjedhur={ora === r.starts_at} onPress={() => setOra(r.starts_at)} />)}</GrupSalloni>
    {id && !oraret.duke && oraret.data?.length === 0 && <TekstSalloni>Nuk ka orare të lira për këtë ditë.</TekstSalloni>}
    <Fusha etiketa="Emri i klientit" value={emri} maxLength={60} onChangeText={setEmri} />
    <Fusha etiketa="Shënim privat (opsional)" value={shenime} maxLength={300} multiline onChangeText={setShenime} />
    {!!gabimi && <TekstSalloni>{gabimi}</TekstSalloni>}
    <Butoni teksti="Konfirmo terminin" joAktiv={!zgjedhur || emri.trim().length < 2 || oraret.duke}
      dukeNgarkuar={ruajtja} onPress={() => {
        if (!ora || !sherbimi) return;
        Alert.alert('Konfirmo terminin manual?', sherbimi.name + ' · ' + dita + ', ' + oraESallonit(ora), [
          { text: 'Kthehu', style: 'cancel' }, { text: 'Konfirmo', onPress: () => void ruaj() },
        ]);
      }} />
  </Faqja>;
}
