import { cmimiTerminit } from '@/lib/cmimiTerminit';
import { router } from 'expo-router';
import { useCallback, useState } from 'react';

import Faqja, { GrupSalloni, KarteSalloni, TekstSalloni, TitullSalloni } from '@/components/salloni/FaqjaESallonit';
import Butoni from '@/components/ui/Butoni';
import Fusha from '@/components/ui/Fusha';
import { ditaESallonit, rpcSalloni, useLeximSalloni } from '@/lib/salloni/operacionet';

type Klienti = { handle:number; name:string|null; appointments:number; visits:number;
  last_visit:string|null; next_appointment:string|null; manual:boolean };
type Vizita = { id:number; starts_at:string; service_name:string; status:string; completed_at:string|null; booked_price:number|null; current_price?:number|null };

function data(t: string|null) { return t ? ditaESallonit(new Date(t)) : '—'; }
export default function Klientet() {
  const [teksti,setTeksti]=useState('');
  const [kerkimi,setKerkimi]=useState('');
  const [pas,setPas]=useState<number|null>(null);
  const [klienti,setKlienti]=useState<Klienti>();
  const lexo=useCallback((s:AbortSignal)=>rpcSalloni<Klienti[]>('klientet_e_sallonit',{kerkimi,pas},s),[kerkimi,pas]);
  const lista=useLeximSalloni(lexo, true);
  return <Faqja title="Klientët" duke={lista.duke} gabim={lista.gabim} rifresko={lista.rifresko}>
    <Butoni teksti="Kthehu" varianti="tekst" onPress={() => router.replace('/salloni/me-shume')} />
    {klienti ? <Historia key={klienti.handle} klienti={klienti} mbyll={() => setKlienti(undefined)} /> : <>
      <Fusha etiketa="Kërko sipas emrit" value={teksti} maxLength={100} onChangeText={setTeksti}
        onSubmitEditing={() => {setKerkimi(teksti);setPas(null);}} />
      <Butoni teksti="Kërko" varianti="dytesor" onPress={() => {setKerkimi(teksti);setPas(null);}} />
      {lista.data?.map(k => <KarteSalloni key={k.handle}>
        <TitullSalloni>{k.name ?? 'Emër i paplotësuar'}{k.manual ? ' · Manual' : ''}</TitullSalloni>
        <TekstSalloni>{k.visits} vizita të kryera · {k.appointments} termine gjithsej</TekstSalloni>
        <TekstSalloni>E fundit · {data(k.last_visit)} · E ardhshmja · {data(k.next_appointment)}</TekstSalloni>
        <Butoni teksti="Historia e termineve" varianti="tekst" onPress={() => setKlienti(k)} />
      </KarteSalloni>)}
      {lista.data?.length===0 && <TekstSalloni>Nuk ka klientë për këtë kërkim.</TekstSalloni>}
      <GrupSalloni>
        {pas!==null && <Butoni teksti="Faqja e parë" varianti="tekst" onPress={() => setPas(null)} />}
        {lista.data?.length===50 && <Butoni teksti="Faqja tjetër" varianti="dytesor" onPress={() => setPas(lista.data?.at(-1)?.handle ?? null)} />}
      </GrupSalloni>
    </>}
  </Faqja>;
}
const statuset: Record<string,string> = {ne_pritje:'Në pritje', konfirmuar:'Konfirmuar', refuzuar:'Refuzuar', anuluar:'Anuluar'};
function Historia({ klienti,mbyll }:{klienti:Klienti;mbyll:()=>void}) {
  const [pas,setPas]=useState<Vizita>();
  const lexo=useCallback((s:AbortSignal)=>rpcSalloni<Vizita[]>('historia_e_klientit',{
    termini:klienti.handle,pas_koha:pas?.starts_at ?? null,pas_id:pas?.id ?? null,
  },s),[klienti.handle,pas]);
  const lista=useLeximSalloni(lexo, true);
  return <>
    <Butoni teksti="Lista e klientëve" varianti="tekst" onPress={mbyll} />
    <TitullSalloni>{klienti.name ?? 'Emër i paplotësuar'}</TitullSalloni>
    {lista.duke && <TekstSalloni>Po ngarkohet historia…</TekstSalloni>}
    {lista.gabim && <Butoni teksti="Provo përsëri" onPress={() => void lista.rifresko()} />}
    {lista.data?.length===0 && <TekstSalloni>Nuk ka termine në këtë faqe.</TekstSalloni>}
    {lista.data?.map(v => {
      const cmimi = cmimiTerminit(v.booked_price, v.current_price);
      return <KarteSalloni key={v.id}>
      <TekstSalloni>{data(v.starts_at)} · {v.service_name} · {v.completed_at?'Përfunduar':statuset[v.status]}</TekstSalloni>
      <TekstSalloni>{[cmimi.etiketa, cmimi.vlera].filter(Boolean).join(' · ')}</TekstSalloni>
      <Butoni teksti="Shiko terminin" varianti="tekst" onPress={() => router.push({pathname:'/salloni/termini/[id]',params:{id:String(v.id)}})} />
      </KarteSalloni>;
    })}
    <GrupSalloni>
      {pas && <Butoni teksti="Faqja e parë" varianti="tekst" onPress={()=>setPas(undefined)} />}
      {lista.data?.length===50 && <Butoni teksti="Faqja tjetër" varianti="dytesor" onPress={()=>setPas(lista.data?.at(-1))} />}
    </GrupSalloni>
  </>;
}
