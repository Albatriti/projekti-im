import { router } from 'expo-router';
import { useCallback, useState } from 'react';

import Faqja, { KarteSalloni, TekstSalloni } from '@/components/salloni/KornizaSallonit';
import { Avatari, Bosh, Mesazhi, Rreshti } from '@/components/salloni/Pjeset';
import Butoni from '@/components/ui/Butoni';
import { Mesatarja } from '@/components/vleresimet/PjesetEVleresimeve';
import { Yjet } from '@/components/vleresimet/Yjet';
import { merrVleresimet, type Vleresimet } from '@/data/vleresimet';
import { ditaMeFjale } from '@/lib/salloni/datat';
import { rpcSalloni, useLeximSalloni } from '@/lib/salloni/operacionet';
import { useRuaj } from '@/lib/salloni/useRuaj';

type Vleresimi = {
  id: number; appointment_id: number; stars: number; comment: string | null; hidden: boolean;
  service_name: string; day: string; customer_name: string | null;
};
const FAQJA = 50; // si te funksioni vleresimet_e_sallonit

export default function VleresimetEPronares() {
  const [para, setPara] = useState<number | null>(null);
  const lexo = useCallback(async (s: AbortSignal) => {
    const [lista, permbledhja] = await Promise.all([
      rpcSalloni<Vleresimi[]>('vleresimet_e_sallonit', { para }, s), merrVleresimet({ sa: 1 }),
    ]);
    return { lista, permbledhja } as { lista: Vleresimi[]; permbledhja: Vleresimet | null };
  }, [para]);
  const { data, duke, gabim, rifresko } = useLeximSalloni(lexo);
  const { duke: dukeRuajtur, mesazhi, ruaj } = useRuaj();

  async function fshih(v: Vleresimi) {
    if (await ruaj(() => rpcSalloni('fshih_komentin', { vleresimi: v.id, fshihet: !v.hidden }), '')) await rifresko();
  }

  return (
    <Faqja title="Vlerësimet" nentitulli="Vetëm nga klientet që e kanë kryer terminin" mbrapa="/salloni/me-shume"
      duke={duke} gabim={gabim} skelet={!data} rifresko={() => void rifresko()}>
      {!!mesazhi && <Mesazhi gabim>{mesazhi}</Mesazhi>}
      {data?.permbledhja && <Mesatarja v={data.permbledhja} />}
      {data?.lista.map((v) => (
        <KarteSalloni key={v.id}>
          <Rreshti para={<Avatari emri={v.customer_name} />} teksti={v.customer_name ?? 'Pa emër'}
            pershkrimi={`${v.service_name}\n${ditaMeFjale(v.day)}`}
            onPress={() => router.push({ pathname: '/salloni/termini/[id]', params: { id: String(v.appointment_id) } })} />
          <Yjet sa={v.stars} />
          {!!v.comment && <TekstSalloni>{v.comment}</TekstSalloni>}
          {v.hidden && <Mesazhi>Klientet e tjera nuk e shohin këtë koment. Yjet mbeten.</Mesazhi>}
          {!!v.comment && <Butoni teksti={v.hidden ? 'Shfaqe komentin' : 'Fshihe komentin'} varianti="tekst"
            joAktiv={dukeRuajtur} onPress={() => void fshih(v)} />}
        </KarteSalloni>
      ))}
      {data?.lista.length === 0 && <Bosh ikona="ylli" titulli="Ende pa vlerësime"
        teksti="Shëno terminet “U krye” pas vizitës: vetëm atëherë klientja mund të vlerësojë." />}
      {data?.lista.length === FAQJA && <Butoni teksti="Faqja tjetër" varianti="dytesor" iPlote onPress={() => setPara(data.lista.at(-1)?.id ?? null)} />}
      {para !== null && <Butoni teksti="Kthehu te fillimi" varianti="tekst" onPress={() => setPara(null)} />}
    </Faqja>
  );
}
