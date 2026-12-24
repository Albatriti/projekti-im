import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Text, View } from 'react-native';

import Faqja from '@/components/salloni/KornizaSallonit';
import PaneliSallonit from '@/components/salloni/PaneliSallonit';
import { Bosh, ListaNeKarte, Mesazhi, Rreshti, Seksioni } from '@/components/salloni/Pjeset';
import { KalendariMujor, KutiaEOres, ShiritiIDiteve } from '@/components/salloni/ZgjedhesitEKohes';
import Zgjedhja, { RreshtZgjedhjesh } from '@/components/salloni/Zgjedhja';
import Butoni from '@/components/ui/Butoni';
import Fusha from '@/components/ui/Fusha';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { merrSherbimet } from '@/data/api';
import { formatoEuro } from '@/lib/cmimiTerminit';
import { kohezgjatja, pjesaEDites, type PjesaEDites } from '@/lib/koha';
import { ditaMeFjale } from '@/lib/salloni/datat';
import { useMundTeVeproje, useQasjaESallonit } from '@/lib/salloni/QasjaESallonit';
import { ditaESallonit, gabimiISallonit, oraESallonit, rpcSalloni, shtoDite, useLeximSalloni, type OraELire } from '@/lib/salloni/operacionet';
import { llojiIGabimit } from '@/lib/salloni/terminet';
import { useKategoriteESallonit } from '@/lib/salloni/useKategoriteESallonit';
import { krijoStilet } from '@/theme/Tema';
import { hapesira, tipografia } from '@/theme/tokenat';

const PJESET: PjesaEDites[] = ['Paradite', 'Pasdite', 'Mbrëmje'];
const DITE_PARAPRAKISHT = 60;
const DITE_NE_SHIRIT = 14;

