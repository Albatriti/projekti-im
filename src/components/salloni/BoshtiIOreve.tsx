import { Pressable, ScrollView, Text, View, type GestureResponderEvent } from 'react-native';

import { oraESallonit, type Perioda, type TerminiOperacional } from '@/lib/salloni/operacionet';
import { brendaDites, kufijteEBoshtit, oraEPrekur, siMinuta, siOre, teLirat } from '@/lib/salloni/boshti';
import { ditaESallonit } from '@/lib/oraSallonit';
import { pamjaEKategorise } from '@/theme/kategorite';
import { krijoStilet, useTema } from '@/theme/Tema';
import { fontet, hapesira, rrezja, tipografia } from '@/theme/tokenat';

const PIKSEL_PER_ORE = 72;
const GJERESIA_MIN = 108;
const px = (minuta: number) => (minuta / 60) * PIKSEL_PER_ORE;
const BLLOKIMET: Record<string, string> = { block: 'Bllokuar', break: 'Pushim', holiday: 'Festë' };

/** Sa larg nga maja e vendit u prek. Telefoni jep locationY, shfletuesi offsetY. */
function prekjaY(e: GestureResponderEvent): number {
  const ngjarja = e.nativeEvent as { locationY?: number; offsetY?: number };
  return ngjarja.locationY ?? ngjarja.offsetY ?? 0;
}

