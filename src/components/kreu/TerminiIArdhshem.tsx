import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { Ikona } from '@/components/Ikona';
import type { Termini } from '@/data/api';
import { dataShkurt, emriDites, kohezgjatja, ora } from '@/lib/koha';
import { pamjaEKategorise } from '@/theme/kategorite';
import { krijoStilet, useTema } from '@/theme/Tema';
import { fontet, hapesira, rrezja, tipografia } from '@/theme/tokenat';

// Termini më i afërt i klientes, në Kreu. Shfaqet vetëm kur ekziston (asnjë kartë bosh).
export default function TerminiIArdhshem({ t }: { t: Termini }) {
  const styles = useStilet();
  const { tema } = useTema();
  const n = tema.ngjyrat;
  const fillimi = new Date(t.starts_at);
  const fundi = new Date(t.ends_at);
  const minuta = Math.round((fundi.getTime() - fillimi.getTime()) / 60_000);
  const pamja = pamjaEKategorise(t.services?.categories?.name, tema);
  const konfirmuar = t.status === 'konfirmuar';

  return (
    <Pressable
      onPress={() => router.navigate('/terminet')}
      style={({ pressed }) => [styles.karta, pressed && styles.shtypur]}
      accessibilityRole="button"
      accessibilityLabel={`Termini i ardhshëm: ${t.services?.name ?? 'shërbim'}, ${emriDites(fillimi)} ${dataShkurt(fillimi)} në ${ora(fillimi)}, ${konfirmuar ? 'i konfirmuar' : 'në pritje'}`}
    >
      <View style={styles.data}>
        <Text style={styles.dita}>{emriDites(fillimi).replace('E ', '').slice(0, 3)}</Text>
        <Text style={styles.numri}>{fillimi.getDate()}</Text>
      </View>
      <View style={styles.mesi}>
        <Text style={styles.emri} numberOfLines={1}>
          {t.services?.name ?? 'Shërbim'}
        </Text>
        <Text style={styles.koha}>
          {ora(fillimi)} – {ora(fundi)} · {kohezgjatja(minuta)}
        </Text>
        <View style={[styles.statusi, { backgroundColor: konfirmuar ? n.suksesSfondi : n.pritjeSfondi }]}>
          <Ikona emri={konfirmuar ? 'ok' : 'pritje'} ngjyra={konfirmuar ? n.sukses : n.pritje} madhesia={14} />
          <Text style={[styles.statusiTeksti, { color: konfirmuar ? n.sukses : n.pritje }]}>
            {konfirmuar ? 'I konfirmuar' : 'Në pritje'}
          </Text>
        </View>
      </View>
      <View style={[styles.ikona, { backgroundColor: pamja.sfondi }]}>
        <Ikona emri={pamja.ikona} ngjyra={pamja.ngjyra} madhesia={18} />
      </View>
    </Pressable>
  );
}

const useStilet = krijoStilet((n) => ({
  karta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: hapesira.m,
    padding: hapesira.m,
    borderRadius: rrezja.shume_e_madhe,
    backgroundColor: n.siperfaqja,
    borderWidth: 1,
    borderColor: n.kufiri,
  },
  shtypur: { opacity: 0.75 },
  data: {
    width: 56,
    paddingVertical: hapesira.xs,
    borderRadius: rrezja.e_madhe,
    backgroundColor: n.kryesorjaEButë,
    alignItems: 'center',
  },
  dita: { ...tipografia.etiketa, color: n.kryesorja, textTransform: 'uppercase' },
  numri: { fontFamily: fontet.serif, fontSize: 26, lineHeight: 30, color: n.teksti },
  mesi: { flex: 1, gap: hapesira.xxs },
  emri: { ...tipografia.emriSherbimit, color: n.teksti },
  koha: { ...tipografia.pershkrimi, color: n.tekstiDyte },
  statusi: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: hapesira.xxs,
    paddingHorizontal: hapesira.xs,
    paddingVertical: hapesira.xxs,
    borderRadius: rrezja.plote,
    marginTop: hapesira.xxs,
  },
  statusiTeksti: { ...tipografia.statusi },
  ikona: { width: 44, height: 44, borderRadius: rrezja.mesatare, alignItems: 'center', justifyContent: 'center' },
}));
