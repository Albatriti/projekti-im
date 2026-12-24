import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';

import { Shiritat, Shtyllat, type Pika } from '@/components/salloni/Grafiket';
import Faqja, { TekstSalloni } from '@/components/salloni/KornizaSallonit';
import PaneliSallonit from '@/components/salloni/PaneliSallonit';
import { Bosh, Mesazhi, Seksioni } from '@/components/salloni/Pjeset';
import { FushaDates } from '@/components/salloni/ZgjedhesitEKohes';
import Zgjedhja, { RreshtZgjedhjesh } from '@/components/salloni/Zgjedhja';
import Butoni from '@/components/ui/Butoni';
import { formatoEuro } from '@/lib/cmimiTerminit';
import { dataShkurt } from '@/lib/koha';
import { ditaMeFjale, fillimiIJaves, muajiMeFjale, shtoMuaj, siData } from '@/lib/salloni/datat';
import { ditaESallonit, rpcSalloni, shtoDite, useLeximSalloni } from '@/lib/salloni/operacionet';
import { krijoStilet } from '@/theme/Tema';
import { fontet, hapesira, rrezja, tipografia } from '@/theme/tokenat';

type Stat = {
  total: number; confirmed: number; completed: number; rejected: number; cancelled: number; pending: number;
  priced_count: number; booked_value: number | null; missing_prices: number; returning: number;
  trends: { period: string; count: number }[]; services: { name: string; count: number }[];
  categories: { name: string; count: number }[]; hours: { hour: number; count: number }[];
};
type Pasqyra = { cancellations: { hour: number; count: number }[]; capacity: { name: string; open_hours: number; reserved_hours: number }[] };
type Grupimi = 'day' | 'week' | 'month';
type Periudha = { nga: string; deri: string };

const PERIUDHAT = [{ dite: 7, etiketa: '7 ditë' }, { dite: 30, etiketa: '30 ditë' }, { dite: 90, etiketa: '3 muaj' }, { dite: 365, etiketa: '1 vit' }];
const TITUJT: Record<Grupimi, string> = { day: 'Terminet sipas ditës', week: 'Terminet sipas javës', month: 'Terminet sipas muajit' };
const termine = (n: number) => (n === 1 ? '1 termin' : `${n} termine`);
const ora = (h: number) => `${String(h).padStart(2, '0')}:00`;
const dite = (p: Periudha) => Math.round((Date.parse(p.deri) - Date.parse(p.nga)) / 86_400_000) + 1;
const eFundit = (n: number): Periudha => ({ nga: shtoDite(ditaESallonit(), 1 - n), deri: ditaESallonit() });

/** Serveri kthen vetëm periudhat që kanë termine; këtu mbushen zbrazëtitë me zero, që grafiku të mos gënjejë. */
function pikat(p: Periudha, grupimi: Grupimi, trends: Stat['trends']): Pika[] {
  const sa = new Map(trends.map((t) => [t.period.slice(0, 10), t.count]));
  const rez: Pika[] = [];
  let d = grupimi === 'day' ? p.nga : grupimi === 'week' ? fillimiIJaves(p.nga) : `${p.nga.slice(0, 7)}-01`;
  while (d <= p.deri) {
    const shkurt = dataShkurt(siData(d));
    rez.push({ celesi: d, vlera: sa.get(d) ?? 0,
      etiketa: grupimi === 'month' ? shkurt.split(' ')[1] : shkurt,
      ePlote: grupimi === 'day' ? ditaMeFjale(d) : grupimi === 'week' ? `Java ${shkurt} – ${dataShkurt(siData(shtoDite(d, 6)))}` : muajiMeFjale(d) });
    d = grupimi === 'day' ? shtoDite(d, 1) : grupimi === 'week' ? shtoDite(d, 7) : `${shtoMuaj(d.slice(0, 7), 1)}-01`;
  }
  return rez;
}

