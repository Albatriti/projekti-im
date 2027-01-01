import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';

import { Ikona, type EmriIkones } from '@/components/Ikona';
import Butoni from '@/components/ui/Butoni';
import GjendjaBosh from '@/components/ui/GjendjaBosh';
import GjendjaEGabimit from '@/components/ui/GjendjaEGabimit';
import { Skeleton } from '@/components/ui/Skeleton';
import { MADHESIA_E_FAQES_SE_NJOFTIMEVE, merrNjoftimet, shenoNjoftimet, type Njoftimi } from '@/data/njoftimet';
import { ditaMeFjale } from '@/lib/salloni/datat';
import { ditaESallonit, oraESallonit, useLeximSalloni } from '@/lib/salloni/operacionet';
import { useSesioni } from '@/lib/sesioni';
import { useVeprim } from '@/lib/useVeprim';
import { krijoStilet, useTema } from '@/theme/Tema';
import { fontet, hapesira, prekjaMin, rrezja, tipografia, type Ngjyrat } from '@/theme/tokenat';

type Pamja = { teksti: string; ikona: EmriIkones; ngjyra: keyof Ngjyrat; sfondi: keyof Ngjyrat };
const PAMJA: Record<string, Pamja> = {
  confirmed: { teksti: 'Termini u konfirmua', ikona: 'ok', ngjyra: 'sukses', sfondi: 'suksesSfondi' },
  rejected: { teksti: 'Termini nuk u pranua', ikona: 'x', ngjyra: 'gabim', sfondi: 'gabimSfondi' },
  cancelled: { teksti: 'Termini u anulua', ikona: 'x', ngjyra: 'neutral', sfondi: 'neutralSfondi' },
  completed: { teksti: 'Termini përfundoi', ikona: 'shkendija', ngjyra: 'kryesorja', sfondi: 'kryesorjaEButë' },
  slot_free: { teksti: 'U lirua një orë', ikona: 'ora', ngjyra: 'sukses', sfondi: 'suksesSfondi' },
  rescheduled: { teksti: 'Termini u zhvendos', ikona: 'kalendari', ngjyra: 'pritje', sfondi: 'pritjeSfondi' },
};
const TJETER: Pamja = { teksti: 'Njoftim', ikona: 'zilja', ngjyra: 'kryesorja', sfondi: 'kryesorjaEButë' };

// Koha e bën çdo prekje të re: i njëjti termin hapet edhe herën e dytë.
function hapTerminin(x: Njoftimi) {
  router.navigate({
    pathname: '/terminet',
    params: { termini: String(x.appointment_id), njoftimi: `${x.id}-${Date.now()}` },
  });
}

export default function Njoftimet() {
  const id = useSesioni().perdoruesi?.id;
  return id ? <Lista key={id} id={id} /> : null;
}

