import { router } from 'expo-router';

import Faqja, { GrupSalloni, KarteSalloni, TekstSalloni, TitullSalloni } from '@/components/salloni/FaqjaESallonit';
import TerminiPamja from '@/components/salloni/TerminiPamja';
import Butoni from '@/components/ui/Butoni';
import { rpcSalloni, useLeximSalloni, type Permbledhja, type TerminiOperacional } from '@/lib/salloni/operacionet';

const lexo = (signal: AbortSignal) => rpcSalloni<Permbledhja>('permbledhja_e_sallonit', {}, signal);
export default function PermbledhjaESallonit() {
  const { data, duke, gabim, rifresko } = useLeximSalloni(lexo, true);
  const rreshti = (t: TerminiOperacional) => <TerminiPamja key={t.id} termini={t} completed={!!t.completed_at}
    onPress={() => router.push({ pathname: '/salloni/termini/[id]', params: { id: String(t.id) } })} />;
  return <Faqja title="Përmbledhje" duke={duke} gabim={gabim} rifresko={rifresko}>
    {data && <>
      <TekstSalloni>{data.day} · Ora e sallonit</TekstSalloni>
      <GrupSalloni>
        {[['Termine sot', data.counts.total], ['Konfirmuar', data.counts.confirmed],
          ['Përfunduar', data.counts.completed], ['Në pritje gjithsej', data.pending],
          ['Anuluar', data.counts.cancelled], ['Refuzuar', data.counts.rejected]].map(([label, value]) =>
          <KarteSalloni key={label}><TitullSalloni>{value}</TitullSalloni><TekstSalloni>{label}</TekstSalloni></KarteSalloni>)}
      </GrupSalloni>
      <TitullSalloni>Veprime të shpejta</TitullSalloni>
      <GrupSalloni>
        <Butoni teksti="Kërkesat" varianti="dytesor" onPress={() => router.navigate('/salloni/kerkesat')} />
        <Butoni teksti="Kalendari" varianti="dytesor" onPress={() => router.navigate('/salloni/kalendari')} />
        <Butoni teksti="Termin manual" varianti="dytesor" onPress={() => router.push('/salloni/manual')} />
        <Butoni teksti="Orari i punës" varianti="dytesor" onPress={() => router.push('/salloni/orari')} />
      </GrupSalloni>
      <TitullSalloni>Termini i radhës</TitullSalloni>
      {data.next ? rreshti(data.next) : <TekstSalloni>Nuk ka termine të ardhshme të konfirmuara.</TekstSalloni>}
      <TitullSalloni>Terminet e sotme</TitullSalloni>
      {data.timeline.length ? data.timeline.map(rreshti) : <TekstSalloni>Nuk ka termine sot.</TekstSalloni>}
      <TitullSalloni>Kërkesat e fundit</TitullSalloni>
      {data.recent.length ? data.recent.map(rreshti) : <TekstSalloni>Nuk ka kërkesa në pritje.</TekstSalloni>}
    </>}
  </Faqja>;
}
