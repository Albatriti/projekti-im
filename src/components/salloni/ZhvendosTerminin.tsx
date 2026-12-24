import { useState } from 'react';
import { Alert } from 'react-native';
import { TekstSalloni } from '@/components/salloni/FaqjaESallonit';
import Butoni from '@/components/ui/Butoni';
import Fusha from '@/components/ui/Fusha';
import { ditaESallonit, kohaESallonit, oraESallonit } from '@/lib/oraSallonit';
import { rpcSalloni } from '@/lib/salloni/operacionet';
import type { TerminiISallonit } from '@/lib/salloni/terminet';
import { useRuaj } from '@/lib/salloni/useRuaj';

export default function ZhvendosTerminin({ termini, refresh }: { termini:TerminiISallonit;refresh:()=>Promise<void> }) {
  const [dita,setDita]=useState(()=>ditaESallonit(new Date(termini.starts_at)));
  const [ora,setOra]=useState(()=>oraESallonit(termini.starts_at));
  const [rezultatet,setRezultatet]=useState<{starts_at:string}[]>();
  const ruaj=useRuaj();
  function kerko() {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dita) || !Number.isFinite(Date.parse(dita)) ||
      !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(ora)) {ruaj.setMesazhi('Kontrollo datën dhe orën.');return;}
    void ruaj.ruaj(async()=>{
      const preferuar = kohaESallonit(dita, ora);
      setRezultatet(await rpcSalloni('alternativa_termini',{sherbimi:termini.service_id,preferuar,termini:termini.id}));
    },'');
  }
  return <>
    <Fusha etiketa="Data e re (VVVV-MM-DD)" value={dita} onChangeText={setDita}/>
    <Fusha etiketa="Ora e preferuar (OO:MM)" value={ora} onChangeText={setOra}/>
    <Butoni teksti="Gjej orare për zhvendosje" dukeNgarkuar={ruaj.duke} onPress={kerko}/>
    {rezultatet?.length===0 && <TekstSalloni>Nuk ka alternativa në këtë periudhë.</TekstSalloni>}
    {rezultatet?.map(x=>{
      const koha=ditaESallonit(new Date(x.starts_at))+' · '+oraESallonit(x.starts_at);
      return <Butoni key={x.starts_at} teksti={koha} varianti="dytesor" joAktiv={ruaj.duke} onPress={()=>Alert.alert('Zhvendos terminin?',koha,[
        {text:'Kthehu',style:'cancel'},{text:'Zhvendos',onPress:()=>void ruaj.ruaj(async()=>{
          await rpcSalloni('zhvendos_terminin',{termini:termini.id,fillimi_i_pare:termini.starts_at,fillimi_i_ri:x.starts_at});
          setRezultatet(undefined); await refresh();
        },'Termini u zhvendos.')},
      ])}/>;
    })}
    {!!ruaj.mesazhi && <TekstSalloni>{ruaj.mesazhi}</TekstSalloni>}
  </>;
}
