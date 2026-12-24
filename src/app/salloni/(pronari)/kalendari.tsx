import { router } from 'expo-router';
import { useCallback, useState } from 'react';

import Faqja, { GrupSalloni, KarteSalloni, TekstSalloni, TitullSalloni } from '@/components/salloni/FaqjaESallonit';
import TerminiPamja from '@/components/salloni/TerminiPamja';
import Zgjedhja from '@/components/salloni/Zgjedhja';
import Butoni from '@/components/ui/Butoni';
import { merrSherbimet } from '@/data/api';
import { ditaESallonit, oraESallonit, rpcSalloni, shtoDite, useLeximSalloni, type Kalendari } from '@/lib/salloni/operacionet';
import { useKategoriteESallonit } from '@/lib/salloni/useKategoriteESallonit';

const llojet: Record<string, string> = { block: 'Bllokim', break: 'Pushim', holiday: 'Festë' };
function intervalet(vlera: [string, string][]) {
  return vlera.map(([a, b]) => oraESallonit(a) + '–' + oraESallonit(b)).join(' · ') || 'Asnjë';
}

export default function KalendariESallonit() {
  const [dita, setDita] = useState(() => ditaESallonit());
  const [dite, setDite] = useState(1);
  const [kategoria, setKategoria] = useState<number | null>(null);
  const [sherbimi, setSherbimi] = useState<number | null>(null);
  const kategorite = useKategoriteESallonit();
  const { data: sherbimet } = useLeximSalloni(merrSherbimet);
  const lexo = useCallback((signal: AbortSignal) => rpcSalloni<Kalendari>(
    'kalendari_i_sallonit', { nga: dita, dite, kategoria, sherbimi }, signal,
  ), [dita, dite, kategoria, sherbimi]);
  const { data, duke, gabim, rifresko } = useLeximSalloni(lexo, true);
  const ditet = Array.from({ length: dite }, (_, i) => shtoDite(dita, i));

  return <Faqja title="Kalendari" duke={duke} gabim={gabim} rifresko={rifresko}>
    <TekstSalloni>{dita}{dite > 1 ? ' – ' + ditet.at(-1) : ''} · Ora e sallonit</TekstSalloni>
    <GrupSalloni>
      <Butoni teksti="Mbrapa" varianti="dytesor" onPress={() => setDita(shtoDite(dita, -dite))} />
      <Butoni teksti="Sot" varianti="dytesor" onPress={() => setDita(ditaESallonit())} />
      <Butoni teksti="Para" varianti="dytesor" onPress={() => setDita(shtoDite(dita, dite))} />
    </GrupSalloni>
    <GrupSalloni>
      <Zgjedhja teksti="Ditë" zgjedhur={dite === 1} onPress={() => setDite(1)} />
      <Zgjedhja teksti="Javë" zgjedhur={dite === 7} onPress={() => setDite(7)} />
      <Butoni teksti="Termin manual" varianti="tekst" onPress={() => router.push({ pathname: '/salloni/manual', params: { dita } })} />
    </GrupSalloni>
    <TitullSalloni>Kategoria</TitullSalloni>
    <GrupSalloni>
      <Zgjedhja teksti="Të gjitha" zgjedhur={kategoria === null} onPress={() => { setKategoria(null); setSherbimi(null); }} />
      {kategorite.map((k) => <Zgjedhja key={k.id} teksti={k.name} zgjedhur={kategoria === k.id}
        onPress={() => { setKategoria(k.id); setSherbimi(null); }} />)}
    </GrupSalloni>
    <TitullSalloni>Shërbimi</TitullSalloni>
    <GrupSalloni>
      <Zgjedhja teksti="Të gjitha shërbimet" zgjedhur={sherbimi === null} onPress={() => setSherbimi(null)} />
      {sherbimet?.filter((s) => kategoria === null || s.category_id === kategoria).map((s) =>
        <Zgjedhja key={s.id} teksti={s.name} zgjedhur={sherbimi === s.id} onPress={() => setSherbimi(s.id)} />)}
    </GrupSalloni>
    {data && ditet.map((day) => {
      const terminet = data.appointments.filter((t) =>
        ditaESallonit(new Date(t.starts_at)) <= day && ditaESallonit(new Date(Date.parse(t.ends_at)-1)) >= day);
      return <KarteSalloni key={day}>
        <TitullSalloni>{day}</TitullSalloni>
        {data.periods.filter((p) => p.day === day).map((p) => <KarteSalloni key={p.category_id}>
          <TitullSalloni>{p.category_name}</TitullSalloni>
          <TekstSalloni>Orari i punës · {intervalet(p.open)}</TekstSalloni>
          <TekstSalloni>Periudhat e lira · {intervalet(p.available)}</TekstSalloni>
          {p.blocked.map((b, i) => <TekstSalloni key={i}>{llojet[b.kind]} · {b.opens.slice(0,5)}–{b.closes.slice(0,5)}</TekstSalloni>)}
        </KarteSalloni>)}
        {!terminet.length && <TekstSalloni>Nuk ka termine për këtë ditë.</TekstSalloni>}
        {terminet.map((t) => <TerminiPamja key={t.id} termini={t} completed={!!t.completed_at}
          kategoria={kategorite.find((k) => k.id === t.category_id)?.name}
          onPress={() => router.push({ pathname: '/salloni/termini/[id]', params: { id: String(t.id) } })} />)}
      </KarteSalloni>;
    })}
  </Faqja>;
}
