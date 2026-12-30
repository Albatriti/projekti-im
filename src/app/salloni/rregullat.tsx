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

type Kohet = { break_opens: string | null; break_closes: string | null; buffer_min: number; min_notice_hours: number; cancel_hours: number };
type Rregullat = { max_pending: number; advance_days: number } & Partial<Kohet>;
const KERKESAT = [1, 2, 3, 5, 10];
// Aplikacioni i klientes tregon 14 ditë, prandaj më shumë se 14 nuk do të kishte efekt.
const DITET = [3, 7, 10, 14];
const PUSHIMET = ['', '12:00–12:30', '12:00–13:00', '13:00–13:30', '13:00–14:00'];
const PERGATITJA = [0, 5, 10, 15, 20];
const PARA_REZERVIMIT = [0, 1, 2, 4, 24];
const PARA_ANULIMIT = [0, 2, 6, 12, 24];
const minuta = (n: number) => (n ? `${n} min` : 'Pa pauzë');
const ore = (n: number) => (n ? `${n} orë` : 'Pa kufi');
const pushimi = (r: Rregullat) => (r.break_opens && r.break_closes ? `${r.break_opens}–${r.break_closes}` : '');
const kohet = (r: Rregullat) => [pushimi(r), r.buffer_min, r.min_notice_hours, r.cancel_hours].join('|');
const lexo = (signal: AbortSignal) => rpcSalloni<Rregullat>('rregullat_e_rezervimit', {}, signal);

export default function RregullatERezervimit() {
  const { data, duke, gabim, rifresko } = useLeximSalloni(lexo);
  const { duke: dukeRuajtur, mesazhi, ruaj } = useRuaj();
  const toast = useToast();
  const [ndryshimi, setNdryshimi] = useState<Partial<Rregullat>>({});
  const tani = data && { ...data, ...ndryshimi };
  const ndryshuanKufijte = !!data && !!tani && (tani.max_pending !== data.max_pending || tani.advance_days !== data.advance_days);
  const ndryshuanKohet = !!data && !!tani && kohet(tani) !== kohet(data);

  async function ruajRregullat() {
    if (!tani) return;
    const uRuajt = await ruaj(async () => {
      if (ndryshuanKohet) {
        await rpcSalloni('ruaj_kohet_e_rezervimit', { pushimi_nga: tani.break_opens ?? null, pushimi_deri: tani.break_closes ?? null,
          pergatitja_min: tani.buffer_min, rezervimi_ore: tani.min_notice_hours, anulimi_ore: tani.cancel_hours });
      }
      if (ndryshuanKufijte) {
        await rpcSalloni('ruaj_rregullat_e_rezervimit', { kerkesa_max: tani.max_pending, dite_perpara: tani.advance_days });
      }
    }, '');
    if (!uRuajt) return;
    toast('Rregullat u ruajtën');
    await rifresko();
    setNdryshimi({});
  }

  return (
    <Faqja title="Rregullat e rezervimit" nentitulli="Si dhe kur mund të rezervohet" mbrapa="/salloni/me-shume"
      duke={duke} gabim={gabim} skelet={!data} rifresko={rifresko}
      poshte={<Butoni teksti="Ruaj" style={{ flex: 1 }} joAktiv={!ndryshuanKufijte && !ndryshuanKohet} dukeNgarkuar={dukeRuajtur} onPress={() => void ruajRregullat()} />}>
      {tani && <>
        <Seksioni titulli="Kërkesa në pritje" />
        <TekstSalloni>Sa kërkesa pa përgjigje mund të ketë një klientë njëkohësisht.</TekstSalloni>
        <Zgjedhjet vlerat={KERKESAT} vlera={tani.max_pending} onZgjidh={(max_pending) => setNdryshimi({ ...ndryshimi, max_pending })} />
        <Seksioni titulli="Ditë përpara" />
        <TekstSalloni>Sa larg mund të rezervojë klientja. Ti vetë mund të shtosh termine deri në 60 ditë përpara.</TekstSalloni>
        <Zgjedhjet vlerat={DITET} vlera={tani.advance_days} onZgjidh={(advance_days) => setNdryshimi({ ...ndryshimi, advance_days })} />
        {tani.buffer_min !== undefined && <>
          <Seksioni titulli="Koha para rezervimit" />
          <TekstSalloni>Sa orë para terminit mund të rezervojë klientja më së voni. Ti mund të shtosh termin në çdo kohë.</TekstSalloni>
          <Zgjedhjet vlerat={PARA_REZERVIMIT} vlera={tani.min_notice_hours ?? 0} teksti={ore}
            onZgjidh={(min_notice_hours) => setNdryshimi({ ...ndryshimi, min_notice_hours })} />
          <Seksioni titulli="Afati i anulimit" />
          <TekstSalloni>Deri sa orë para mund ta anulojë klientja një termin të pranuar. Kërkesën në pritje e tërheq kurdo.</TekstSalloni>
          <Zgjedhjet vlerat={PARA_ANULIMIT} vlera={tani.cancel_hours ?? 0} teksti={ore}
            onZgjidh={(cancel_hours) => setNdryshimi({ ...ndryshimi, cancel_hours })} />
          <Seksioni titulli="Përgatitja mes klienteve" />
          <TekstSalloni>Koha e lirë që lihet para dhe pas çdo termini të së njëjtës punonjëse.</TekstSalloni>
          <Zgjedhjet vlerat={PERGATITJA} vlera={tani.buffer_min} teksti={minuta}
            onZgjidh={(buffer_min) => setNdryshimi({ ...ndryshimi, buffer_min })} />
          <Seksioni titulli="Pushimi i ditës" />
          <TekstSalloni>Vlen çdo ditë pune. Në këtë kohë nuk rezervohet asnjë termin.</TekstSalloni>
          <Zgjedhjet vlerat={PUSHIMET} vlera={pushimi(tani)} teksti={(p) => p || 'Pa pushim'}
            onZgjidh={(p) => {
              const [nga, deri] = p.split('–');
              setNdryshimi({ ...ndryshimi, break_opens: nga || null, break_closes: deri ?? null });
            }} />
        </>}
        <Mesazhi>Terminet që ekzistojnë nuk ndryshojnë.</Mesazhi>
        {!!mesazhi && <Mesazhi gabim>{mesazhi}</Mesazhi>}
      </>}
    </Faqja>
  );
}

function Zgjedhjet<T extends string | number>({ vlerat, vlera, onZgjidh, teksti = String }: {
  vlerat: T[]; vlera: T; onZgjidh: (n: T) => void; teksti?: (n: T) => string;
}) {
  // Vlera e ruajtur shihet gjithmonë, edhe kur nuk është në listë.
  const teGjitha = vlerat.includes(vlera) ? vlerat : [...vlerat, vlera].sort((a, b) => (a < b ? -1 : 1));
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: hapesira.xs }}>
      {teGjitha.map((n) => <Zgjedhja key={n} teksti={teksti(n)} zgjedhur={n === vlera} onPress={() => onZgjidh(n)} />)}
    </View>
  );
}
