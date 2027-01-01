import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Ikona, type EmriIkones } from '@/components/Ikona';
import Faqja from '@/components/salloni/KornizaSallonit';
import { Bosh, ListaNeKarte, Mesazhi } from '@/components/salloni/Pjeset';
import Butoni from '@/components/ui/Butoni';
import { MADHESIA_E_FAQES_SE_NJOFTIMEVE, merrNjoftimet, shenoNjoftimet, type Njoftimi } from '@/data/njoftimet';
import { ditaMeFjale } from '@/lib/salloni/datat';
import { ditaESallonit, oraESallonit, useLeximSalloni } from '@/lib/salloni/operacionet';
import { useRuaj } from '@/lib/salloni/useRuaj';
import { useSesioni } from '@/lib/sesioni';
import { krijoStilet, useTema } from '@/theme/Tema';
import { fontet, hapesira, tipografia } from '@/theme/tokenat';

const NDRYSHIMI = { teksti: 'Klientja kërkon orë tjetër', ikona: 'pritje' as EmriIkones };
const PAMJA: Record<string, { teksti: string; ikona: EmriIkones }> = {
  request: { teksti: 'Kërkesë e re për termin', ikona: 'pritje' },
  confirmed: { teksti: 'Termini u pranua', ikona: 'ok' },
  rejected: { teksti: 'Termini u refuzua', ikona: 'x' },
  cancelled: { teksti: 'Termini u anulua', ikona: 'x' },
  completed: { teksti: 'Termini u krye', ikona: 'ok' },
  schedule: { teksti: 'Orari i sallonit ndryshoi', ikona: 'ora' },
  removed: { teksti: 'Klientja fshiu llogarinë, ora u lirua', ikona: 'kalendari' },
  rescheduled: { teksti: 'Termini u zhvendos', ikona: 'kalendari' },
};

export default function NjoftimetEPronarit() {
  const id = useSesioni().perdoruesi?.id;
  return id ? <Lista key={id} id={id} /> : null;
}

function Lista({ id }: { id: string }) {
  const s = useStilet();
  const n = useTema().tema.ngjyrat;
  const [pas, setPas] = useState<number | null>(null);
  const lexo = useCallback((signal: AbortSignal) => merrNjoftimet({ id, audience: 'owner' }, pas, signal), [id, pas]);
  const { data, duke, gabim, rifresko } = useLeximSalloni(lexo, true);
  const { duke: dukeRuajtur, mesazhi, ruaj } = useRuaj();
  // Nëse përdoruesi largohet derisa shënohet si i lexuar, termini nuk hapet mbi ekranin e ri.
  const fokusuar = useRef(false);
  useFocusEffect(useCallback(() => {
    fokusuar.current = true;
    return () => { fokusuar.current = false; };
  }, []));

  const sheno = (njoftimi?: number) => ruaj(async () => { await shenoNjoftimet({ id, audience: 'owner' }, njoftimi); }, '');
  async function hap(x: Njoftimi) {
    if (!x.read_at && !await sheno(x.id)) return;
    if (x.appointment_id && fokusuar.current) router.push({ pathname: '/salloni/termini/[id]', params: { id: String(x.appointment_id) } });
    else await rifresko();
  }

  return (
    <Faqja title="Njoftimet" nentitulli={data && (data.palexuar ? `${data.palexuar} pa lexuar` : 'Të gjitha të lexuara')} mbrapa="/salloni/me-shume"
      duke={duke} gabim={gabim} skelet={!data} rifresko={() => void rifresko()}>
      {!!data?.palexuar && <Butoni teksti="Shëno të gjitha si të lexuara" ikona="ok" varianti="dytesor" iPlote dukeNgarkuar={dukeRuajtur}
        onPress={() => void sheno().then((ok) => { if (ok) void rifresko(); })} />}
      {!!mesazhi && <Mesazhi gabim>{mesazhi}</Mesazhi>}
      {!!data?.lista.length && <ListaNeKarte>
        {data.lista.map((x) => {
          // Zhvendosja me shënim vjen nga klientja dhe pret vendimin e sallonit.
          const p = x.kind === 'rescheduled' && x.note ? NDRYSHIMI : PAMJA[x.kind] ?? { teksti: 'Njoftim', ikona: 'zilja' as const };
          const kur = `${ditaMeFjale(ditaESallonit(new Date(x.created_at)))} · ${oraESallonit(x.created_at)}`;
          return (
            <Pressable key={x.id} disabled={dukeRuajtur} onPress={() => void hap(x)} accessibilityRole="button"
              accessibilityLabel={`${p.teksti}, ${x.note ? `${x.note}, ` : ''}${kur}${x.read_at ? '' : ', pa lexuar'}`} style={({ pressed }) => [s.rreshti, pressed && s.shtypur]}>
              <View style={s.kuti}><Ikona emri={p.ikona} ngjyra={n.kryesorja} madhesia={20} /></View>
              <View style={s.mesi}>
                <Text style={x.read_at ? s.lexuar : s.palexuar}>{p.teksti}</Text>
                {!!x.note && <Text style={s.koha}>{x.note}</Text>}
                <Text style={s.koha}>{kur}</Text>
              </View>
              {!x.read_at && <View style={s.pika} />}
            </Pressable>
          );
        })}
      </ListaNeKarte>}
      {data?.lista.length === 0 && <Bosh ikona="zilja" titulli="Asnjë njoftim" teksti="Kërkesat e reja dhe anulimet shfaqen këtu." />}
      {data?.lista.length === MADHESIA_E_FAQES_SE_NJOFTIMEVE && <Butoni teksti="Më të vjetrat" varianti="dytesor" iPlote onPress={() => setPas(data.lista.at(-1)?.id ?? null)} />}
      {pas !== null && <Butoni teksti="Kthehu te më të rejat" varianti="tekst" onPress={() => setPas(null)} />}
    </Faqja>
  );
}

const useStilet = krijoStilet((n) => ({
  rreshti: { flexDirection: 'row', alignItems: 'center', gap: hapesira.s, paddingVertical: hapesira.s },
  shtypur: { opacity: 0.6 },
  kuti: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: n.kryesorjaEButë },
  mesi: { flex: 1, gap: 2 },
  palexuar: { ...tipografia.emriSherbimit, color: n.teksti },
  lexuar: { ...tipografia.emriSherbimit, fontFamily: fontet.normal, color: n.tekstiDyte },
  koha: { ...tipografia.pershkrimi, color: n.tekstiDyte },
  pika: { width: 10, height: 10, borderRadius: 5, backgroundColor: n.kryesorja },
}));
