import { Pressable, Text, View } from 'react-native';

import { Ikona } from '@/components/Ikona';
import type { Termini } from '@/data/api';
import { cmimiTerminit } from '@/lib/cmimiTerminit';
import { ditaShkurt, ora } from '@/lib/koha';
import { pamjaEKategorise } from '@/theme/kategorite';
import { krijoStilet, useTema } from '@/theme/Tema';
import { fontet, hapesira, rrezja, tipografia } from '@/theme/tokenat';

import { pamjaETerminit } from './statusi';

const MUAJT = ['jan', 'shk', 'mar', 'pri', 'maj', 'qer', 'kor', 'gus', 'sht', 'tet', 'nën', 'dhj'];

// Karta e një termini: data majtas, shërbimi dhe ora në mes, statusi poshtë. Shtypja hap detajet.
export default function KartaTerminit({ t, tani, onPress }: { t: Termini; tani: number; onPress: () => void }) {
  const styles = useStilet();
  const { tema } = useTema();
  const n = tema.ngjyrat;
  const fillimi = new Date(t.starts_at);
  const fundi = new Date(t.ends_at);
  const s = pamjaETerminit(t, n, tani);
  const pamja = pamjaEKategorise(t.services?.categories?.name, tema);
  const cmimi = cmimiTerminit(t.booked_price, t.services?.price);
  const iZbehte = t.status === 'anuluar' || t.status === 'refuzuar';

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.karta, iZbehte && styles.zbehte, pressed && styles.shtypur]}
      accessibilityRole="button"
      accessibilityLabel={`${t.services?.name ?? 'Shërbim'}, ${fillimi.getDate()} ${MUAJT[fillimi.getMonth()]} në ${ora(fillimi)}, ${s.teksti}`}
      accessibilityHint="Hap detajet e terminit"
    >
      <View style={[styles.data, { backgroundColor: pamja.sfondi }]}>
        <Text style={[styles.dita, { color: pamja.ngjyra }]}>{ditaShkurt(fillimi)}</Text>
        <Text style={styles.numri}>{fillimi.getDate()}</Text>
        <Text style={[styles.muaji, { color: pamja.ngjyra }]}>{MUAJT[fillimi.getMonth()]}</Text>
      </View>
      <View style={styles.mesi}>
        <Text style={styles.emri} numberOfLines={1}>
          {t.services?.name ?? 'Shërbim'}
        </Text>
        <View style={styles.kohaRreshti}>
          <Ikona emri="ora" ngjyra={n.tekstiDyte} madhesia={14} />
          <Text style={styles.koha}>
            {ora(fillimi)} – {ora(fundi)}
          </Text>
        </View>
        <Text style={styles.koha}>{cmimi.etiketa}{cmimi.vlera && ` · ${cmimi.vlera}`}</Text>
        <View style={[styles.statusi, { backgroundColor: s.sfondi }]}>
          <Ikona emri={s.ikona} ngjyra={s.ngjyra} madhesia={14} />
          <Text style={[styles.statusiTeksti, { color: s.ngjyra }]}>{s.teksti}</Text>
        </View>
      </View>
      <Ikona emri="djathtas" ngjyra={n.tekstiZbehte} madhesia={18} />
    </Pressable>
  );
}

const useStilet = krijoStilet((n) => ({
  karta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: hapesira.m,
    padding: hapesira.s,
    paddingRight: hapesira.m,
    marginBottom: hapesira.s,
    borderRadius: rrezja.shume_e_madhe,
    backgroundColor: n.siperfaqja,
    borderWidth: 1,
    borderColor: n.kufiri,
  },
  // Jo tejdukshmëri: teksti duhet të lexohet edhe te terminet e mbyllura
  zbehte: { backgroundColor: n.sfondi },
  shtypur: { opacity: 0.75 },
  data: { width: 60, paddingVertical: hapesira.xs, borderRadius: rrezja.e_madhe, alignItems: 'center' },
  dita: { ...tipografia.etiketa, textTransform: 'uppercase' },
  numri: { fontFamily: fontet.serif, fontSize: 26, lineHeight: 30, color: n.teksti },
  muaji: { ...tipografia.etiketa },
  mesi: { flex: 1, gap: hapesira.xxs },
  emri: { ...tipografia.emriSherbimit, color: n.teksti },
  kohaRreshti: { flexDirection: 'row', alignItems: 'center', gap: hapesira.xxs },
  koha: { ...tipografia.pershkrimi, color: n.tekstiDyte },
  statusi: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: hapesira.xxs,
    paddingHorizontal: hapesira.xs,
    paddingVertical: hapesira.xxs,
    borderRadius: rrezja.plote,
  },
  statusiTeksti: { ...tipografia.statusi },
}));
