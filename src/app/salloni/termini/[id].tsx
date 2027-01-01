import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';

import Faqja, { kthehu } from '@/components/salloni/KornizaSallonit';
import PaneliSallonit from '@/components/salloni/PaneliSallonit';
import { Avatari, Bosh, ListaNeKarte, Mesazhi, Rreshti, Seksioni } from '@/components/salloni/Pjeset';
import { EtiketaEStatusit } from '@/components/salloni/TerminiPamja';
import ZhvendosTerminin from '@/components/salloni/ZhvendosTerminin';
import Zgjedhja from '@/components/salloni/Zgjedhja';
import Butoni from '@/components/ui/Butoni';
import Fusha from '@/components/ui/Fusha';
import { cmimiTerminit } from '@/lib/cmimiTerminit';
import { kohezgjatja } from '@/lib/koha';
import { ditaMeFjale } from '@/lib/salloni/datat';
import { ditaESallonit, oraESallonit, rpcSalloni, useLeximSalloni } from '@/lib/salloni/operacionet';
import { arsyejaERefuzimit } from '@/lib/salloni/terminet';
import { telefono } from '@/lib/salloni/telefono';
import { useKategoriteESallonit } from '@/lib/salloni/useKategoriteESallonit';
import { useTani } from '@/lib/salloni/useTani';
import { useTerminetESallonit } from '@/lib/salloni/useTerminetESallonit';
import { useVeprimetETerminit } from '@/lib/salloni/useVeprimetETerminit';
import { krijoStilet } from '@/theme/Tema';
import { hapesira, tipografia } from '@/theme/tokenat';

const arsyet = [
  'Orari nuk është i disponueshëm.',
  'Salloni është i mbyllur.',
  'Shërbimi nuk është i disponueshëm.',
  'Arsye tjetër.',
];

const arsyetEAnulimit = [
  'Klientja nuk erdhi.',
  'Punonjësja mungon.',
  'Salloni mbyllet atë ditë.',
  'U dakordua me klienten.',
  'Arsye tjetër.',
];
const BURIMET: Record<string, string> = {
  aplikacion: 'Nga aplikacioni', telefon: 'Me telefon', instagram: 'Nga Instagrami', sallon: 'Në sallon', tjeter: 'Tjetër',
};

type Ngjarja = {
  kind: string; at: string; actor: string; reason: string | null; old_start: string | null; new_start: string | null;
};
type PjesaEVizites = { id: number; service_name: string; starts_at: string; ends_at: string; status: string };
type Shtese = {
  completed_at: string | null; notes: string | null; can_complete: boolean;
  booked_price?: number | null; current_price?: number | null;
  phone?: string | null; source?: string | null; can_cancel?: boolean;
};

const STATUSET: Record<string, string> = {
  ne_pritje: 'Në pritje', konfirmuar: 'Konfirmuar', refuzuar: 'Refuzuar', anuluar: 'Anuluar',
};

const kohaMeFjale = (t: string) => `${ditaMeFjale(ditaESallonit(new Date(t)))} · ${oraESallonit(t)}`;

function titulliINgjarjes(h: Ngjarja) {
  if (h.kind === 'krijuar') return h.actor === 'salloni' ? 'E shtoi salloni' : 'Klientja e kërkoi';
  if (h.kind === 'konfirmuar') return 'Salloni e pranoi';
  if (h.kind === 'refuzuar') return 'Salloni e refuzoi';
  if (h.kind === 'zhvendosur') return h.actor === 'klientja' ? 'Klientja kërkoi orë tjetër' : 'Salloni e zhvendosi';
  if (h.kind === 'kryer') return 'Termini u krye';
  if (h.actor === 'skadoi') return 'Skadoi pa përgjigje';
  return h.actor === 'salloni' ? 'Salloni e anuloi' : 'Klientja e anuloi';
}

export default function DetajetETerminit() {
  const { id, veprimi } = useLocalSearchParams<{ id: string; veprimi?: string }>();
  const numer = typeof id === 'string' && /^\d+$/.test(id) ? Number(id) : NaN;
  if (!Number.isSafeInteger(numer) || numer <= 0) {
    return (
      <Faqja title="Termini" mbrapa="/salloni/kerkesat">
        <Bosh ikona="kerko" titulli="Ky termin nuk u gjet" butoni="Shiko terminet" onPress={() => kthehu('/salloni/kerkesat')} />
      </Faqja>
    );
  }
  return <Detajet key={numer} id={numer} refuzo={veprimi === 'refuzo'} />;
}

