import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Text, View } from 'react-native';

import Faqja, { TekstSalloni } from '@/components/salloni/KornizaSallonit';
import PaneliSallonit from '@/components/salloni/PaneliSallonit';
import { Bosh, ListaNeKarte, Mesazhi, Rreshti, Seksioni } from '@/components/salloni/Pjeset';
import { FushaDates, FushaOres } from '@/components/salloni/ZgjedhesitEKohes';
import Zgjedhja, { RreshtZgjedhjesh } from '@/components/salloni/Zgjedhja';
import Butoni from '@/components/ui/Butoni';
import { useToast } from '@/components/ui/Toast';
import { useInformacioninPublik } from '@/lib/InformacioniPublik';
import { ditaMeFjale } from '@/lib/salloni/datat';
import { ditaESallonit, oraESallonit, rpcSalloni, useLeximSalloni, type Rregulli, type TerminiOperacional } from '@/lib/salloni/operacionet';
import { llojiIGabimit } from '@/lib/salloni/terminet';
import { siMinuta, siOre } from '@/lib/salloni/boshti';
import { useKategoriteESallonit } from '@/lib/salloni/useKategoriteESallonit';
import { useRuaj } from '@/lib/salloni/useRuaj';
import { krijoStilet } from '@/theme/Tema';
import { fontet, hapesira } from '@/theme/tokenat';

const LLOJET = [
  { kind: 'holiday', etiketa: 'Festë', shpjegimi: 'Mbyllur gjithë ditën.' },
  { kind: 'break', etiketa: 'Pushim', shpjegimi: 'Pa rezervime gjatë këtyre orëve.' },
  { kind: 'block', etiketa: 'Orë të bllokuara', shpjegimi: 'Pa rezervime gjatë këtyre orëve.' },
  { kind: 'exception', etiketa: 'Orar tjetër', shpjegimi: 'Vetëm këtë ditë, në vend të orarit javor.' },
];
const DITET = ['E hënë', 'E martë', 'E mërkurë', 'E enjte', 'E premte', 'E shtunë', 'E diel'];
const DITET_SHKURT = ['Hën', 'Mar', 'Mër', 'Enj', 'Pre', 'Sht', 'Die'];
const lexo = (signal: AbortSignal) => rpcSalloni<Rregulli[]>('orari_i_sallonit', {}, signal);
const oret = (r: { opens: string; closes: string }) => `${r.opens.slice(0, 5)} – ${r.closes.slice(0, 5)}`;

type Javor = { ditet: number[]; opens: string; closes: string };
type Vecante = { id: number | null; kind: string; category_id: number | null; day: string; opens: string; closes: string };

function ruajRregullin(r: { id?: number | null; kind: string; category_id: number | null; weekday?: number; day?: string; opens: string; closes: string }) {
  const festa = r.kind === 'holiday';
  return ndryshoOrarin({
    lloji: r.kind, kategoria: r.category_id, dita_javes: r.weekday ?? null, data: r.day ?? null,
    hapja: festa ? '00:00' : r.opens, mbyllja: festa ? '24:00' : r.closes, rregulli_id: r.id ?? null,
  });
}
/** Kur një termin aktiv e pengon ndryshimin, pyet edhe cilët janë, që pronarja të dijë ku ta zgjidhë. */
class PengojneTerminet extends Error {
  code = 'PT409';
  constructor(readonly terminet: TerminiOperacional[]) { super('schedule_conflict'); }
}
async function ndryshoOrarin(args: Record<string, unknown>) {
  try { await rpcSalloni('ruaj_rregullin_e_orarit', args); } catch (e) {
    if (llojiIGabimit(e) !== 'konflikt') throw e;
    const terminet = await rpcSalloni<TerminiOperacional[]>('konfliktet_e_orarit', args).catch(() => []);
    throw terminet.length ? new PengojneTerminet(terminet) : e;
  }
}
const hiqRregullin = (id: number) => ndryshoOrarin({
  lloji: 'remove', kategoria: null, dita_javes: null, data: null, hapja: null, mbyllja: null, rregulli_id: id,
});