export default function Statistikat() {
  const s = useStilet();
  const [p, setP] = useState(() => eFundit(30));
  const [zgjedhur, setZgjedhur] = useState<number | null>(30);
  const [forma, setForma] = useState<Periudha | null>(null);
  const grupimi: Grupimi = dite(p) <= 31 ? 'day' : dite(p) <= 120 ? 'week' : 'month';
  const lexo = useCallback((signal: AbortSignal) => rpcSalloni<Stat>('statistikat_e_sallonit',
    { nga: p.nga, deri: shtoDite(p.deri, 1), grupimi }, signal), [p, grupimi]);
  const { data, duke, gabim, rifresko } = useLeximSalloni(lexo, true);
  const [sot] = useState(() => ditaESallonit());
  const lexoPasqyren = useCallback((signal: AbortSignal) => rpcSalloni<Pasqyra>('pasqyra_e_orarit',
    { nga: shtoDite(sot, -28), deri: sot }, signal), [sot]);
  const pasqyra = useLeximSalloni(lexoPasqyren, true);
  const perqind = (n: number) => (data?.total ? `${Math.round((100 * n) / data.total)}%` : '—');
  const formaGabim = !!forma && (forma.nga > forma.deri || dite(forma) > 366);

  return (
    <Faqja title="Statistikat" nentitulli={`${dataShkurt(siData(p.nga))} – ${dataShkurt(siData(p.deri))}`} mbrapa="/salloni/me-shume"
      duke={duke} gabim={gabim} rifresko={() => { void rifresko(); void pasqyra.rifresko(); }}>
      <RreshtZgjedhjesh>
        {PERIUDHAT.map((x) => <Zgjedhja key={x.dite} teksti={x.etiketa} zgjedhur={zgjedhur === x.dite}
          onPress={() => { setZgjedhur(x.dite); setP(eFundit(x.dite)); }} />)}
        <Zgjedhja teksti="Tjetër" ikona="kalendari" zgjedhur={zgjedhur === null} onPress={() => setForma(p)} />
      </RreshtZgjedhjesh>

      {data?.total === 0 && <Bosh ikona="statistika" titulli="Asnjë termin në këtë periudhë" teksti="Zgjidh një periudhë më të gjatë." />}
      {!!data?.total && <>
        <View style={s.shifrat}>
          <Shifra vlera={String(data.total)} etiketa="termine gjithsej" />
          <Shifra vlera={String(data.completed)} etiketa="të kryera" />
          <Shifra vlera={perqind(data.cancelled)} etiketa="të anuluara" />
          <Shifra vlera={String(data.returning)} etiketa="klientë që u kthyen" />
        </View>
        {data.booked_value !== null && <View style={s.vlera}>
          <Text style={s.vleraNumri}>{formatoEuro(data.booked_value)}</Text>
          <TekstSalloni>
            Vlera e termineve të pranuara, sipas çmimit kur u rezervuan. Nuk janë pagesa.
            {data.missing_prices ? ` ${termine(data.missing_prices)} pa çmim nuk ${data.missing_prices === 1 ? 'llogaritet' : 'llogariten'}.` : ''}
          </TekstSalloni>
        </View>}

        <Seksioni titulli={TITUJT[grupimi]} />
        <Shtyllat key={`${p.nga}${p.deri}`} pikat={pikat(p, grupimi, data.trends)} njesia={termine} />
        {!!data.services.length && <>
          <Seksioni titulli="Shërbimet më të kërkuara" />
          <Shiritat rreshtat={data.services.map((x) => ({ emri: x.name, vlera: x.count }))} />
        </>}
        {!!data.categories.length && <>
          <Seksioni titulli="Sipas kategorisë" />
          <Shiritat rreshtat={data.categories.map((x) => ({ emri: x.name, vlera: x.count }))} />
        </>}
        <Seksioni titulli="Orët më të ngarkuara" />
        <Shiritat rreshtat={data.hours.map((x) => ({ emri: ora(x.hour), vlera: x.count }))} />
      </>}

      {!!pasqyra.data?.capacity.length && <>
        <Seksioni titulli="Sa plot ishte salloni" />
        <TekstSalloni>28 ditët e fundit, sipas orarit që ke tani.</TekstSalloni>
        <Shiritat rreshtat={pasqyra.data.capacity.map((x) => ({
          emri: x.name, vlera: Number(x.reserved_hours), nga: Number(x.open_hours),
          teksti: Number(x.open_hours) ? `${Math.round((100 * Number(x.reserved_hours)) / Number(x.open_hours))}%` : '—',
        }))} />
        {!!pasqyra.data.cancellations.length && <TekstSalloni>
          Anulimet më të shpeshta: {pasqyra.data.cancellations.map((x) => `ora ${ora(x.hour)} (${x.count})`).join(', ')}.
        </TekstSalloni>}
      </>}
      {pasqyra.gabim && <Mesazhi gabim>Pasqyra e 28 ditëve nuk u ngarkua.</Mesazhi>}

      <PaneliSallonit dukshem={!!forma} onMbyll={() => setForma(null)} titulli="Zgjidh periudhën" pershkrimi="Deri në një vit.">
        {(mbyll) => forma && <>
          <FushaDates etiketa="Nga" vlera={forma.nga} max={sot} onZgjidh={(nga) => setForma({ ...forma, nga })} />
          <FushaDates etiketa="Deri" vlera={forma.deri} max={sot} onZgjidh={(deri) => setForma({ ...forma, deri })} />
          {formaGabim && <Mesazhi gabim>Data e fundit duhet të jetë pas së parës, brenda një viti.</Mesazhi>}
          <Butoni teksti="Shiko" iPlote joAktiv={formaGabim} onPress={() => { setP(forma); setZgjedhur(null); mbyll(); }} />
        </>}
      </PaneliSallonit>
    </Faqja>
  );
}

function Shifra({ vlera, etiketa }: { vlera: string; etiketa: string }) {
  const s = useStilet();
  return (
    <View style={s.shifra} accessible accessibilityLabel={`${vlera} ${etiketa}`}>
      <Text style={s.shifraVlera}>{vlera}</Text>
      <Text style={s.shifraEtiketa}>{etiketa}</Text>
    </View>
  );
}

const useStilet = krijoStilet((n) => ({
  shifrat: { flexDirection: 'row', flexWrap: 'wrap', gap: hapesira.xs },
  shifra: { flexGrow: 1, flexBasis: '45%', padding: hapesira.m, borderRadius: rrezja.e_madhe, backgroundColor: n.siperfaqja, borderWidth: 1, borderColor: n.kufiri },
  shifraVlera: { fontFamily: fontet.iTrashe, fontSize: 26, lineHeight: 34, color: n.teksti },
  shifraEtiketa: { ...tipografia.etiketa, color: n.tekstiDyte },
  vlera: { padding: hapesira.m, gap: hapesira.xxs, borderRadius: rrezja.e_madhe, backgroundColor: n.kryesorjaEButë },
  vleraNumri: { fontFamily: fontet.iTrashe, fontSize: 26, lineHeight: 34, color: n.teksti },
}));