/** Dita sipas orëve: një kolonë për kategori. Prekja e një vendi të lirë jep kategorinë dhe orën. */
export default function BoshtiIOreve({ dita, periudhat, terminet, tani, onTermin, onLire }: {
  dita: string;
  periudhat: Perioda[];
  terminet: TerminiOperacional[];
  tani: number;
  onTermin: (id: number) => void;
  onLire: (kategoria: number, ora: string) => void;
}) {
  const s = useStilet();
  const { tema } = useTema();
  const kufijte = kufijteEBoshtit(periudhat, terminet);
  if (!kufijte) return null;
  const { nga, deri } = kufijte;
  const oret = Array.from({ length: (deri - nga) / 60 + 1 }, (_, i) => nga + i * 60);
  const lartesia = px(deri - nga);
  const tashti = siMinuta(oraESallonit(new Date(tani).toISOString()));
  const shihetTani = dita === ditaESallonit(new Date(tani)) && tashti >= nga && tashti <= deri;

  return (
    <View style={s.karta}>
      <View style={s.boshti}>
        <View style={s.koka} />
        <View style={{ height: lartesia }}>
          {oret.map((m) => <Text key={m} style={[s.ora, { top: px(m - nga) - 8 }]}>{siOre(m)}</Text>)}
        </View>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.kolonat}>
        {periudhat.map((p) => {
          const pamja = pamjaEKategorise(p.category_name, tema);
          return (
            <View key={p.category_id} style={s.kolona}>
              <View style={s.koka}><Text style={[s.kategoria, { color: pamja.ngjyra }]} numberOfLines={2}>{p.category_name}</Text></View>
              <View style={[s.trupi, { height: lartesia }]}>
                {p.open.map(([a, b]) => {
                  const x = brendaDites(a, b);
                  return <View key={a} style={[s.hapur, { top: px(x.nga - nga), height: px(x.deri - x.nga) }]} />;
                })}
                {oret.slice(1, -1).map((m) => <View key={m} style={[s.vija, { top: px(m - nga) }]} />)}
                {p.blocked.map((b) => {
                  const fillimi = Math.max(siMinuta(b.opens), nga);
                  const fundi = Math.min(siMinuta(b.closes), deri);
                  return fundi > fillimi && (
                    <View key={`${b.kind}${b.opens}`} style={[s.bllokuar, { top: px(fillimi - nga), height: px(fundi - fillimi) }]}
                      accessible accessibilityLabel={`${BLLOKIMET[b.kind]}, ${siOre(fillimi)} deri ${siOre(fundi)}, ${p.category_name}`}>
                      <Text style={s.vogel}>{BLLOKIMET[b.kind]}</Text>
                    </View>
                  );
                })}
                {teLirat(p, tani).map((x) => (
                  <Pressable key={x.nga} accessibilityRole="button"
                    accessibilityLabel={`E lirë, ${siOre(x.nga)} deri ${siOre(x.deri)}, ${p.category_name}`}
                    accessibilityHint="Shto termin ose blloko orën"
                    style={({ pressed }) => [s.lire, { top: px(x.nga - nga), height: px(x.deri - x.nga) }, pressed && s.lireShtypur]}
                    onPress={(e) => onLire(p.category_id, siOre(oraEPrekur(x, (prekjaY(e) / PIKSEL_PER_ORE) * 60)))} />
                ))}
                {terminet.filter((t) => t.category_id === p.category_id).map((t) => {
                  const x = brendaDites(t.starts_at, t.ends_at);
                  const nePritje = t.status === 'ne_pritje';
                  return (
                    <Pressable key={t.id} onPress={() => onTermin(t.id)} accessibilityRole="button"
                      accessibilityLabel={`${t.customer_name ?? 'Pa emër'}, ${t.service_name}, ${siOre(x.nga)} deri ${siOre(x.deri)}${nePritje ? ', në pritje' : t.completed_at ? ', i kryer' : ''}`}
                      style={({ pressed }) => [s.termini, { top: px(x.nga - nga) + 1, height: Math.max(px(x.deri - x.nga) - 2, 20),
                        backgroundColor: pamja.sfondi, borderColor: pamja.ngjyra }, nePritje && s.nePritje, !!t.completed_at && s.kryer, pressed && s.shtypur]}>
                      <Text style={s.emri} numberOfLines={1}>{t.customer_name ?? 'Pa emër'}</Text>
                      {x.deri - x.nga >= 40 && <Text style={s.vogel} numberOfLines={1}>{t.service_name}</Text>}
                      {x.deri - x.nga >= 60 && <Text style={s.vogel} numberOfLines={1}>{siOre(x.nga)}{nePritje ? ' · në pritje' : ''}</Text>}
                    </Pressable>
                  );
                })}
                {shihetTani && <View pointerEvents="none" style={[s.tani, { top: px(tashti - nga) }]} />}
              </View>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const useStilet = krijoStilet((n) => ({
  karta: { flexDirection: 'row', padding: hapesira.s, borderRadius: rrezja.shume_e_madhe, backgroundColor: n.siperfaqja,
    borderWidth: 1, borderColor: n.kufiri },
  boshti: { width: 44 },
  koka: { height: 40, justifyContent: 'center', alignItems: 'center', marginBottom: hapesira.xs },
  ora: { position: 'absolute', left: 0, ...tipografia.etiketa, lineHeight: 16, color: n.tekstiDyte },
  kolonat: { flexGrow: 1, gap: 6, paddingBottom: hapesira.xs },
  kolona: { flex: 1, minWidth: GJERESIA_MIN },
  kategoria: { fontFamily: fontet.gjysmeITrashe, fontSize: 13, lineHeight: 17, textAlign: 'center' },
  // Jashtë orarit mbetet ngjyra e sfondit; orët e hapura janë më të çelëta.
  trupi: { borderRadius: rrezja.mesatare, backgroundColor: n.sfondi, overflow: 'hidden' },
  hapur: { position: 'absolute', left: 0, right: 0, backgroundColor: n.siperfaqja },
  vija: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: n.kufiri },
  lire: { position: 'absolute', left: 0, right: 0 },
  lireShtypur: { backgroundColor: n.kryesorjaEButë },
  bllokuar: { position: 'absolute', left: 0, right: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: n.kufiri, opacity: 0.8 },
  termini: { position: 'absolute', left: 2, right: 2, paddingHorizontal: 6, paddingVertical: 3, borderRadius: rrezja.mesatare - 4,
    borderLeftWidth: 3, overflow: 'hidden' },
  nePritje: { borderWidth: 1.5, borderLeftWidth: 3, borderStyle: 'dashed' },
  kryer: { opacity: 0.6 },
  shtypur: { opacity: 0.7 },
  emri: { fontFamily: fontet.gjysmeITrashe, fontSize: 12, lineHeight: 16, color: n.teksti },
  vogel: { fontFamily: fontet.mesatar, fontSize: 11, lineHeight: 15, color: n.teksti },
  tani: { position: 'absolute', left: 0, right: 0, height: 2, backgroundColor: n.gabim },
}));
