import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';

import BoshtiIOreve from '@/components/salloni/BoshtiIOreve';
import Faqja, { ButonIkone, TekstSalloni } from '@/components/salloni/KornizaSallonit';
import KartaMeVeprime from '@/components/salloni/KartaMeVeprime';
import PaneliSallonit from '@/components/salloni/PaneliSallonit';
import { Bosh, ListaNeKarte, Rreshti, Seksioni } from '@/components/salloni/Pjeset';
import { JavaEPlote, KalendariMujor, Shigjeta } from '@/components/salloni/ZgjedhesitEKohes';
import Zgjedhja, { RreshtZgjedhjesh } from '@/components/salloni/Zgjedhja';
import { dataShkurt } from '@/lib/koha';
import { ditaMeFjale, fillimiIJaves, siData } from '@/lib/salloni/datat';
import { ditaESallonit, oraESallonit, rpcSalloni, shtoDite, useLeximSalloni, type Kalendari, type Perioda } from '@/lib/salloni/operacionet';
import { useKategoriteESallonit } from '@/lib/salloni/useKategoriteESallonit';
import { useTani } from '@/lib/salloni/useTani';
import { krijoStilet } from '@/theme/Tema';
import { tipografia } from '@/theme/tokenat';

const llojet: Record<string, string> = { block: 'Bllokuar', break: 'Pushim', holiday: 'Festë' };
const intervalet = (vlera: [string, string][]) => vlera.map(([a, b]) => `${oraESallonit(a)}–${oraESallonit(b)}`).join(', ');

function pershkrimiIPeriudhes(p: Perioda) {
  if (!p.open.length) return p.blocked.length ? `Mbyllur · ${llojet[p.blocked[0].kind]}` : 'Mbyllur';
  const lira = p.available.length ? `Të lira: ${intervalet(p.available)}` : 'Plot';
  const bllokuar = p.blocked.map((b) => `${llojet[b.kind]} ${b.opens.slice(0, 5)}–${b.closes.slice(0, 5)}`);
  return [lira, ...bllokuar].join('\n');
}

