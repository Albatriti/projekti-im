import Faqja, { KarteSalloni, TekstSalloni, TitullSalloni } from '@/components/salloni/FaqjaESallonit';
import { merrSherbimet } from '@/data/api';
import { useLeximSalloni } from '@/lib/salloni/operacionet';
import { kohezgjatja } from '@/lib/koha';

export default function SherbimetESallonit() {
  const { data, duke, gabim, rifresko } = useLeximSalloni(merrSherbimet);
  return <Faqja title="Shërbimet" duke={duke} gabim={gabim} rifresko={rifresko}>
    <TekstSalloni>Çmimet dhe kohëzgjatja e shërbimeve. Ndryshimi i katalogut do të shtohet më vonë.</TekstSalloni>
    {data?.map((s) => <KarteSalloni key={s.id}>
      <TitullSalloni>{s.name}</TitullSalloni><TekstSalloni>{kohezgjatja(s.duration_min)} · {s.price} €</TekstSalloni>
    </KarteSalloni>)}
    {data?.length === 0 && <TekstSalloni>Nuk ka shërbime.</TekstSalloni>}
  </Faqja>;
}
