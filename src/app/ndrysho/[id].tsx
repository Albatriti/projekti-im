import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Ikona } from '@/components/Ikona';
import { ZgjedhjaEDites, ZgjedhjaEOres } from '@/components/rezervo/ZgjedhjaEKohes';
import Butoni from '@/components/ui/Butoni';
import GjendjaEGabimit from '@/components/ui/GjendjaEGabimit';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { salloni } from '@/constants/salloni';
import { merrOraretPerNdryshim, ndryshoTerminin } from '@/data/ndryshimi';
import { neShqip } from '@/lib/gabimet';
import { dataShkurt, emriDites } from '@/lib/koha';
import { ditaESallonit, oraESallonit, shtoDite } from '@/lib/oraSallonit';
import { useVeprim } from '@/lib/useVeprim';
import { krijoStilet, useTema } from '@/theme/Tema';
import { hapesira, rrezja, tipografia } from '@/theme/tokenat';

const mesdita = (dita: string) => new Date(`${dita}T12:00:00`);
const teksti = (o: Date) => oraESallonit(o.toISOString());
const kohaMeFjale = (o: Date) => `${emriDites(mesdita(ditaESallonit(o)))}, ${dataShkurt(mesdita(ditaESallonit(o)))} · ${teksti(o)}`;

// Klientja e ndryshon ditën ose orën e terminit. Pas ndryshimit termini kthehet "në pritje".
export default function NdryshoTerminin() {
  const styles = useStilet();
  const n = useTema().tema.ngjyrat;
  const p = useLocalSearchParams<{ id: string; fillimi: string; emri?: string; konfirmuar?: string }>();
  const termini = Number(p.id);
  const shfaqToast = useToast();
  const { duke, gabimi, vepro } = useVeprim();
  const ditet = useMemo(() => Array.from({ length: salloni.diteParaprakisht }, (_, i) => mesdita(shtoDite(ditaESallonit(), i))), []);
  const [oraret, setOraret] = useState<Map<number, Date[]>>();
  const [gabimLeximi, setGabimLeximi] = useState<string | null>(null);
  const lista = useRef<ComponentRef<typeof ScrollView>>(null);
  const [dita, setDita] = useState<Date | null>(null);
  const [ora, setOra] = useState<Date | null>(null);

  const ngarko = useCallback(async () => {
    try {
      const harta = new Map<number, Date[]>();
      for (const r of await merrOraretPerNdryshim(termini, ditaESallonit(), salloni.diteParaprakisht)) {
        const d = mesdita(r.day).getTime();
        harta.set(d, [...(harta.get(d) ?? []), new Date(r.starts_at)]);
      }
      setOraret(harta);
      setGabimLeximi(null);
    } catch (e) {
      setGabimLeximi(neShqip(e));
    }
  }, [termini]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- leximi i parë i orareve
  useEffect(() => { void ngarko(); }, [ngarko]);

  async function dergo() {
    if (!ora) return;
    if (await vepro(() => ndryshoTerminin(termini, p.fillimi, ora.toISOString()))) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      shfaqToast('Kërkesa për orën e re u dërgua');
      if (router.canGoBack()) router.back();
      else router.replace('/terminet');
      return;
    }
    // Ndoshta ora u zu ndërkohë: lexohen përsëri oraret e lira.
    setOra(null);
    void ngarko();
  }

  const oret = dita ? oraret?.get(dita.getTime()) ?? [] : [];

  return (
    <View style={styles.ekrani}>
      <ScrollView ref={lista} contentContainerStyle={styles.permbajtja}>
        <View style={styles.tani}>
          {!!p.emri && <Text style={styles.emri}>{p.emri}</Text>}
          <Text style={styles.info}>Tani: {kohaMeFjale(new Date(p.fillimi))}</Text>
        </View>
        <View style={styles.shenim}>
          <Ikona emri="info" ngjyra={n.kryesorja} madhesia={18} />
          <Text style={styles.shenimTeksti}>
            {p.konfirmuar === '1'
              ? 'Kur e dërgon, ora e tanishme lirohet dhe termini kthehet në pritje derisa salloni ta pranojë orën e re.'
              : 'Kur e dërgon, ora e tanishme lirohet. Salloni e sheh kërkesën me orën e re.'}
          </Text>
        </View>

        {!oraret && !gabimLeximi && (
          <View style={styles.ngarkimi} accessible accessibilityLabel="Duke u ngarkuar oraret">
            <Skeleton gjeresia="60%" lartesia={28} />
            <Skeleton lartesia={160} rrezja={rrezja.e_madhe} />
          </View>
        )}
        {gabimLeximi && (
          <GjendjaEGabimit titulli="Termini nuk ndryshohet tani" gabimi={gabimLeximi} onProvo={() => { setGabimLeximi(null); void ngarko(); }} />
        )}
        {oraret && !gabimLeximi && (
          <>
            <Text style={styles.titulli} accessibilityRole="header">Zgjidh ditën e re</Text>
            <ZgjedhjaEDites ditet={ditet} saTeLira={(d) => oraret.get(d.getTime())?.length ?? 0} zgjedhur={dita}
              onZgjidh={(d) => {
                setDita(d);
                setOra(null);
                // Orët dalin nën ditët: faqja zbret vetë te to.
                setTimeout(() => lista.current?.scrollToEnd({ animated: true }), 100);
              }} />
            {dita && (
              <>
                <Text style={styles.titulli} accessibilityRole="header">{emriDites(dita)}, {dataShkurt(dita)}</Text>
                {oret.length === 0 && <Text style={styles.info}>Nuk ka më orë të lira këtë ditë.</Text>}
                <ZgjedhjaEOres oret={oret} teksti={teksti} zgjedhur={ora}
                  onZgjidh={(o) => { Haptics.selectionAsync().catch(() => {}); setOra(o); }} />
              </>
            )}
          </>
        )}
      </ScrollView>
      {oraret && !gabimLeximi && (
        <SafeAreaView edges={['bottom']} style={styles.paneli}>
          {!!gabimi && <Text style={styles.gabimi} accessibilityLiveRegion="polite">{gabimi}</Text>}
          <Text style={styles.info}>{ora ? `Ora e re: ${kohaMeFjale(ora)}` : 'Zgjidh një ditë dhe një orë'}</Text>
          <Butoni teksti="Kërko orën e re" iPlote joAktiv={!ora} dukeNgarkuar={duke} onPress={() => void dergo()} />
        </SafeAreaView>
      )}
    </View>
  );
}