// Java lart, dita poshtë. Java lexohet e tëra një herë, prandaj ndërrimi i ditës është i menjëhershëm.
export default function KalendariESallonit() {
  const s = useStilet();
  const [dita, setDita] = useState(() => ditaESallonit());
  const [kategoria, setKategoria] = useState<number | null>(null);
  const [pamja, setPamja] = useState<'oret' | 'lista'>('oret');
  const [lire, setLire] = useState<{ kategoria: number; ora: string } | null>(null);
  const [zgjedhDaten, setZgjedhDaten] = useState(false);
  const kategorite = useKategoriteESallonit();
  const tani = useTani();
  const sot = ditaESallonit(new Date(tani));
  const java = fillimiIJaves(dita);
  const lexo = useCallback((signal: AbortSignal) => rpcSalloni<Kalendari>(
    'kalendari_i_sallonit', { nga: java, dite: 7, kategoria, sherbimi: null }, signal,
  ), [java, kategoria]);
  const { data, duke, gabim, rifresko } = useLeximSalloni(lexo, true);

  const terminet = (d: string) => data?.appointments.filter((t) =>
    (t.status === 'konfirmuar' || t.status === 'ne_pritje') && ditaESallonit(new Date(t.starts_at)) === d) ?? [];
  const eDites = terminet(dita);
  const periudhat = data?.periods.filter((p) => p.day === dita) ?? [];
  const mbyllur = !!periudhat.length && periudhat.every((p) => !p.open.length);
  const emriK = (id: number) => kategorite.find((k) => k.id === id)?.name ?? '';
  const meOre = pamja === 'oret' && !!periudhat.length && (!mbyllur || !!eDites.length);
  const shto = () => router.push({ pathname: '/salloni/manual', params: { dita } });

  return (
    <Faqja title="Kalendari" duke={duke} gabim={gabim} rifresko={rifresko}
      veprimet={<ButonIkone ikona="kalendari" etiketa="Zgjidh një datë" onPress={() => setZgjedhDaten(true)} />}>
      <View style={s.java}>
        <Shigjeta ikona="majtas" etiketa="Java e kaluar" onPress={() => setDita(shtoDite(dita, -7))} />
        <Text style={s.javaTeksti} accessibilityLiveRegion="polite">
          {dataShkurt(siData(java))} – {dataShkurt(siData(shtoDite(java, 6)))}
        </Text>
        <Shigjeta ikona="djathtas" etiketa="Java tjetër" onPress={() => setDita(shtoDite(dita, 7))} />
      </View>
      <JavaEPlote nga={java} vlera={dita} onZgjidh={setDita} sa={(d) => terminet(d).length} />
      <RreshtZgjedhjesh>
        <Zgjedhja teksti={pamja === 'oret' ? 'Shiko si listë' : 'Shiko me orë'} ikona={pamja === 'oret' ? 'rendit' : 'ora'} zgjedhur={false}
          onPress={() => setPamja(pamja === 'oret' ? 'lista' : 'oret')} />
        {dita !== sot && <Zgjedhja teksti="Kthehu te sot" ikona="kalendari" zgjedhur={false} onPress={() => setDita(sot)} />}
        <Zgjedhja teksti="Të gjitha" zgjedhur={kategoria === null} onPress={() => setKategoria(null)} />
        {kategorite.map((k) => <Zgjedhja key={k.id} teksti={k.name} zgjedhur={kategoria === k.id} onPress={() => setKategoria(k.id)} />)}
      </RreshtZgjedhjesh>

      <Seksioni titulli={ditaMeFjale(dita, sot)} veprimi={dita >= sot && !mbyllur ? 'Shto termin' : undefined} onVeprimi={shto} />
      {meOre && <BoshtiIOreve dita={dita} periudhat={periudhat} terminet={eDites} tani={tani}
        onTermin={(id) => router.push({ pathname: '/salloni/termini/[id]', params: { id: String(id) } })}
        onLire={(k, ora) => setLire({ kategoria: k, ora })} />}
      {meOre && dita >= sot && !mbyllur && <TekstSalloni>Prek një vend të lirë për të shtuar termin ose për ta bllokuar.</TekstSalloni>}
      {!meOre && eDites.map((t) => <KartaMeVeprime key={t.id} termini={t} completed={!!t.completed_at} tani={tani} rifresko={rifresko}
        kategoria={kategorite.find((k) => k.id === t.category_id)?.name} />)}
      {data && !meOre && !eDites.length && <Bosh ikona={mbyllur ? 'bllokuar' : 'kalendari'}
        titulli={mbyllur ? 'Salloni është i mbyllur' : 'Asnjë termin'}
        teksti={mbyllur ? 'Këtë ditë klientet nuk mund të rezervojnë.' : undefined} />}

      {!!periudhat.length && !mbyllur && !meOre && <>
        <Seksioni titulli="Orët e lira" veprimi="Ndrysho orarin" onVeprimi={() => router.push('/salloni/orari')} />
        <ListaNeKarte>
          {periudhat.map((p) => <Rreshti key={p.category_id} kategoria={p.category_name} teksti={p.category_name}
            pershkrimi={pershkrimiIPeriudhes(p)} />)}
        </ListaNeKarte>
      </>}

      <PaneliSallonit dukshem={!!lire} onMbyll={() => setLire(null)} titulli={lire ? `${ditaMeFjale(dita, sot)} · ${lire.ora}` : ''}
        pershkrimi={lire ? emriK(lire.kategoria) : undefined}>
        {(mbyll) => lire && <ListaNeKarte>
          <Rreshti ikona="plus" teksti="Shto termin" pershkrimi="Zgjedh shërbimin dhe klienten"
            onPress={() => mbyll(() => router.push({ pathname: '/salloni/manual', params: { dita, ora: lire.ora, kategoria: String(lire.kategoria) } }))} />
          <Rreshti ikona="bllokuar" teksti="Blloko orë" pershkrimi="Klientet nuk e shohin si të lirë"
            onPress={() => mbyll(() => router.push({ pathname: '/salloni/orari', params: { lloji: 'block', dita, ora: lire.ora, kategoria: String(lire.kategoria) } }))} />
          <Rreshti ikona="ora" teksti="Shto pushim" pershkrimi="Vetëm për këtë ditë"
            onPress={() => mbyll(() => router.push({ pathname: '/salloni/orari', params: { lloji: 'break', dita, ora: lire.ora, kategoria: String(lire.kategoria) } }))} />
        </ListaNeKarte>}
      </PaneliSallonit>

      <PaneliSallonit dukshem={zgjedhDaten} onMbyll={() => setZgjedhDaten(false)} titulli="Shko te data">
        {(mbyll) => <KalendariMujor vlera={dita} onZgjidh={(d) => { setDita(d); mbyll(); }} />}
      </PaneliSallonit>
    </Faqja>
  );
}

const useStilet = krijoStilet((n) => ({
  java: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  javaTeksti: { ...tipografia.emriSherbimit, color: n.teksti },
}));
