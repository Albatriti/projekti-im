import { useRef, useState } from 'react';
import { router } from 'expo-router';
import { Text, View } from 'react-native';
import Butoni from '@/components/ui/Butoni';
import { ditaMeFjale } from '@/lib/salloni/datat';
import { krijoStilet } from '@/theme/Tema';
import { hapesira, tipografia } from '@/theme/tokenat';
import { ditaESallonit, kohaESallonit, oraESallonit } from '@/lib/oraSallonit';
import { supabase } from '@/lib/supabase';
import { useSesioni } from '@/lib/sesioni';

export default function OraretAlternative({ service, day, zgjidh }: { service:number;day:string;zgjidh:(d:Date)=>void }) {
  const styles=useStilet();
  const { perdoruesi }=useSesioni();
  const [lista,setLista]=useState<{starts_at:string}[]>();
  const [status,setStatus]=useState('');
  const [busy,setBusy]=useState(false);
  const lock=useRef(false);
  async function vepro(pritja:boolean) {
    if(lock.current)return;
    if(pritja&&!perdoruesi){router.push('/hyrja');return;}
    lock.current=true;setBusy(true);setStatus('');
    try {
      const {data,error}=pritja ? await supabase.rpc('ruaj_pritjen',{sherbimi:service,data:day})
        : await supabase.rpc('alternativa_termini',{sherbimi:service,preferuar:kohaESallonit(day, '12:00')});
      if(error) {setStatus(error.code==='PGRST202'?'Ky funksion nuk është ende aktiv.':error.code==='PT409'?'Ka orare të lira. Rifresko listën.':'Kërkesa nuk u krye.');return;}
      if(pritja)setStatus('U shtua në listën e pritjes. Të vjen njoftim në aplikacion kur lirohet një orë.');
      else setLista(data);
    } catch {setStatus('Kërkesa nuk u krye.');} finally {lock.current=false;setBusy(false);}
  }
  return <View style={styles.mbajtesi}>
    <Butoni teksti="Gjej orare të afërta" varianti="dytesor" joAktiv={busy} onPress={()=>void vepro(false)}/>
    <Butoni teksti="Shto në listën e pritjes" varianti="tekst" joAktiv={busy} onPress={()=>void vepro(true)}/>
    {!!status&&<Text style={styles.mesazhi}>{status}</Text>}
    {lista?.length===0&&<Text style={styles.mesazhi}>Nuk ka alternativa në këtë periudhë.</Text>}
    {lista?.map(x=><Butoni key={x.starts_at} teksti={ditaMeFjale(ditaESallonit(new Date(x.starts_at)))+' · '+oraESallonit(x.starts_at)}
      varianti="dytesor" onPress={()=>zgjidh(new Date(x.starts_at))}/>)}
  </View>;
}

const useStilet = krijoStilet((n) => ({
  mbajtesi: { gap: hapesira.xs, marginTop: hapesira.m },
  mesazhi: { ...tipografia.pershkrimi, color: n.tekstiDyte, textAlign: 'center' },
}));
