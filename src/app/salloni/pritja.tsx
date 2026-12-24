import { useCallback, useState } from 'react';
import { Alert } from 'react-native';

import Faqja, { KarteSalloni, TekstSalloni } from '@/components/salloni/KornizaSallonit';
import { Avatari, Bosh, Mesazhi, Rreshti } from '@/components/salloni/Pjeset';
import Butoni from '@/components/ui/Butoni';
import { useToast } from '@/components/ui/Toast';
import { ditaMeFjale } from '@/lib/salloni/datat';
import { oraESallonit, rpcSalloni, useLeximSalloni } from '@/lib/salloni/operacionet';
import { useRuaj } from '@/lib/salloni/useRuaj';

type Pritesi = { id: number; service_name: string; day: string; customer_name: string | null; first_slot: string | null };

export default function ListaEPritjes() {
  const [pas, setPas] = useState<number | null>(null);
  const lexo = useCallback((s: AbortSignal) => rpcSalloni<Pritesi[]>('lista_e_pritjes', { pronari: true, pas }, s), [pas]);
  const { data, duke, gabim, rifresko } = useLeximSalloni(lexo, true);
  const { duke: dukeRuajtur, mesazhi, ruaj } = useRuaj();
  const toast = useToast();

  async function hiq(id: number) {
    if (!await ruaj(() => rpcSalloni('mbyll_pritjen', { rreshti: id, pronari: true }), '')) return;
    toast('U hoq nga lista');
    await rifresko();
  }

  return (
    <Faqja title="Lista e pritjes" nentitulli="Klientet që duan një ditë pa orë të lira" mbrapa="/salloni/me-shume"
      duke={duke} gabim={gabim} skelet={!data} rifresko={() => void rifresko()}>
      {!!mesazhi && <Mesazhi gabim>{mesazhi}</Mesazhi>}
      {data?.map((r) => (
        <KarteSalloni key={r.id}>
          <Rreshti para={<Avatari emri={r.customer_name} />} teksti={r.customer_name ?? 'Pa emër'} pershkrimi={`${r.service_name}\n${ditaMeFjale(r.day)}`} />
          {r.first_slot ? <Mesazhi>{`U lirua ora ${oraESallonit(r.first_slot)}. Klientja duhet ta rezervojë vetë.`}</Mesazhi>
            : <TekstSalloni>Ende nuk ka orë të lirë.</TekstSalloni>}
          <Butoni teksti="Hiqe nga lista" varianti="tekst" joAktiv={dukeRuajtur} onPress={() => Alert.alert('Ta heq nga lista e pritjes?', r.customer_name ?? undefined, [
            { text: 'Kthehu', style: 'cancel' }, { text: 'Hiqe', style: 'destructive', onPress: () => void hiq(r.id) },
          ])} />
        </KarteSalloni>
      ))}
      {data?.length === 0 && <Bosh ikona="pritje" titulli="Askush nuk pret" teksti="Kur një ditë është plot, klientja mund të hyjë në listë dhe e sheh këtu." />}
      {data?.length === 50 && <Butoni teksti="Faqja tjetër" varianti="dytesor" iPlote onPress={() => setPas(data.at(-1)?.id ?? null)} />}
      {pas !== null && <Butoni teksti="Kthehu te fillimi" varianti="tekst" onPress={() => setPas(null)} />}
    </Faqja>
  );
}
