import { Text, View } from 'react-native';

import type { Vleresimet, VleresimiPublik } from '@/data/vleresimet';
import { ditaMeFjale } from '@/lib/salloni/datat';
import { krijoStilet } from '@/theme/Tema';
import { hapesira, rrezja, tipografia } from '@/theme/tokenat';

import { Yjet } from './Yjet';

export const saVleresime = (n: number) => (n === 1 ? '1 vlerësim' : `${n} vlerësime`);
export const mesatarjaMeFjale = (m: number) => m.toFixed(1).replace('.', ',');

/** Mesataja dhe numri. Shfaqet vetëm kur ka të paktën një vlerësim. */
export function Mesatarja({ v }: { v: Vleresimet }) {
  const styles = useStilet();
  if (!v.count || v.average === null) return null;
  return (
    <View style={styles.mesatarja}>
      <Text style={styles.numri}>{mesatarjaMeFjale(Number(v.average))}</Text>
      <View style={styles.mesatarjaMesi}>
        <Yjet sa={Number(v.average)} />
        <Text style={styles.info}>{saVleresime(v.count)} nga kliente që e kryen terminin</Text>
      </View>
    </View>
  );
}

export function KartaVleresimit({ v, meSherbimin = true }: { v: VleresimiPublik; meSherbimin?: boolean }) {
  const styles = useStilet();
  return (
    <View style={styles.karta}>
      <View style={styles.koka}>
        <Text style={styles.emri}>{v.customer_name ?? 'Klientja'}</Text>
        <Yjet sa={v.stars} />
      </View>
      {!!v.comment && <Text style={styles.komenti}>{v.comment}</Text>}
      <Text style={styles.info}>{[meSherbimin && v.service_name, ditaMeFjale(v.day)].filter(Boolean).join(' · ')}</Text>
    </View>
  );
}

const useStilet = krijoStilet((n) => ({
  mesatarja: { flexDirection: 'row', alignItems: 'center', gap: hapesira.m, marginBottom: hapesira.s },
  mesatarjaMesi: { flex: 1, gap: hapesira.xxs },
  numri: { ...tipografia.hero, color: n.teksti },
  karta: {
    gap: hapesira.xs,
    padding: hapesira.m,
    marginBottom: hapesira.s,
    borderRadius: rrezja.shume_e_madhe,
    backgroundColor: n.siperfaqja,
    borderWidth: 1,
    borderColor: n.kufiri,
  },
  koka: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: hapesira.s },
  emri: { flex: 1, ...tipografia.emriSherbimit, color: n.teksti },
  komenti: { ...tipografia.teksti, color: n.teksti },
  info: { ...tipografia.ndihmes, color: n.tekstiDyte },
}));
