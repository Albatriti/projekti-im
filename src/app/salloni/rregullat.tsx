import { useState } from 'react';
import { View } from 'react-native';

import Faqja, { TekstSalloni } from '@/components/salloni/KornizaSallonit';
import { Mesazhi, Seksioni } from '@/components/salloni/Pjeset';
import Zgjedhja from '@/components/salloni/Zgjedhja';
import Butoni from '@/components/ui/Butoni';
import { useToast } from '@/components/ui/Toast';
import { rpcSalloni, useLeximSalloni } from '@/lib/salloni/operacionet';
import { useRuaj } from '@/lib/salloni/useRuaj';
import { hapesira } from '@/theme/tokenat';

type Rregullat = { max_pending: number; advance_days: number };
const KERKESAT = [1, 2, 3, 5, 10];
// Aplikacioni i klientes tregon 14 ditë, prandaj më shumë se 14 nuk do të kishte efekt.
const DITET = [3, 7, 10, 14];
const lexo = (signal: AbortSignal) => rpcSalloni<Rregullat>('rregullat_e_rezervimit', {}, signal);

export default function RregullatERezervimit() {
  const { data, duke, gabim, rifresko } = useLeximSalloni(lexo);
  const { duke: dukeRuajtur, mesazhi, ruaj } = useRuaj();
  const toast = useToast();
  const [ndryshimi, setNdryshimi] = useState<Partial<Rregullat>>({});
  const tani = data && { ...data, ...ndryshimi };
  const ndryshoi = !!data && !!tani && (tani.max_pending !== data.max_pending || tani.advance_days !== data.advance_days);

  async function ruajRregullat() {
    if (!tani) return;
    if (!await ruaj(() => rpcSalloni('ruaj_rregullat_e_rezervimit', { kerkesa_max: tani.max_pending, dite_perpara: tani.advance_days }), '')) return;
    toast('Rregullat u ruajtën');
    await rifresko();
    setNdryshimi({});
  }

  return (
    <Faqja title="Rregullat e rezervimit" nentitulli="Vlejnë kur klientja rezervon vetë" mbrapa="/salloni/me-shume"
      duke={duke} gabim={gabim} skelet={!data} rifresko={rifresko}
      poshte={<Butoni teksti="Ruaj" style={{ flex: 1 }} joAktiv={!ndryshoi} dukeNgarkuar={dukeRuajtur} onPress={() => void ruajRregullat()} />}>
      {tani && <>
        <Seksioni titulli="Kërkesa në pritje" />
        <TekstSalloni>Sa kërkesa pa përgjigje mund të ketë një klientë njëkohësisht.</TekstSalloni>
        <Zgjedhjet vlerat={KERKESAT} vlera={tani.max_pending} onZgjidh={(max_pending) => setNdryshimi({ ...ndryshimi, max_pending })} />
        <Seksioni titulli="Ditë përpara" />
        <TekstSalloni>Sa larg mund të rezervojë klientja. Ti vetë mund të shtosh termine deri në 60 ditë përpara.</TekstSalloni>
        <Zgjedhjet vlerat={DITET} vlera={tani.advance_days} onZgjidh={(advance_days) => setNdryshimi({ ...ndryshimi, advance_days })} />
        <Mesazhi>Terminet që ekzistojnë nuk ndryshojnë.</Mesazhi>
        {!!mesazhi && <Mesazhi gabim>{mesazhi}</Mesazhi>}
      </>}
    </Faqja>
  );
}

function Zgjedhjet({ vlerat, vlera, onZgjidh }: { vlerat: number[]; vlera: number; onZgjidh: (n: number) => void }) {
  // Vlera e ruajtur shihet gjithmonë, edhe kur nuk është në listë.
  const teGjitha = vlerat.includes(vlera) ? vlerat : [...vlerat, vlera].sort((a, b) => a - b);
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: hapesira.xs }}>
      {teGjitha.map((n) => <Zgjedhja key={n} teksti={String(n)} zgjedhur={n === vlera} onPress={() => onZgjidh(n)} />)}
    </View>
  );
}