// Java me shtatë rreshta dhe, poshtë saj, ditët që dalin nga rregulli.
export default function Orari() {
  const s = useStilet();
  // Nga Sot dhe nga kalendari hapet direkt forma e plotësuar, p.sh. "Blloko orë" në 10:30.
  const param = useLocalSearchParams<{ lloji?: string; dita?: string; ora?: string; kategoria?: string }>();
  const { data, duke, gabim, rifresko } = useLeximSalloni(lexo, true);
  const { rifresko: rifreskoPublik } = useInformacioninPublik();
  const kategorite = useKategoriteESallonit();
  const toast = useToast();
  const { duke: dukeRuajtur, mesazhi, setMesazhi, ruaj } = useRuaj();
  const [per, setPer] = useState<number | null>(null);
  const [javor, setJavor] = useState<Javor | null>(null);
  const sot = ditaESallonit();
  const [pengesat, setPengesat] = useState<TerminiOperacional[]>([]);
  const [vecante, setVecante] = useState<Vecante | null>(() => {
    if (!LLOJET.some((l) => l.kind === param.lloji)) return null;
    const opens = /^\d{2}:\d{2}$/.test(param.ora ?? '') ? param.ora! : '12:00';
    return {
      id: null, kind: param.lloji!, category_id: Number(param.kategoria) || null,
      day: /^\d{4}-\d{2}-\d{2}$/.test(param.dita ?? '') && param.dita! >= sot ? param.dita! : sot,
      opens, closes: siOre(Math.min(siMinuta(opens) + 60, 23 * 60 + 45)),
    };
  });

  const eJaves = (dita: number, k: number | null) => data?.find((r) => r.kind === 'weekly' && r.weekday === dita && r.category_id === k);
  const teVecanta = data?.filter((r) => r.kind !== 'weekly' && (r.day ?? '') >= sot && (per === null || r.category_id === null || r.category_id === per))
    .sort((a, b) => (a.day ?? '').localeCompare(b.day ?? '') || a.opens.localeCompare(b.opens)) ?? [];
  const emriI = (k: number | null) => kategorite.find((x) => x.id === k)?.name ?? 'I gjithë salloni';

  async function ruajDheMbyll(veprimi: () => Promise<void>, teksti: string, mbyll: () => void) {
    setPengesat([]);
    const ok = await ruaj(async () => {
      // Edhe kur një ditë dështon, lista tregon çfarë u ruajt vërtet.
      try { await veprimi(); } catch (e) {
        if (e instanceof PengojneTerminet) setPengesat(e.terminet);
        throw e;
      } finally { await Promise.all([rifresko(), rifreskoPublik(true)]); }
    }, '');
    if (ok) { toast(teksti); mbyll(); }
  }
  function hapDiten(dita: number) {
    const r = eJaves(dita, per) ?? eJaves(dita, null);
    setMesazhi(''); setPengesat([]);
    setJavor({ ditet: [dita], opens: r?.opens.slice(0, 5) ?? '09:00', closes: r?.closes.slice(0, 5) ?? '19:00' });
  }
  function hapVecanten(r?: Rregulli) {
    setMesazhi(''); setPengesat([]);
    setVecante(r
      ? { id: r.id, kind: r.kind, category_id: r.category_id, day: r.day ?? sot, opens: r.kind === 'holiday' ? '09:00' : r.opens.slice(0, 5), closes: r.kind === 'holiday' ? '19:00' : r.closes.slice(0, 5) }
      : { id: null, kind: 'holiday', category_id: per, day: sot, opens: '09:00', closes: '19:00' });
  }
  const hapTerminin = (mbyll: (pastaj?: () => void) => void) => (id: number) =>
    mbyll(() => router.push({ pathname: '/salloni/termini/[id]', params: { id: String(id) } }));
  const mbylljet = javor ? javor.ditet.flatMap((d) => { const r = eJaves(d, per); return r ? [r.id] : []; }) : [];

  return (
    <Faqja title="Orari i punës" mbrapa="/salloni/me-shume" duke={duke} gabim={gabim} rifresko={rifresko} skelet={!data}>
      {data && <>
        <RreshtZgjedhjesh>
          <Zgjedhja teksti="I gjithë salloni" zgjedhur={per === null} onPress={() => setPer(null)} />
          {kategorite.map((k) => <Zgjedhja key={k.id} teksti={k.name} zgjedhur={per === k.id} onPress={() => setPer(k.id)} />)}
        </RreshtZgjedhjesh>
        {per !== null && <TekstSalloni>Pa orar të vetin, {emriI(per)} ndjek orarin e sallonit.</TekstSalloni>}
        <Seksioni titulli="Çdo javë" />
        <ListaNeKarte>
          {DITET.map((emri, i) => {
            const vet = eJaves(i + 1, per);
            const r = vet ?? eJaves(i + 1, null);
            return <Rreshti key={emri} teksti={emri} vlera={r ? oret(r) : 'Mbyllur'} zbehte={!r}
              pershkrimi={per === null || !r ? undefined : vet ? 'Orar i vetin' : 'Si salloni'} onPress={() => hapDiten(i + 1)} />;
          })}
        </ListaNeKarte>

        <Seksioni titulli="Ditë të veçanta" veprimi="Shto" onVeprimi={() => hapVecanten()} />
        {teVecanta.length ? <ListaNeKarte>
          {teVecanta.map((r) => <Rreshti key={r.id} ikona={r.kind === 'exception' ? 'ora' : 'bllokuar'} teksti={ditaMeFjale(r.day ?? sot)}
            pershkrimi={`${LLOJET.find((l) => l.kind === r.kind)?.etiketa} · ${emriI(r.category_id)}`}
            vlera={r.kind === 'holiday' ? undefined : oret(r)} onPress={() => hapVecanten(r)} />)}
        </ListaNeKarte> : <Bosh ikona="kalendari" titulli="Asnjë ditë e veçantë" teksti="Shto festat, pushimet ose orët kur nuk pranon rezervime."
          butoni="Shto një ditë" onPress={() => hapVecanten()} />}
      </>}

      <PaneliSallonit dukshem={!!javor} onMbyll={() => setJavor(null)} titulli="Orari javor"
        pershkrimi={`${emriI(per)} · mund të zgjedhësh disa ditë njëherësh`}>
        {(mbyll) => javor && <>
          <View style={s.pilulat}>
            {DITET_SHKURT.map((d, i) => <Zgjedhja key={d} teksti={d} zgjedhur={javor.ditet.includes(i + 1)} onPress={() => setJavor({
              ...javor, ditet: javor.ditet.includes(i + 1) ? javor.ditet.filter((x) => x !== i + 1) : [...javor.ditet, i + 1],
            })} />)}
          </View>
          <FushaOres etiketa="Hapet" vlera={javor.opens} onZgjidh={(opens) => setJavor({ ...javor, opens })} />
          <FushaOres etiketa="Mbyllet" vlera={javor.closes} onZgjidh={(closes) => setJavor({ ...javor, closes })} />
          {javor.opens >= javor.closes && <Mesazhi gabim>Ora e mbylljes duhet të jetë pas hapjes.</Mesazhi>}
          <Gabimi mesazhi={mesazhi} pengesat={pengesat} hap={hapTerminin(mbyll)} />
          <Butoni teksti="Ruaj orarin" iPlote dukeNgarkuar={dukeRuajtur} joAktiv={!javor.ditet.length || javor.opens >= javor.closes}
            onPress={() => void ruajDheMbyll(async () => {
              for (const weekday of javor.ditet) {
                await ruajRregullin({ id: eJaves(weekday, per)?.id, kind: 'weekly', category_id: per, weekday, opens: javor.opens, closes: javor.closes });
              }
            }, 'Orari u ruajt', mbyll)} />
          {!!mbylljet.length && <Butoni teksti={per === null ? 'Mbyllur këto ditë' : 'Ndiq orarin e sallonit'} varianti={per === null ? 'rrezik' : 'dytesor'}
            iPlote joAktiv={dukeRuajtur} onPress={() => void ruajDheMbyll(async () => {
              for (const id of mbylljet) await hiqRregullin(id);
            }, 'Orari u ruajt', mbyll)} />}
        </>}
      </PaneliSallonit>

      <PaneliSallonit dukshem={!!vecante} onMbyll={() => setVecante(null)} titulli={vecante?.id ? 'Ndrysho ditën' : 'Ditë e veçantë'}
        pershkrimi={LLOJET.find((l) => l.kind === vecante?.kind)?.shpjegimi}>
        {(mbyll) => vecante && <>
          <View style={s.pilulat}>
            {LLOJET.map((l) => <Zgjedhja key={l.kind} teksti={l.etiketa} zgjedhur={vecante.kind === l.kind} onPress={() => setVecante({ ...vecante, kind: l.kind })} />)}
          </View>
          <FushaDates etiketa="Dita" vlera={vecante.day} min={sot} onZgjidh={(day) => setVecante({ ...vecante, day })} />
          {vecante.kind !== 'holiday' && <>
            <FushaOres etiketa="Nga" vlera={vecante.opens} onZgjidh={(opens) => setVecante({ ...vecante, opens })} />
            <FushaOres etiketa="Deri" vlera={vecante.closes} onZgjidh={(closes) => setVecante({ ...vecante, closes })} />
            {vecante.opens >= vecante.closes && <Mesazhi gabim>Ora e fundit duhet të jetë pas së parës.</Mesazhi>}
          </>}
          <Text style={s.etiketa}>Për kë vlen</Text>
          <View style={s.pilulat}>
            <Zgjedhja teksti="I gjithë salloni" zgjedhur={vecante.category_id === null} onPress={() => setVecante({ ...vecante, category_id: null })} />
            {kategorite.map((k) => <Zgjedhja key={k.id} teksti={k.name} zgjedhur={vecante.category_id === k.id} onPress={() => setVecante({ ...vecante, category_id: k.id })} />)}
          </View>
          <Gabimi mesazhi={mesazhi} pengesat={pengesat} hap={hapTerminin(mbyll)} />
          <Butoni teksti="Ruaj" iPlote dukeNgarkuar={dukeRuajtur} joAktiv={vecante.kind !== 'holiday' && vecante.opens >= vecante.closes}
            onPress={() => void ruajDheMbyll(async () => { await ruajRregullin(vecante); }, 'Dita u ruajt', mbyll)} />
          {vecante.id !== null && <Butoni teksti="Hiqe" varianti="rrezik" iPlote joAktiv={dukeRuajtur} onPress={() => {
            const id = vecante.id;
            if (id !== null) Alert.alert('Ta heq këtë ditë të veçantë?', ditaMeFjale(vecante.day), [
              { text: 'Kthehu', style: 'cancel' },
              { text: 'Hiqe', style: 'destructive', onPress: () => void ruajDheMbyll(async () => { await hiqRregullin(id); }, 'Dita u hoq', mbyll) },
            ]);
          }} />}
        </>}
      </PaneliSallonit>
    </Faqja>
  );
}

