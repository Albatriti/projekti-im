import { router } from 'expo-router';
import { useCallback } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Simboli } from '@/components/Logo';
import Faqja, { ButonIkone, TekstSalloni } from '@/components/salloni/KornizaSallonit';
import KartaMeVeprime from '@/components/salloni/KartaMeVeprime';
import { Avatari, Bosh, Seksioni } from '@/components/salloni/Pjeset';
import Zgjedhja, { RreshtZgjedhjesh } from '@/components/salloni/Zgjedhja';
import Gradienti from '@/components/ui/Gradienti';
import { merrProfilin } from '@/data/api';
import { kohezgjatja, pershendetja } from '@/lib/koha';
import { ditaMeFjale, pasSaKohe } from '@/lib/salloni/datat';
import { ditaESallonit, oraESallonit, rpcSalloni, useLeximSalloni, type Permbledhja, type TerminiOperacional } from '@/lib/salloni/operacionet';
import { useKategoriteESallonit } from '@/lib/salloni/useKategoriteESallonit';
import { usePalexuarat } from '@/lib/salloni/usePalexuarat';
import { useTani } from '@/lib/salloni/useTani';
import { krijoStilet } from '@/theme/Tema';
import { fontet, hapesira, rrezja, tipografia } from '@/theme/tokenat';

const lexo = (signal: AbortSignal) => rpcSalloni<Permbledhja>('permbledhja_e_sallonit', {}, signal);

// "Sot": çfarë vjen tani, çfarë pret përgjigje dhe dita me radhë.
export default function PermbledhjaESallonit() {
  const s = useStilet();
  const { data, duke, gabim, rifresko } = useLeximSalloni(lexo, true);
  const kategorite = useKategoriteESallonit();
  const palexuar = usePalexuarat();
  const tani = useTani();
  const profili = useLeximSalloni(useCallback(() => merrProfilin(), []));
  const emri = profili.data?.emri.trim() ?? '';

  const aktive = data?.timeline.filter((t) => t.status === 'konfirmuar' || t.status === 'ne_pritje') ?? [];
  const jashte = data ? data.counts.cancelled + data.counts.rejected : 0;
  const karta = (t: TerminiOperacional, meDite?: boolean) => (
    <KartaMeVeprime key={t.id} termini={t} completed={!!t.completed_at} meDite={meDite} tani={tani} rifresko={rifresko}
      kategoria={kategorite.find((k) => k.id === t.category_id)?.name} />
  );

  return (
    <Faqja title={pershendetja()} para={<Simboli madhesia={40} />} nentitulli={[emri.split(/\s+/)[0], ditaMeFjale(data?.day ?? ditaESallonit())].filter(Boolean).join(' · ')}
      duke={duke} gabim={gabim} rifresko={rifresko} skelet={!data}
      veprimet={<>
        <ButonIkone ikona="zilja" etiketa="Njoftimet" shenja={palexuar} onPress={() => router.push('/salloni/njoftimet')} />
        {emri ? <Pressable accessibilityRole="button" accessibilityLabel="Profili yt" onPress={() => router.push('/profili')}>
          <Avatari emri={emri} />
        </Pressable> : <ButonIkone ikona="perdoruesi" etiketa="Profili yt" onPress={() => router.push('/profili')} />}
      </>}>
      {data && <>
        {data.next && <Radha t={data.next} tani={tani} />}
        <View style={s.shifrat}>
          <Shifra vlera={aktive.length} etiketa="termine sot" onPress={() => router.navigate('/salloni/kalendari')} />
          <Shifra vlera={data.pending} etiketa="presin përgjigje" onPress={() => router.navigate('/salloni/kerkesat')} />
          <Shifra vlera={data.counts.confirmed} etiketa="të konfirmuara" />
          <Shifra vlera={data.counts.completed} etiketa="të kryera" />
          <Shifra vlera={jashte} etiketa="anuluar ose refuzuar" />
          <Shifra vlera={String(data.free_hours).replace('.', ',')} etiketa="orë të lira" />
        </View>
        {data.free_hours > 0 && <TekstSalloni>Orët e lira janë ato që mbeten sot, të mbledhura për çdo kategori.</TekstSalloni>}

        <RreshtZgjedhjesh>
          <Zgjedhja teksti="Shto termin" ikona="plus" zgjedhur={false} onPress={() => router.push('/salloni/manual')} />
          <Zgjedhja teksti="Blloko orë" ikona="bllokuar" zgjedhur={false} onPress={() => router.push({ pathname: '/salloni/orari', params: { lloji: 'block' } })} />
          <Zgjedhja teksti="Mbyll një ditë" ikona="kalendari" zgjedhur={false} onPress={() => router.push({ pathname: '/salloni/orari', params: { lloji: 'holiday' } })} />
          <Zgjedhja teksti="Shto shërbim" ikona="shkendija" zgjedhur={false} onPress={() => router.push({ pathname: '/salloni/sherbimet', params: { shto: '1' } })} />
        </RreshtZgjedhjesh>

        {data.recent.length > 0 && <>
          <Seksioni titulli="Presin përgjigje" veprimi={data.pending > 3 ? `Shiko të ${data.pending}` : undefined}
            onVeprimi={() => router.navigate('/salloni/kerkesat')} />
          {data.recent.slice(0, 3).map((t) => karta(t, true))}
        </>}

        <Seksioni titulli="Dita e sotme" veprimi="Kalendari" onVeprimi={() => router.navigate('/salloni/kalendari')} />
        {aktive.map((t) => karta(t))}
        {!aktive.length && <Bosh ikona="kalendari" titulli="Asnjë termin sot"
          teksti="Kur një klientje rezervon për sot, e sheh këtu." butoni="Shto një termin"
          onPress={() => router.push('/salloni/manual')} />}
      </>}
    </Faqja>
  );
}

