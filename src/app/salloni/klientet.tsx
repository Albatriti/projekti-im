import { router } from 'expo-router';
import { useCallback, useState } from 'react';

import Faqja from '@/components/salloni/KornizaSallonit';
import PaneliSallonit from '@/components/salloni/PaneliSallonit';
import { Avatari, Bosh, Kerkimi, ListaNeKarte, Mesazhi, Rreshti } from '@/components/salloni/Pjeset';
import { pamjaEStatusit } from '@/components/terminet/statusi';
import Butoni from '@/components/ui/Butoni';
import { SkeletonLista } from '@/components/ui/Skeleton';
import type { Statusi } from '@/data/api';
import { cmimiTerminit } from '@/lib/cmimiTerminit';
import { ditaMeFjale } from '@/lib/salloni/datat';
import { ditaESallonit, oraESallonit, rpcSalloni, useLeximSalloni } from '@/lib/salloni/operacionet';
import { telefono } from '@/lib/salloni/telefono';
import { useTema } from '@/theme/Tema';

type Klienti = { handle: number; name: string | null; appointments: number; visits: number;
  last_visit: string | null; next_appointment: string | null; manual: boolean; phone?: string | null; favorite_service?: string | null };
type Vizita = { id: number; starts_at: string; service_name: string; status: Statusi; completed_at: string | null;
  booked_price: number | null; current_price?: number | null };

const MADHESIA = 50;
const dita = (t: string) => ditaMeFjale(ditaESallonit(new Date(t)));

function pershkrimi(k: Klienti) {
  const vizita = k.visits === 1 ? '1 vizitë' : `${k.visits} vizita`;
  if (k.next_appointment) return `${vizita} · vjen ${dita(k.next_appointment).toLowerCase()}`;
  if (k.last_visit) return `${vizita} · e fundit ${dita(k.last_visit).toLowerCase()}`;
  return `${vizita} · ${k.appointments} ${k.appointments === 1 ? 'rezervim' : 'rezervime'}`;
}

export default function Klientet() {
  const [kerkimi, setKerkimi] = useState('');
  const [pas, setPas] = useState<number | null>(null);
  const [klienti, setKlienti] = useState<Klienti | null>(null);
  const lexo = useCallback((s: AbortSignal) => rpcSalloni<Klienti[]>('klientet_e_sallonit', { kerkimi, pas }, s), [kerkimi, pas]);
  const lista = useLeximSalloni(lexo, true);

  return (
    <Faqja title="Klientet" mbrapa="/salloni/me-shume" duke={lista.duke} gabim={lista.gabim} rifresko={lista.rifresko}>
      <Kerkimi etiketa="Kërko sipas emrit" onKerko={(t) => { setKerkimi(t); setPas(null); }} />
      {!lista.data && lista.duke && <SkeletonLista />}
      {!!lista.data?.length && <ListaNeKarte>
        {lista.data.map((k) => <Rreshti key={k.handle} para={<Avatari emri={k.name} />} teksti={k.name ?? 'Pa emër'}
          pershkrimi={pershkrimi(k)} onPress={() => setKlienti(k)} />)}
      </ListaNeKarte>}
      {lista.data?.length === 0 && (kerkimi
        ? <Bosh ikona="kerko" titulli="Asnjë klientë me këtë emër" />
        : <Bosh ikona="njerez" titulli="Ende nuk ka klientë" teksti="Shfaqen këtu pas rezervimit të parë." />)}
      {lista.data?.length === MADHESIA && <Butoni teksti="Faqja tjetër" varianti="dytesor" iPlote onPress={() => setPas(lista.data?.at(-1)?.handle ?? null)} />}
      {pas !== null && <Butoni teksti="Kthehu te fillimi" varianti="tekst" onPress={() => setPas(null)} />}

      <PaneliSallonit dukshem={!!klienti} onMbyll={() => setKlienti(null)} titulli={klienti?.name ?? 'Pa emër'}
        pershkrimi={klienti ? `${pershkrimi(klienti)}${klienti.manual ? ' · shtuar nga salloni' : ''}` : undefined}>
        {(mbyll) => klienti && <>
          {(!!klienti.phone || !!klienti.favorite_service) && <ListaNeKarte>
            {!!klienti.phone && <Rreshti ikona="telefono" teksti={klienti.phone} pershkrimi="Telefono klienten" onPress={() => telefono(klienti.phone ?? '')} />}
            {!!klienti.favorite_service && <Rreshti ikona="zemra" teksti={klienti.favorite_service} pershkrimi="Shërbimi që e bën më shpesh" />}
          </ListaNeKarte>}
          <Historia key={klienti.handle} klienti={klienti}
          hap={(id) => mbyll(() => router.push({ pathname: '/salloni/termini/[id]', params: { id: String(id) } }))} />
        </>}
      </PaneliSallonit>
    </Faqja>
  );
}

function Historia({ klienti, hap }: { klienti: Klienti; hap: (id: number) => void }) {
  const n = useTema().tema.ngjyrat;
  const [pas, setPas] = useState<Vizita>();
  const lexo = useCallback((s: AbortSignal) => rpcSalloni<Vizita[]>('historia_e_klientit', {
    termini: klienti.handle, pas_koha: pas?.starts_at ?? null, pas_id: pas?.id ?? null,
  }, s), [klienti.handle, pas]);
  const { data, duke, gabim, rifresko } = useLeximSalloni(lexo, true);
  return <>
    {!data && duke && <SkeletonLista />}
    {gabim && <><Mesazhi gabim>Historia nuk u ngarkua.</Mesazhi><Butoni teksti="Provo përsëri" varianti="dytesor" iPlote onPress={() => void rifresko()} /></>}
    {!!data?.length && <ListaNeKarte>
      {data.map((v) => <Rreshti key={v.id} teksti={v.service_name} vlera={cmimiTerminit(v.booked_price, v.current_price).vlera ?? undefined}
        pershkrimi={`${dita(v.starts_at)} · ${oraESallonit(v.starts_at)}\n${v.completed_at ? 'I kryer' : pamjaEStatusit(v.status, n).teksti}`}
        zbehte={v.status === 'anuluar' || v.status === 'refuzuar'} onPress={() => hap(v.id)} />)}
    </ListaNeKarte>}
    {data?.length === 0 && <Mesazhi>Nuk ka më termine.</Mesazhi>}
    {data?.length === MADHESIA && <Butoni teksti="Më të vjetrat" varianti="dytesor" iPlote onPress={() => setPas(data.at(-1))} />}
    {pas && <Butoni teksti="Kthehu te më të rejat" varianti="tekst" iPlote onPress={() => setPas(undefined)} />}
  </>;
}
