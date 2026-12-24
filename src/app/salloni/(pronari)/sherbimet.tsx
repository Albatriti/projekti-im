import { useState } from 'react';

import Faqja, { GrupSalloni, KarteSalloni, TekstSalloni, TitullSalloni } from '@/components/salloni/FaqjaESallonit';
import Zgjedhja from '@/components/salloni/Zgjedhja';
import Butoni from '@/components/ui/Butoni';
import Fusha from '@/components/ui/Fusha';
import { merrKategorite, type Sherbimi } from '@/data/api';
import { kohezgjatja } from '@/lib/koha';
import { hyrjaESherbimit } from '@/lib/salloni/katalogu';
import { rpcSalloni, useLeximSalloni } from '@/lib/salloni/operacionet';
import { useRuaj } from '@/lib/salloni/useRuaj';

type Sherbim = Sherbimi & { description: string | null; archived_at: string | null };
const bosh = { emri: '', pershkrimi: '', cmimi: '', minutat: '30', kategoria: 0 };
const lexo = (s: AbortSignal) => rpcSalloni<Sherbim[]>('katalogu_i_pronarit', {}, s);

export default function SherbimetESallonit() {
  const lista = useLeximSalloni(lexo);
  const kategorite = useLeximSalloni(merrKategorite);
  const { duke, mesazhi, setMesazhi, ruaj } = useRuaj();
  const [form, setForm] = useState(bosh);
  const [aktual, setAktual] = useState<Sherbim>();
  const [kategoria, setKategoria] = useState<{ id?: number; name: string }>({ name: '' });
  const hyrja = hyrjaESherbimit(form.emri, form.pershkrimi, form.cmimi, form.minutat);

  function ruajSherbimin() {
    if (!hyrja || !form.kategoria) { setMesazhi('Plotëso fushat e shërbimit me vlera të vlefshme.'); return; }
    void ruaj(async () => {
      await rpcSalloni('ruaj_sherbimin', { ...hyrja, kategoria: form.kategoria,
        sherbimi: aktual?.id ?? null, arkivuar: !!aktual?.archived_at });
      setAktual(undefined); setForm(bosh); await lista.rifresko();
    });
  }
  function arkivo(s: Sherbim) {
    void ruaj(async () => {
      await rpcSalloni('ruaj_sherbimin', { sherbimi: s.id, kategoria: s.category_id, emri: s.name,
        pershkrimi: s.description, cmimi: s.price, minutat: s.duration_min, arkivuar: !s.archived_at });
      setAktual(undefined); setForm(bosh); await lista.rifresko();
    }, s.archived_at ? 'Shërbimi u riaktivizua.' : 'Shërbimi u arkivua.');
  }
  return <Faqja title="Shërbimet" duke={lista.duke || kategorite.duke} gabim={lista.gabim || kategorite.gabim}
    rifresko={() => { void lista.rifresko(); void kategorite.rifresko(); }}>
    <TitullSalloni>{aktual ? 'Ndrysho shërbimin' : 'Shërbim i ri'}</TitullSalloni>
    <Fusha etiketa="Emri" value={form.emri} maxLength={80} onChangeText={(emri) => setForm({ ...form, emri })} />
    <Fusha etiketa="Përshkrimi" value={form.pershkrimi} maxLength={500} multiline onChangeText={(pershkrimi) => setForm({ ...form, pershkrimi })} />
    <Fusha etiketa="Çmimi (€)" value={form.cmimi} keyboardType="decimal-pad" onChangeText={(cmimi) => setForm({ ...form, cmimi })} />
    <Fusha etiketa="Kohëzgjatja (minuta)" value={form.minutat} keyboardType="number-pad" onChangeText={(minutat) => setForm({ ...form, minutat })} />
    <GrupSalloni>{kategorite.data?.map((k) => <Zgjedhja key={k.id} teksti={k.name}
      zgjedhur={form.kategoria === k.id} onPress={() => setForm({ ...form, kategoria:k.id })} />)}</GrupSalloni>
    <Butoni teksti="Ruaj shërbimin" dukeNgarkuar={duke} onPress={ruajSherbimin} />
    {aktual && <Butoni teksti="Shërbim i ri" varianti="tekst" onPress={() => { setAktual(undefined); setForm(bosh); }} />}
    {!!mesazhi && <TekstSalloni>{mesazhi}</TekstSalloni>}
    {lista.data?.map((s) => <KarteSalloni key={s.id}>
      <TitullSalloni>{s.name}{s.archived_at ? ' · Arkivuar' : ''}</TitullSalloni>
      <TekstSalloni>{kohezgjatja(s.duration_min)} · {s.price} €</TekstSalloni>
      <GrupSalloni>
        <Butoni teksti="Ndrysho" varianti="dytesor" joAktiv={duke} onPress={() => {
          setAktual(s); setForm({ emri:s.name,pershkrimi:s.description ?? '', cmimi:String(s.price),
            minutat:String(s.duration_min),kategoria:s.category_id });
        }} />
        <Butoni teksti={s.archived_at ? 'Riaktivizo' : 'Arkivo'} varianti="tekst" joAktiv={duke} onPress={() => arkivo(s)} />
      </GrupSalloni>
    </KarteSalloni>)}
    {lista.data?.length === 0 && <TekstSalloni>Nuk ka shërbime.</TekstSalloni>}
    <TitullSalloni>Kategoritë</TitullSalloni>
    <GrupSalloni>{kategorite.data?.map((k) => <Zgjedhja key={k.id} teksti={k.name} zgjedhur={kategoria.id===k.id}
      onPress={() => setKategoria({ id:k.id,name:k.name })} />)}</GrupSalloni>
    <Fusha etiketa={kategoria.id ? 'Emri i kategorisë' : 'Kategori e re'} value={kategoria.name} maxLength={60}
      onChangeText={(name) => setKategoria({ ...kategoria,name })} />
    <Butoni teksti="Ruaj kategorinë" varianti="dytesor" joAktiv={duke || kategoria.name.trim().length<2} onPress={() => void ruaj(async () => {
      await rpcSalloni('ruaj_kategorine',{emri:kategoria.name,kategoria:kategoria.id ?? null});
      setKategoria({name:''}); await kategorite.rifresko();
    })} />
    {kategoria.id && <Butoni teksti="Kategori e re" varianti="tekst" onPress={() => setKategoria({ name:'' })} />}
  </Faqja>;
}