const useStilet = krijoStilet((n) => ({
  ekrani: { flex: 1, backgroundColor: n.sfondi },
  permbajtja: { padding: hapesira.l, paddingBottom: hapesira.xxxl },
  tani: {
    gap: hapesira.xxs,
    padding: hapesira.m,
    borderRadius: rrezja.e_madhe,
    backgroundColor: n.siperfaqja,
    borderWidth: 1,
    borderColor: n.kufiri,
  },
  emri: { ...tipografia.emriSherbimit, color: n.teksti },
  info: { ...tipografia.pershkrimi, color: n.tekstiDyte },
  shenim: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: hapesira.xs,
    marginTop: hapesira.s,
    padding: hapesira.s,
    borderRadius: rrezja.mesatare,
    backgroundColor: n.kryesorjaEButë,
  },
  shenimTeksti: { flex: 1, ...tipografia.ndihmes, color: n.teksti },
  ngarkimi: { gap: hapesira.m, marginTop: hapesira.xl },
  titulli: { ...tipografia.titulliSeksionit, color: n.teksti, marginTop: hapesira.xl },
  paneli: {
    gap: hapesira.xs,
    paddingHorizontal: hapesira.l,
    paddingVertical: hapesira.s,
    backgroundColor: n.siperfaqja,
    borderTopWidth: 1,
    borderTopColor: n.kufiri,
  },
  gabimi: { ...tipografia.gabimi, color: n.gabim },
}));
