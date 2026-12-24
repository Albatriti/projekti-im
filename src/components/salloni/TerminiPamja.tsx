import { Pressable, Text, View } from 'react-native';

import { pamjaEStatusit } from '@/components/terminet/statusi';
import { dataShkurt, emriDites, kohezgjatja } from '@/lib/koha';
import { ditaESallonit, oraESallonit } from '@/lib/oraSallonit';
import type { TerminiISallonit } from '@/lib/salloni/terminet';
import { krijoStilet, useTema } from '@/theme/Tema';
import { hapesira, prekjaMin, rrezja, tipografia } from '@/theme/tokenat';

function dita(instant: string) {
  const d = new Date(ditaESallonit(new Date(instant)) + 'T12:00:00');
  return `${emriDites(d)}, ${dataShkurt(d)} ${d.getFullYear()}`;
}

export default function TerminiPamja({ termini, kategoria, onPress, shfaqKrijimin, completed }: {
  termini: TerminiISallonit;
  kategoria?: string;
  onPress?: () => void;
  shfaqKrijimin?: boolean;
  completed?: boolean;
}) {
  const stilet = useStilet();
  const statusi = pamjaEStatusit(termini.status, useTema().tema.ngjyrat);
  const minuta = Math.round((Date.parse(termini.ends_at) - Date.parse(termini.starts_at)) / 60_000);
  const fillimi = oraESallonit(termini.starts_at);
  const fundi = oraESallonit(termini.ends_at);
  const ditaFillimit = dita(termini.starts_at);
  const ditaFundit = dita(termini.ends_at);
  const orari = ditaFillimit === ditaFundit ? `${fillimi}–${fundi}` : `${fillimi} – ${ditaFundit}, ${fundi}`;
  const permbajtja = (
    <>
      <View style={stilet.rreshti}>
        <Text style={stilet.kategoria}>{kategoria ?? `Kategoria ${termini.category_id}`}</Text>
        <Text style={[stilet.statusi, { color: statusi.ngjyra, backgroundColor: statusi.sfondi }]}>
          {completed ? 'Përfunduar' : statusi.teksti}
        </Text>
      </View>
      <Text style={stilet.sherbimi}>{termini.service_name}</Text>
      <Text style={stilet.orari}>{termini.customer_name ?? 'Emri nuk është shënuar'}</Text>
      {shfaqKrijimin && <Text style={stilet.kategoria}>Krijuar më {dita(termini.created_at)}, {oraESallonit(termini.created_at)}</Text>}
      <Text style={stilet.orari}>{ditaFillimit} · {orari}</Text>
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