function Detajet({ id, refuzo }: { id: number; refuzo: boolean }) {
  const s = useStilet();
  const { terminet: [t], duke, gabim, ngarko } = useTerminetESallonit(id);
  const lexo = useCallback((signal: AbortSignal) =>
    rpcSalloni<Shtese | null>('detajet_shtese_te_terminit', { termini_id: id }, signal), [id]);
  const shtese = useLeximSalloni(lexo, true);
  const lexoHistorine = useCallback((signal: AbortSignal) =>
    rpcSalloni<Ngjarja[]>('historia_e_terminit', { termini: id }, signal), [id]);
  const historia = useLeximSalloni(lexoHistorine, true);
  // Shërbimet që klientja i kërkoi bashkë me këtë. Është plotësim: po mungoi, termini shfaqet njësoj.
  const lexoViziten = useCallback((signal: AbortSignal) =>
    rpcSalloni<PjesaEVizites[]>('vizita_e_terminit', { termini: id }, signal), [id]);
  const vizita = useLeximSalloni(lexoViziten, true);
  const lexoShenimin = useCallback((signal: AbortSignal) =>
    rpcSalloni<string | null>('shenimi_i_klientes', { termini: id }, signal), [id]);
  const shenimi = useLeximSalloni(lexoShenimin, true);
  const kategorite = useKategoriteESallonit();
  const tani = useTani();
  const rifresko = async () => { await Promise.all([ngarko('rifreskim'), shtese.rifresko(), historia.rifresko()]); };
  const { vepro, pyet, duke: dukeVepruar, gabimi, setGabimi } = useVeprimetETerminit(rifresko);
  const [refuzimi, setRefuzimi] = useState(refuzo);
  const [zhvendosja, setZhvendosja] = useState(false);
  const [anulimi, setAnulimi] = useState(false);
  const [arsyeja, setArsyeja] = useState('');
  const [shpjegimi, setShpjegimi] = useState('');

  const nePritje = t?.status === 'ne_pritje' && Date.parse(t.starts_at) > tani;
  const mundTeAnulohet = t?.status === 'konfirmuar' && !!shtese.data?.can_cancel;
  const kryer = !!shtese.data?.completed_at;
  const mundTeKryhet = !!shtese.data?.can_complete;
  const mundTeZhvendoset = !!t && (nePritje || t.status === 'konfirmuar') && !kryer && Date.parse(t.starts_at) > tani;
  const cmimi = cmimiTerminit(shtese.data?.booked_price, shtese.data?.current_price);
  const minuta = t ? Math.round((Date.parse(t.ends_at) - Date.parse(t.starts_at)) / 60_000) : 0;

  const poshte = !t ? undefined : nePritje ? <>
    <Butoni teksti="Refuzo" varianti="rrezik" style={s.mbushe} joAktiv={!!dukeVepruar}
      onPress={() => { setGabimi(''); setArsyeja(''); setShpjegimi(''); setRefuzimi(true); }} />
    <Butoni teksti="Prano" ikona="ok" style={s.mbushe} dukeNgarkuar={dukeVepruar === 'konfirmuar'} onPress={() => pyet(t, 'konfirmuar')} />
  </> : mundTeKryhet ? (
    <Butoni teksti="U krye" ikona="ok" style={s.mbushe} dukeNgarkuar={dukeVepruar === 'kryer'} onPress={() => pyet(t, 'kryer')} />
  ) : undefined;

  return (
    <Faqja title={t ? t.customer_name ?? 'Pa emër' : 'Termini'} mbrapa="/salloni/kerkesat" poshte={poshte}
      duke={duke !== null || shtese.duke} gabim={gabim || shtese.gabim} skelet={!t} rifresko={() => void rifresko()}>
      {t && <>
        <View style={s.koka}>
          <Avatari emri={t.customer_name} />
          <View><EtiketaEStatusit status={t.status} completed={kryer} /></View>
        </View>
        {!refuzimi && !anulimi && !!gabimi && <Mesazhi gabim>{gabimi}</Mesazhi>}
        <ListaNeKarte>
          <Rreshti kategoria={kategorite.find((k) => k.id === t.category_id)?.name ?? ''} teksti={t.service_name} pershkrimi={kohezgjatja(minuta)} />
          <Rreshti ikona="kalendari" teksti={ditaMeFjale(ditaESallonit(new Date(t.starts_at)))}
            pershkrimi={`${oraESallonit(t.starts_at)} – ${oraESallonit(t.ends_at)}`} />
          {shtese.data && <Rreshti ikona="etiketa" teksti={cmimi.etiketa} vlera={cmimi.vlera ?? undefined} />}
          {!!shtese.data?.phone && <Rreshti ikona="telefono" teksti={shtese.data.phone} pershkrimi="Telefono klienten"
            onPress={() => telefono(shtese.data?.phone ?? '')} />}
          {!!shtese.data?.source && <Rreshti ikona="info" teksti={BURIMET[shtese.data.source] ?? 'Tjetër'} pershkrimi="Si u rezervua" />}
        </ListaNeKarte>
        {!!shenimi.data && <View style={s.shenimi}>
          <Text style={s.etiketa}>Shënimi i klientes</Text>
          <Text style={s.teksti}>{shenimi.data}</Text>
        </View>}
        {!!shtese.data?.notes && <View style={s.shenimi}>
          <Text style={s.etiketa}>Shënim privat, e sheh vetëm salloni</Text>
          <Text style={s.teksti}>{shtese.data.notes}</Text>
        </View>}
        {mundTeZhvendoset && <Butoni teksti="Zhvendos në një orë tjetër" ikona="ora" varianti="dytesor" iPlote onPress={() => setZhvendosja(true)} />}
        {mundTeAnulohet && <Butoni teksti="Anulo terminin" varianti="rrezik" iPlote joAktiv={!!dukeVepruar}
          onPress={() => { setGabimi(''); setArsyeja(''); setShpjegimi(''); setAnulimi(true); }} />}

        {!!vizita.data?.length && <>
          <Seksioni titulli="E njëjta vizitë" />
          <ListaNeKarte>
            {vizita.data.map((v) => <Rreshti key={v.id} teksti={v.service_name}
              pershkrimi={`${kohaMeFjale(v.starts_at)} · ${STATUSET[v.status] ?? v.status}`}
              onPress={() => router.push({ pathname: '/salloni/termini/[id]', params: { id: String(v.id) } })} />)}
          </ListaNeKarte>
        </>}
        {!!historia.data?.length && <>
          <Seksioni titulli="Historia" />
          <ListaNeKarte>
            {historia.data.map((h) => <Rreshti key={`${h.kind}${h.at}`} teksti={titulliINgjarjes(h)}
              pershkrimi={[kohaMeFjale(h.at), h.old_start && h.new_start && `${kohaMeFjale(h.old_start)} → ${kohaMeFjale(h.new_start)}`, h.reason]
                .filter(Boolean).join('\n')} />)}
          </ListaNeKarte>
        </>}
        {historia.gabim && <Mesazhi gabim>Historia nuk u ngarkua.</Mesazhi>}
      </>}
      {!t && !duke && !gabim && <Bosh ikona="kerko" titulli="Ky termin nuk u gjet" />}

      <PaneliSallonit dukshem={refuzimi && nePritje} onMbyll={() => { if (!dukeVepruar) setRefuzimi(false); }}
        titulli="Refuzo terminin" pershkrimi="Klientja njoftohet dhe e sheh arsyen bashkë me shpjegimin.">
        {(mbyll) => <>
          <View style={s.arsyet}>
            {arsyet.map((a) => <Zgjedhja key={a} teksti={a} zgjedhur={arsyeja === a} ndalur={!!dukeVepruar} onPress={() => setArsyeja(a)} />)}
          </View>
          <Fusha etiketa="Shpjegim për klienten (opsional)" multiline value={shpjegimi} editable={!dukeVepruar} maxLength={260} onChangeText={setShpjegimi} />
          {!!gabimi && <Mesazhi gabim>{gabimi}</Mesazhi>}
          <Butoni teksti="Refuzo terminin" varianti="rrezik" iPlote joAktiv={!arsyeja} dukeNgarkuar={dukeVepruar === 'refuzuar'}
            onPress={() => { void vepro(id, 'refuzuar', arsyejaERefuzimit(arsyeja, shpjegimi)).then((ok) => { if (ok) mbyll(); }); }} />
        </>}
      </PaneliSallonit>

      <PaneliSallonit dukshem={anulimi && mundTeAnulohet} onMbyll={() => { if (!dukeVepruar) setAnulimi(false); }}
        titulli="Anulo terminin" pershkrimi="Ora lirohet. Klientja njoftohet dhe e sheh arsyen bashkë me shpjegimin.">
        {(mbyll) => <>
          <View style={s.arsyet}>
            {arsyetEAnulimit.map((a) => <Zgjedhja key={a} teksti={a} zgjedhur={arsyeja === a} ndalur={!!dukeVepruar} onPress={() => setArsyeja(a)} />)}
          </View>
          <Fusha etiketa="Shpjegim për klienten (opsional)" multiline value={shpjegimi} editable={!dukeVepruar} maxLength={260} onChangeText={setShpjegimi} />
          {!!gabimi && <Mesazhi gabim>{gabimi}</Mesazhi>}
          <Butoni teksti="Anulo terminin" varianti="rrezik" iPlote joAktiv={!arsyeja} dukeNgarkuar={dukeVepruar === 'anuluar'}
            onPress={() => { void vepro(id, 'anuluar', arsyejaERefuzimit(arsyeja, shpjegimi)).then((ok) => { if (ok) mbyll(); }); }} />
        </>}
      </PaneliSallonit>

      {t && <PaneliSallonit dukshem={zhvendosja && mundTeZhvendoset} onMbyll={() => setZhvendosja(false)} titulli="Zhvendos terminin"
        pershkrimi="Dakordohu më parë me klienten. Ajo njoftohet për orën e re.">
        {(mbyll) => <ZhvendosTerminin termini={t} refresh={async () => { mbyll(); await rifresko(); }} />}
      </PaneliSallonit>}
    </Faqja>
  );
}

const useStilet = krijoStilet((n) => ({
  mbushe: { flex: 1 },
  koka: { flexDirection: 'row', alignItems: 'center', gap: hapesira.s },
  arsyet: { flexDirection: 'row', flexWrap: 'wrap', gap: hapesira.xs },
  shenimi: { gap: hapesira.xxs },
  etiketa: { ...tipografia.etiketa, color: n.tekstiDyte },
  teksti: { ...tipografia.teksti, color: n.teksti },
}));