/** Gabimi i ruajtjes. Kur pengojnë terminet, i tregon një nga një me lidhje te detajet. */
function Gabimi({ mesazhi, pengesat, hap }: { mesazhi: string; pengesat: TerminiOperacional[]; hap: (id: number) => void }) {
  if (!pengesat.length) return mesazhi ? <Mesazhi gabim>{mesazhi}</Mesazhi> : null;
  return <>
    <Mesazhi gabim>Orari nuk u ndryshua, sepse këto termine do të mbeteshin jashtë tij. Zhvendosi ose anuloji, pastaj provo përsëri.</Mesazhi>
    <ListaNeKarte>
      {pengesat.map((t) => <Rreshti key={t.id} ikona="kalendari" teksti={t.customer_name ?? 'Pa emër'}
        pershkrimi={`${t.service_name}\n${ditaMeFjale(ditaESallonit(new Date(t.starts_at)))} · ${oraESallonit(t.starts_at)}`} onPress={() => hap(t.id)} />)}
    </ListaNeKarte>
  </>;
}

const useStilet = krijoStilet((n) => ({
  pilulat: { flexDirection: 'row', flexWrap: 'wrap', gap: hapesira.xs },
  etiketa: { fontFamily: fontet.gjysmeITrashe, fontSize: 13, color: n.tekstiDyte },
}));
