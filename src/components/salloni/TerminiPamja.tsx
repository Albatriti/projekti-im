import { Pressable, Text, View } from 'react-native';

import { pamjaEStatusit } from '@/components/terminet/statusi';
import { dataShkurt, emriDites, kohezgjatja, ora } from '@/lib/koha';
import type { TerminiISallonit } from '@/lib/salloni/terminet';
import { krijoStilet, useTema } from '@/theme/Tema';
import { hapesira, prekjaMin, rrezja, tipografia } from '@/theme/tokenat';

export default function TerminiPamja({ termini, kategoria, onPress, shfaqKrijimin }: {
  termini: TerminiISallonit;
  kategoria?: string;
  onPress?: () => void;
  shfaqKrijimin?: boolean;
}) {
  const stilet = useStilet();
  const statusi = pamjaEStatusit(termini.status, useTema().tema.ngjyrat);
  const fillimi = new Date(termini.starts_at);
  const fundi = new Date(termini.ends_at);
  const krijimi = new Date(termini.created_at);
  const minuta = Math.round((fundi.getTime() - fillimi.getTime()) / 60_000);
  const dita = (d: Date) => `${emriDites(d)}, ${dataShkurt(d)} ${d.getFullYear()}`;
  const orari = fillimi.toDateString() === fundi.toDateString()
    ? `${ora(fillimi)}–${ora(fundi)}`
    : `${ora(fillimi)} – ${dita(fundi)}, ${ora(fundi)}`;
  const permbajtja = (
    <>
      <View style={stilet.rreshti}>
        <Text style={stilet.kategoria}>{kategoria ?? `Kategoria ${termini.category_id}`}</Text>
        <Text style={[stilet.statusi, { color: statusi.ngjyra, backgroundColor: statusi.sfondi }]}>
          {statusi.teksti}
        </Text>
      </View>
      <Text style={stilet.sherbimi}>{termini.service_name}</Text>
      <Text style={stilet.orari}>{termini.customer_name ?? 'Emri nuk është shënuar'}</Text>
      {shfaqKrijimin && <Text style={stilet.kategoria}>Krijuar më {dita(krijimi)}, {ora(krijimi)}</Text>}
      <Text style={stilet.orari}>{dita(fillimi)} · {orari}</Text>
      <Text style={stilet.kategoria}>{kohezgjatja(minuta)}</Text>
    </>
  );
  return onPress
    ? <Pressable style={stilet.karta} accessibilityRole="button" onPress={onPress}>{permbajtja}</Pressable>
    : <View style={stilet.karta}>{permbajtja}</View>;
}

const useStilet = krijoStilet((n) => ({
  karta: { minHeight: prekjaMin, padding: hapesira.m, gap: hapesira.xs, borderRadius: rrezja.mesatare,
    backgroundColor: n.siperfaqja, borderWidth: 1, borderColor: n.kufiri },
  rreshti: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: hapesira.xs },
  sherbimi: { ...tipografia.emriSherbimit, color: n.teksti },
  orari: { ...tipografia.teksti, color: n.teksti },
  kategoria: { ...tipografia.pershkrimi, color: n.tekstiDyte },
  statusi: { ...tipografia.statusi, paddingHorizontal: hapesira.s, paddingVertical: hapesira.xs, borderRadius: rrezja.mesatare },
}));