// Prekja e një njoftimi e shënon si të lexuar dhe hap terminin.
function Lista({ id }: { id: string }) {
  const styles = useStilet();
  const n = useTema().tema.ngjyrat;
  const [pas, setPas] = useState<number | null>(null);
  const lexo = useCallback((signal: AbortSignal) => merrNjoftimet({ id, audience: 'customer' }, pas, signal), [id, pas]);
  const { data, duke, gabim, rifresko } = useLeximSalloni(lexo, true);
  const { duke: dukeRuajtur, gabimi, vepro } = useVeprim();
  // Nëse klientja largohet derisa shënohet si i lexuar, termini nuk hapet mbi ekranin e ri.
  const fokusuar = useRef(false);
  useFocusEffect(useCallback(() => {
    fokusuar.current = true;
    return () => { fokusuar.current = false; };
  }, []));

  const sheno = (njoftimi?: number) => vepro(() => shenoNjoftimet({ id, audience: 'customer' }, njoftimi));
  async function hap(x: Njoftimi) {
    if (!x.read_at && !await sheno(x.id)) return;
    if (x.appointment_id !== null && fokusuar.current) {
      hapTerminin(x);
    } else if (x.kind === 'slot_free' && fokusuar.current) router.push('/pritja');
    else await rifresko();
  }

  return (
    <ScrollView
      style={styles.ekrani}
      contentContainerStyle={styles.permbajtja}
      refreshControl={<RefreshControl refreshing={duke && !!data} tintColor={n.kryesorja} colors={[n.kryesorja]}
        progressBackgroundColor={n.siperfaqja} onRefresh={() => void rifresko()} />}
    >
      {!data && duke && (
        <View style={styles.ngarkimi} accessible accessibilityLabel="Duke u ngarkuar">
          {[0, 1, 2].map((i) => <Skeleton key={i} lartesia={76} rrezja={rrezja.shume_e_madhe} />)}
        </View>
      )}
      {gabim && (
        <GjendjaEGabimit titulli="Nuk u ngarkuan njoftimet" gabimi="Kontrollo internetin dhe provo sërish."
          onProvo={() => void rifresko()} />
      )}
      {!!data?.palexuar && (
        <View style={styles.koka}>
          <Text style={styles.palexuar}>{data.palexuar} pa lexuar</Text>
          <Pressable onPress={() => void sheno().then((ok) => { if (ok) void rifresko(); })} disabled={dukeRuajtur}
            style={styles.lexoji} accessibilityRole="button">
            <Text style={styles.lexojiTeksti}>Shëno si të lexuara</Text>
          </Pressable>
        </View>
      )}
      {!!gabimi && <Text style={styles.gabimi}>{gabimi}</Text>}
      {!!data?.lista.length && (
        <View style={styles.karta}>
          {data.lista.map((x, i) => {
            const p = PAMJA[x.kind] ?? TJETER;
            const koha = `${ditaMeFjale(ditaESallonit(new Date(x.created_at)))} · ${oraESallonit(x.created_at)}`;
            return (
              <Pressable
                key={x.id}
                onPress={() => void hap(x)}
                disabled={dukeRuajtur}
                style={({ pressed }) => [styles.rreshti, i > 0 && styles.vija, pressed && styles.shtypur]}
                accessibilityRole="button"
                accessibilityLabel={`${p.teksti}, ${x.note ? `${x.note}, ` : ''}${koha}${x.read_at ? '' : ', pa lexuar'}`}
                accessibilityHint={x.appointment_id !== null ? 'Hap terminin' : x.kind === 'slot_free' ? 'Hap listën e pritjes' : undefined}
              >
                <View style={[styles.ikona, { backgroundColor: n[p.sfondi] }]}>
                  <Ikona emri={p.ikona} ngjyra={n[p.ngjyra]} madhesia={18} />
                </View>
                <View style={styles.mesi}>
                  <Text style={[styles.titulli, !x.read_at && styles.titulliIRi]}>{p.teksti}</Text>
                  {!!x.note && <Text style={styles.koha}>{x.note}</Text>}
                  <Text style={styles.koha}>{koha}</Text>
                </View>
                {!x.read_at && <View style={styles.pika} />}
                {(x.appointment_id !== null || x.kind === 'slot_free') && <Ikona emri="djathtas" ngjyra={n.tekstiZbehte} madhesia={18} />}
              </Pressable>
            );
          })}
        </View>
      )}
      {data?.lista.length === 0 && pas === null && (
        <GjendjaBosh ikona="zilja" titulli="Asnjë njoftim ende"
          teksti="Këtu e sheh kur salloni e pranon ose e ndryshon terminin, dhe kur lirohet një orë që pret." />
      )}
      {pas !== null && <Butoni teksti="Faqja e parë" varianti="tekst" onPress={() => setPas(null)} />}
      {data?.lista.length === MADHESIA_E_FAQES_SE_NJOFTIMEVE && (
        <Butoni teksti="Më të vjetrat" varianti="dytesor" onPress={() => setPas(data.lista.at(-1)?.id ?? null)} />
      )}
    </ScrollView>
  );
}

const useStilet = krijoStilet((n) => ({
  ekrani: { flex: 1, backgroundColor: n.sfondi },
  permbajtja: { padding: hapesira.l, paddingBottom: hapesira.xxxl, gap: hapesira.s },
  ngarkimi: { gap: hapesira.s },
  koka: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  palexuar: { ...tipografia.pershkrimi, color: n.tekstiDyte },
  lexoji: { minHeight: prekjaMin, justifyContent: 'center' },
  lexojiTeksti: { ...tipografia.pershkrimi, fontFamily: fontet.gjysmeITrashe, color: n.kryesorja },
  gabimi: { ...tipografia.gabimi, color: n.gabim },
  karta: {
    borderRadius: rrezja.shume_e_madhe,
    backgroundColor: n.siperfaqja,
    borderWidth: 1,
    borderColor: n.kufiri,
    overflow: 'hidden',
  },
  rreshti: { flexDirection: 'row', alignItems: 'center', gap: hapesira.s, padding: hapesira.m },
  vija: { borderTopWidth: 1, borderTopColor: n.kufiri },
  shtypur: { opacity: 0.6 },
  ikona: { width: 44, height: 44, borderRadius: rrezja.mesatare, alignItems: 'center', justifyContent: 'center' },
  mesi: { flex: 1, gap: hapesira.xxs },
  titulli: { ...tipografia.teksti, color: n.teksti },
  titulliIRi: { fontFamily: fontet.iTrashe },
  koha: { ...tipografia.ndihmes, color: n.tekstiDyte },
  pika: { width: 8, height: 8, borderRadius: 4, backgroundColor: n.kryesorja },
}));
