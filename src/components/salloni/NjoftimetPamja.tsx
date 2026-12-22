import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import Faqja, { GrupSalloni, KarteSalloni, TekstSalloni, TitullSalloni } from '@/components/salloni/FaqjaESallonit';
import Butoni from '@/components/ui/Butoni';
import { MADHESIA_E_FAQES_SE_NJOFTIMEVE, merrNjoftimet, shenoNjoftimet, type Njoftimi } from '@/data/njoftimet';
import { useSinjaliITermineve } from '@/lib/njoftimet';
import { ditaESallonit, oraESallonit } from '@/lib/oraSallonit';
import { useQasjaESallonit } from '@/lib/salloni/QasjaESallonit';
import { llojiIGabimit } from '@/lib/salloni/terminet';
import { useSesioni } from '@/lib/sesioni';

const teksti: Record<string, string> = {
  request: 'Kërkesë e re për termin',
  confirmed: 'Termini u konfirmua',
  rejected: 'Termini u refuzua',
  cancelled: 'Termini u anulua',
  completed: 'Termini përfundoi',
  schedule: 'Orari i sallonit ndryshoi',
  rescheduled: 'Termini u zhvendos',
};

export default function NjoftimetPamja({ owner = false }: { owner?: boolean }) {
  const { perdoruesi } = useSesioni();
  return perdoruesi ? <Lista key={perdoruesi.id} id={perdoruesi.id} owner={owner} /> : null;
}

function Lista({ id, owner }: { id: string; owner: boolean }) {
  const [lista, setLista] = useState<Njoftimi[]>([]);
  const [pas, setPas] = useState<number | null>(null);
  const [duke, setDuke] = useState(true);
  const [ndryshimi, setNdryshimi] = useState(0);
  const [gabim, setGabim] = useState(false);
  const [palexuar, setPalexuar] = useState(0);
  const [dukeRuajtur, setDukeRuajtur] = useState(false);
  const [gabimRuajtjeje, setGabimRuajtjeje] = useState(false);
  const fokusuar = useRef(false);
  const ruajtja = useRef(false);
  const version = useSinjaliITermineve();
  const { provoPerseri } = useQasjaESallonit();
  const audience = owner ? 'owner' : 'customer';

  useFocusEffect(useCallback(() => {
    fokusuar.current = true;
    return () => { fokusuar.current = false; };
  }, []));

  useFocusEffect(useCallback(() => {
    // Both a local read change and an incoming event invalidate this page.
    void ndryshimi;
    void version;
    const abort = new AbortController();
    setDuke(true);
    setGabim(false);
    void merrNjoftimet({ id, audience }, pas, abort.signal).then((r) => {
      if (abort.signal.aborted) return;
      setLista(r.lista);
      setPalexuar(r.palexuar);
    }).catch((e) => {
      if (abort.signal.aborted) return;
      setLista([]);
      setPalexuar(0);
      if (owner && llojiIGabimit(e) === 'qasja') provoPerseri();
      else setGabim(true);
    }).finally(() => { if (!abort.signal.aborted) setDuke(false); });
    return () => abort.abort();
  }, [id, audience, pas, ndryshimi, version, owner, provoPerseri]));

  async function lexo(njoftimiId?: number) {
    if (ruajtja.current) return false;
    ruajtja.current = true;
    setDukeRuajtur(true);
    setGabimRuajtjeje(false);
    try {
      await shenoNjoftimet({ id, audience }, njoftimiId);
      setNdryshimi((v) => v + 1);
      return true;
    } catch (e) {
      if (owner && llojiIGabimit(e) === 'qasja') provoPerseri();
      else setGabimRuajtjeje(true);
      return false;
    } finally {
      ruajtja.current = false;
      setDukeRuajtur(false);
    }
  }

  async function hap(n: Njoftimi) {
    if (!n.appointment_id || (n.read_at === null && !await lexo(n.id)) || !fokusuar.current) return;
    const termini = String(n.appointment_id);
    if (owner) router.navigate({ pathname: '/salloni/termini/[id]', params: { id: termini } });
    else router.navigate({ pathname: '/terminet', params: { termini, njoftimi: n.id + '-' + Date.now() } });
  }

  return <Faqja title="Njoftimet" duke={duke} gabim={gabim}
    rifresko={() => { setPas(null); setNdryshimi((v) => v + 1); }}>
    <Butoni teksti="Kthehu" varianti="tekst" onPress={() => router.replace(owner ? '/salloni/me-shume' : '/profili')} />
    <TekstSalloni>Të palexuara · {palexuar}</TekstSalloni>
    <Butoni teksti="Shëno të gjitha si të lexuara" varianti="dytesor" joAktiv={!palexuar || dukeRuajtur}
      onPress={() => void lexo()} />
    {gabimRuajtjeje && <TekstSalloni>Njoftimi nuk u shënua si i lexuar. Provo përsëri.</TekstSalloni>}
    {lista.map((n) => <KarteSalloni key={n.id}>
      <TitullSalloni>{teksti[n.kind] ?? 'Njoftim'}</TitullSalloni>
      <TekstSalloni>{ditaESallonit(new Date(n.created_at))} · {oraESallonit(n.created_at)}{n.read_at ? ' · Lexuar' : ' · Pa lexuar'}</TekstSalloni>
      <GrupSalloni>
        {!n.read_at && <Butoni teksti="Shëno si të lexuar" varianti="tekst" joAktiv={dukeRuajtur}
          onPress={() => void lexo(n.id)} />}
        {n.appointment_id !== null && <Butoni teksti="Shiko terminin" varianti="tekst" joAktiv={dukeRuajtur}
          onPress={() => void hap(n)} />}
      </GrupSalloni>
    </KarteSalloni>)}
    {!duke && !gabim && !lista.length && <TekstSalloni>Nuk ka njoftime në këtë faqe.</TekstSalloni>}
    {pas !== null && <Butoni teksti="Faqja e parë" varianti="tekst" onPress={() => setPas(null)} />}
    {lista.length === MADHESIA_E_FAQES_SE_NJOFTIMEVE && <Butoni teksti="Faqja tjetër" varianti="dytesor"
      onPress={() => setPas(lista.at(-1)?.id ?? null)} />}
  </Faqja>;
}