function Radha({ t, tani }: { t: TerminiOperacional; tani: number }) {
  const s = useStilet();
  const minuta = Math.round((Date.parse(t.ends_at) - Date.parse(t.starts_at)) / 60_000);
  const kur = ditaMeFjale(ditaESallonit(new Date(t.starts_at)));
  const pas = pasSaKohe(t.starts_at, tani);
  return (
    <Pressable accessibilityRole="button" style={({ pressed }) => [s.radha, pressed && s.shtypur]}
      accessibilityLabel={`Termini i radhës: ${t.customer_name ?? 'Pa emër'}, ${t.service_name}, ${kur} në ${oraESallonit(t.starts_at)}`}
      onPress={() => router.push({ pathname: '/salloni/termini/[id]', params: { id: String(t.id) } })}>
      <Gradienti />
      <View style={s.radhaKoka}>
        <Text style={s.radhaEtiketa}>Termini i radhës</Text>
        <Text style={s.radhaEtiketa}>{pas ?? kur}</Text>
      </View>
      <View style={s.radhaTrupi}>
        <Text style={s.radhaOra}>{oraESallonit(t.starts_at)}</Text>
        <View style={s.mesi}>
          <Text style={s.radhaEmri} numberOfLines={1}>{t.customer_name ?? 'Pa emër'}</Text>
          <Text style={s.radhaTeksti} numberOfLines={2}>{t.service_name} · {kohezgjatja(minuta)}</Text>
        </View>
      </View>
    </Pressable>
  );
}

function Shifra({ vlera, etiketa, onPress }: { vlera: number | string; etiketa: string; onPress?: () => void }) {
  const s = useStilet();
  return (
    <Pressable style={s.shifra} onPress={onPress} disabled={!onPress} accessible accessibilityLabel={`${vlera} ${etiketa}`}
      accessibilityRole={onPress ? 'button' : 'text'}>
      <Text style={s.shifraVlera}>{vlera}</Text>
      <Text style={s.shifraEtiketa}>{etiketa}</Text>
    </Pressable>
  );
}

const useStilet = krijoStilet((n) => ({
  shtypur: { opacity: 0.85 },
  mesi: { flex: 1, gap: 2 },
  radha: { padding: hapesira.l, gap: hapesira.s, borderRadius: rrezja.shume_e_madhe, overflow: 'hidden', backgroundColor: n.kryesorja },
  radhaKoka: { flexDirection: 'row', justifyContent: 'space-between', gap: hapesira.s },
  radhaEtiketa: { fontFamily: fontet.gjysmeITrashe, fontSize: 13, lineHeight: 18, color: n.mbiKryesoren },
  radhaTrupi: { flexDirection: 'row', alignItems: 'center', gap: hapesira.m },
  radhaOra: { fontFamily: fontet.iTrashe, fontSize: 32, lineHeight: 40, color: n.mbiKryesoren },
  radhaEmri: { ...tipografia.emriSherbimit, color: n.mbiKryesoren },
  radhaTeksti: { ...tipografia.pershkrimi, color: n.mbiKryesoren },
  shifrat: { flexDirection: 'row', flexWrap: 'wrap', rowGap: hapesira.m, paddingVertical: hapesira.m, borderRadius: rrezja.shume_e_madhe, backgroundColor: n.siperfaqja,
    borderWidth: 1, borderColor: n.kufiri },
  shifra: { width: '33.33%', alignItems: 'center', gap: 2, paddingHorizontal: hapesira.xxs },
  shifraVlera: { fontFamily: fontet.iTrashe, fontSize: 24, lineHeight: 32, color: n.teksti },
  shifraEtiketa: { ...tipografia.etiketa, color: n.tekstiDyte, textAlign: 'center' },
}));
