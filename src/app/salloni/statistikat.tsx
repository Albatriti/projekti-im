import { router } from 'expo-router';
import { useCallback, useState } from 'react';

import Faqja, { GrupSalloni, KarteSalloni, TekstSalloni, TitullSalloni } from '@/components/salloni/FaqjaESallonit';
import Zgjedhja from '@/components/salloni/Zgjedhja';
import Butoni from '@/components/ui/Butoni';
import Fusha from '@/components/ui/Fusha';
import { ditaESallonit, rpcSalloni, shtoDite, useLeximSalloni } from '@/lib/salloni/operacionet';

type Stat = { total:number; confirmed:number; completed:number; rejected:number; cancelled:number; pending:number;
  priced_count:number; booked_value:number|null; missing_prices:number; returning:number;
  trends:{period:string;count:number}[];services:{name:string;count:number}[];
  categories:{name:string;count:number}[];hours:{hour:number;count:number}[] };
type Pasqyra = { cancellations:{hour:number;count:number}[];capacity:{name:string;open_hours:number;reserved_hours:number}[] };
const grupet = [['day','Ditë'],['week','Javë'],['month','Muaj']] as const;
const eVlefshme = (d:string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && Number.isFinite(Date.parse(d)) && new Date(d).toISOString().slice(0,10)===d;
export default function Statistikat() {
  const [dates,setDates]=useState(() => ({nga:shtoDite(ditaESallonit(),-29), deri:shtoDite(ditaESallonit(),1)}));
  const [applied,setApplied]=useState(dates);
  const [grupimi,setGrupimi]=useState<'day'|'week'|'month'>('day');
  const [gabimDate,setGabimDate]=useState(false);
  const lexo=useCallback((s:AbortSignal)=>rpcSalloni<Stat>('statistikat_e_sallonit',{...applied,grupimi},s),[applied,grupimi]);
  const {data,duke,gabim,rifresko}=useLeximSalloni(lexo, true);
  const [sot]=useState(()=>ditaESallonit());
  const lexoPasqyren=useCallback((s:AbortSignal)=>rpcSalloni<Pasqyra>('pasqyra_e_orarit',{
    nga:shtoDite(sot,-28),deri:sot,
  },s),[sot]);
  const pasqyra=useLeximSalloni(lexoPasqyren,true);
  return <Faqja title="Statistikat" duke={duke} gabim={gabim} rifresko={rifresko}>
    <Butoni teksti="Kthehu" varianti="tekst" onPress={() => router.replace('/salloni/me-shume')} />
    <Fusha etiketa="Nga (VVVV-MM-DD)" value={dates.nga} maxLength={10} onChangeText={(nga)=>setDates({...dates,nga})} />
    <Fusha etiketa="Deri, pa përfshirë këtë datë" value={dates.deri} maxLength={10} onChangeText={(deri)=>setDates({...dates,deri})} />
    <Butoni teksti="Zbato datat" varianti="dytesor" onPress={()=>{
      const diff=(Date.parse(dates.deri)-Date.parse(dates.nga))/86400000;
      const valid=eVlefshme(dates.nga)&&eVlefshme(dates.deri)&&diff>=1&&diff<=366;
      setGabimDate(!valid); if(valid)setApplied(dates);
    }} />
    {gabimDate && <TekstSalloni>Zgjidh një periudhë të vlefshme deri në 366 ditë.</TekstSalloni>}
    <GrupSalloni>{grupet.map(([id,title])=><Zgjedhja key={id} teksti={title} zgjedhur={id===grupimi} onPress={()=>setGrupimi(id)} />)}</GrupSalloni>
    {data && <>
      <TekstSalloni>{applied.nga} – {shtoDite(applied.deri,-1)} · Ora e sallonit</TekstSalloni>
      {data.total===0 && <TekstSalloni>Nuk ka termine për këtë periudhë.</TekstSalloni>}
      <GrupSalloni>{[['Gjithsej',data.total],['Konfirmuar',data.confirmed],['Përfunduar',data.completed],
        ['Në pritje',data.pending],['Refuzuar',data.rejected],['Anuluar',data.cancelled]].map(([label,value])=>
        <KarteSalloni key={label}><TitullSalloni>{value}</TitullSalloni><TekstSalloni>{label}</TekstSalloni></KarteSalloni>)}</GrupSalloni>
      <TekstSalloni>Refuzime · {data.total ? Math.round(100*data.rejected/data.total)+'%' : '—'} · Anulime · {data.total ? Math.round(100*data.cancelled/data.total)+'%' : '—'}</TekstSalloni>
      <TekstSalloni>Klientë të rikthyer (2+ vizita të kryera në periudhë) · {data.returning}</TekstSalloni>
      <TekstSalloni>Vlera e vlerësuar e termineve · {data.booked_value===null ? 'Pa çmime historike' : data.booked_value+' €'} · {data.missing_prices} pa çmim historik</TekstSalloni>
      <TekstSalloni>Vlera bazohet në çmimet e ruajtura gjatë rezervimit. Pagesat nuk regjistrohen këtu.</TekstSalloni>
      <TitullSalloni>Trendi i termineve</TitullSalloni>
      {data.trends.map(r=><TekstSalloni key={r.period}>{r.period} · {r.count}</TekstSalloni>)}
      <TitullSalloni>Shërbimet më të rezervuara</TitullSalloni>
      {data.services.map(r=><TekstSalloni key={r.name}>{r.name} · {r.count}</TekstSalloni>)}
      <TitullSalloni>Kategoritë më të rezervuara</TitullSalloni>
      {data.categories.map(r=><TekstSalloni key={r.name}>{r.name} · {r.count}</TekstSalloni>)}
      <TitullSalloni>Orët më të frekuentuara</TitullSalloni>
      {data.hours.map(r=><TekstSalloni key={r.hour}>{String(r.hour).padStart(2,'0')}:00 · {r.count}</TekstSalloni>)}
    </>}
    <TitullSalloni>Pasqyra e 28 ditëve të plota</TitullSalloni>
    {pasqyra.duke && <TekstSalloni>Po ngarkohet pasqyra…</TekstSalloni>}
    {pasqyra.gabim && <TekstSalloni>Pasqyra nuk është në dispozicion.</TekstSalloni>}
    {pasqyra.data?.cancellations.map(x=><TekstSalloni key={x.hour}>Anulime në orën {x.hour}:00 · {x.count}</TekstSalloni>)}
    {pasqyra.data?.capacity.map(x=><KarteSalloni key={x.name}>
      <TekstSalloni>{x.name} · {x.reserved_hours} nga {x.open_hours} orë të rezervuara</TekstSalloni>
    </KarteSalloni>)}
    <TekstSalloni>Kapaciteti llogaritet sipas orarit aktual. Shqyrto oraret me pak rezervime dhe shumë anulime para se të ndryshosh orarin.</TekstSalloni>
  </Faqja>;
}
