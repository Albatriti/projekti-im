import { useCallback, useState } from 'react';
import Faqja, { KarteSalloni, TekstSalloni } from '@/components/salloni/FaqjaESallonit';
import Butoni from '@/components/ui/Butoni';
import { rpcSalloni, useLeximSalloni, oraESallonit } from '@/lib/salloni/operacionet';
import { useRuaj } from '@/lib/salloni/useRuaj';

type Rreshti = { id:number; service_name:string; day:string; customer_name:string|null; first_slot:string|null };
export default function Pritja({ owner=false }: { owner?:boolean }) {
  const [pas,setPas]=useState<number|null>(null);
  const lexo=useCallback((s:AbortSignal)=>rpcSalloni<Rreshti[]>('lista_e_pritjes',{pronari:owner,pas},s),[owner,pas]);
  const lista=useLeximSalloni(lexo,true);
  const ruajtja=useRuaj();
  return <Faqja title="Lista e pritjes" duke={lista.duke} gabim={lista.gabim} rifresko={lista.rifresko}>
    <TekstSalloni>Ora e lirë është një sugjerim. Rezervimi bëhet veçmas.</TekstSalloni>
    {lista.data?.length===0 && <TekstSalloni>Nuk ka kërkesa aktive në këtë faqe.</TekstSalloni>}
    {lista.data?.map(r=><KarteSalloni key={r.id}>
      <TekstSalloni>{r.day} · {r.service_name}{owner && r.customer_name ? ' · '+r.customer_name : ''}</TekstSalloni>
      <TekstSalloni>{r.first_slot ? 'Ora e parë e lirë · '+oraESallonit(r.first_slot) : 'Ende pa orë të lirë'}</TekstSalloni>
      <Butoni teksti="Mbyll kërkesën" varianti="tekst" joAktiv={ruajtja.duke} onPress={()=>void ruajtja.ruaj(async()=>{
        await rpcSalloni('mbyll_pritjen',{rreshti:r.id,pronari:owner}); await lista.rifresko();
      })}/>
    </KarteSalloni>)}
    {!!ruajtja.mesazhi && <TekstSalloni>{ruajtja.mesazhi}</TekstSalloni>}
    {pas!==null && <Butoni teksti="Faqja e parë" varianti="tekst" onPress={()=>setPas(null)}/>}
    {lista.data?.length===50 && <Butoni teksti="Faqja tjetër" onPress={()=>setPas(lista.data?.at(-1)?.id ?? null)}/>}
  </Faqja>;
}