// Termin që e shton salloni: klientja telefonoi ose erdhi vetë. Të njëjtët hapa si rezervimi i klientes.
export default function TerminManual() {
  const s = useStilet();
  const { dita: param } = useLocalSearchParams<{ dita?: string }>();
  const [sot] = useState(() => ditaESallonit());
  const max = shtoDite(sot, DITE_PARAPRAKISHT);
  const [dita, setDita] = useState(param && /^\d{4}-\d{2}-\d{2}$/.test(param) && Number.isFinite(Date.parse(param)) && param >= sot && param <= max ? param : sot);
  // Shiriti fillon nga sot; kur dita e zgjedhur është më larg, fillon prej saj.
  const [nga, setNga] = useState(() => dita < shtoDite(sot, DITE_NE_SHIRIT) ? sot : dita);
  const dite = Math.min(DITE_NE_SHIRIT, Math.round((Date.parse(max) - Date.parse(nga)) / 86_400_000) + 1);
  const [id, setId] = useState<number>();
  const [kategoria, setKategoria] = useState<number | null>(null);
  const [ora, setOra] = useState<string>();
  const [emri, setEmri] = useState('');
  const [shenime, setShenime] = useState('');
  const [kalendari, setKalendari] = useState(false);
  const [ruajtja, setRuajtja] = useState(false);
  const [gabimi, setGabimi] = useState('');
  const mundTeVeproje = useMundTeVeproje();
  const lock = useRef(false);
  const { provoPerseri } = useQasjaESallonit();
  const toast = useToast();
  const katalogu = useLeximSalloni(merrSherbimet);
  const kategorite = useKategoriteESallonit();
  const sherbimi = katalogu.data?.find((x) => x.id === id);
  const emriK = (k: number) => kategorite.find((x) => x.id === k)?.name ?? '';
  const lexo = useCallback((signal: AbortSignal) => id
    ? rpcSalloni<OraELire[]>('oraret_e_rezervimit', { sherbimi: id, nga, dite }, signal)
    : Promise.resolve([]), [id, nga, dite]);
  const oraret = useLeximSalloni(lexo, true);
  const eDites = oraret.data?.filter((r) => r.day === dita) ?? [];
  const zgjedhur = eDites.some((r) => r.starts_at === ora);
  const gati = !!sherbimi && zgjedhur && emri.trim().length >= 2;

  function zgjidhDiten(d: string) {
    setDita(d);
    setOra(undefined);
    if (d < nga || d >= shtoDite(nga, dite)) setNga(d < shtoDite(sot, DITE_NE_SHIRIT) ? sot : d);
  }

  async function ruaj() {
    if (!mundTeVeproje() || !gati || !ora || lock.current) return;
    lock.current = true; setRuajtja(true); setGabimi('');
    try {
      const krijuar = await rpcSalloni<number>('shto_termin_manual', { sherbimi: sherbimi.id, fillimi: ora, emri, shenime });
      toast('Termini u shtua');
      router.replace({ pathname: '/salloni/termini/[id]', params: { id: String(krijuar) } });
    } catch (e) {
      if (llojiIGabimit(e) === 'qasja') provoPerseri();
      else { setGabimi(gabimiISallonit(e)); setOra(undefined); await oraret.rifresko(); }
    } finally { lock.current = false; setRuajtja(false); }
  }

  return (
    <Faqja title="Termin i ri" nentitulli="Kur klientja telefonon ose vjen vetë" mbrapa="/salloni/kalendari"
      duke={katalogu.duke || oraret.duke} gabim={katalogu.gabim || oraret.gabim} skelet={!katalogu.data}
      rifresko={() => { void katalogu.rifresko(); void oraret.rifresko(); }}
      poshte={<>
        <View style={s.permbledhja}>
          <Text style={s.poshteVogel} numberOfLines={1}>{sherbimi?.name ?? 'Zgjidh shërbimin'}</Text>
          <Text style={s.poshteMadh} numberOfLines={1}>
            {zgjedhur && ora ? `${ditaMeFjale(dita, sot)} · ${oraESallonit(ora)}` : sherbimi ? 'Zgjidh orën' : '—'}
          </Text>
        </View>
        <Butoni teksti="Ruaj" ikona="ok" joAktiv={!gati} dukeNgarkuar={ruajtja} onPress={() => void ruaj()} />
      </>}>
      {!!gabimi && <Mesazhi gabim>{gabimi}</Mesazhi>}
      <Fusha etiketa="Emri i klientes" ikona="perdoruesi" value={emri} maxLength={60} onChangeText={setEmri} autoCapitalize="words" />

      <Seksioni titulli="Shërbimi" veprimi={sherbimi ? 'Ndrysho' : undefined} onVeprimi={() => { setId(undefined); setOra(undefined); }} />
      {sherbimi ? (
        <ListaNeKarte>
          <Rreshti kategoria={emriK(sherbimi.category_id)} teksti={sherbimi.name} pershkrimi={kohezgjatja(sherbimi.duration_min)} vlera={formatoEuro(sherbimi.price)} />
        </ListaNeKarte>
      ) : <>
        <RreshtZgjedhjesh>
          <Zgjedhja teksti="Të gjitha" zgjedhur={kategoria === null} onPress={() => setKategoria(null)} />
          {kategorite.map((k) => <Zgjedhja key={k.id} teksti={k.name} zgjedhur={kategoria === k.id} onPress={() => setKategoria(k.id)} />)}
        </RreshtZgjedhjesh>
        <ListaNeKarte>
          {katalogu.data?.filter((x) => kategoria === null || x.category_id === kategoria).map((x) => (
            <Rreshti key={x.id} kategoria={emriK(x.category_id)} teksti={x.name} pershkrimi={kohezgjatja(x.duration_min)}
              vlera={formatoEuro(x.price)} onPress={() => { setId(x.id); setOra(undefined); }} />
          ))}
        </ListaNeKarte>
      </>}

      {sherbimi && <>
        <Seksioni titulli="Dita" />
        <ShiritiIDiteve nga={nga} dite={dite} vlera={dita} onZgjidh={zgjidhDiten} onTjeter={() => setKalendari(true)}
          shenimi={(d) => {
            if (!oraret.data) return undefined;
            const sa = oraret.data.filter((r) => r.day === d).length;
            return sa ? `${sa} të lira` : 'Asnjë';
          }} />
        <Seksioni titulli="Ora" />
        {!oraret.data && oraret.duke && <View style={s.oret}>
          {Array.from({ length: 8 }, (_, i) => <Skeleton key={i} gjeresia="23%" lartesia={48} rrezja={12} />)}
        </View>}
        {oraret.data && !eDites.length && <Bosh ikona="ora" titulli="Asnjë orë e lirë" teksti="Salloni është i mbyllur ose plot. Provo një ditë tjetër." />}
        {PJESET.map((p) => {
          const oret = eDites.filter((r) => pjesaEDites(new Date(`2000-01-01T${oraESallonit(r.starts_at)}:00`)) === p);
          return !!oret.length && (
            <View key={p} style={s.pjesa}>
              <Text style={s.poshteVogel}>{p}</Text>
              <View style={s.oret}>
                {oret.map((r) => <KutiaEOres key={r.starts_at} teksti={oraESallonit(r.starts_at)} aktive={ora === r.starts_at}
                  onPress={() => setOra(r.starts_at)} />)}
              </View>
            </View>
          );
        })}
      </>}
      <Fusha etiketa="Shënim privat (opsional)" value={shenime} maxLength={300} multiline onChangeText={setShenime}
        ndihma="E sheh vetëm salloni." />

      <PaneliSallonit dukshem={kalendari} onMbyll={() => setKalendari(false)} titulli="Zgjidh ditën">
        {(mbyll) => <KalendariMujor vlera={dita} min={sot} max={max} onZgjidh={(d) => { zgjidhDiten(d); mbyll(); }} />}
      </PaneliSallonit>
    </Faqja>
  );
}

const useStilet = krijoStilet((n) => ({
  permbledhja: { flex: 1, gap: 2 },
  poshteVogel: { ...tipografia.etiketa, color: n.tekstiDyte },
  poshteMadh: { ...tipografia.emriSherbimit, color: n.teksti },
  pjesa: { gap: hapesira.xs },
  oret: { flexDirection: 'row', flexWrap: 'wrap', gap: hapesira.xs },
}));
