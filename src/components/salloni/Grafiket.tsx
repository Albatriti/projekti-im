// Grafikët e statistikave: një ngjyrë e vetme, sepse krahasohet vetëm sasia.
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { krijoStilet } from '@/theme/Tema';
import { fontet, hapesira, rrezja, tipografia } from '@/theme/tokenat';

export type Pika = { celesi: string; etiketa: string; ePlote: string; vlera: number };
const LARTESIA = 120;

/** Shtylla sipas kohës. Prekja e një shtylle tregon vlerën e saj lart; pa prekje shihet më e larta. */
export function Shtyllat({ pikat, njesia }: { pikat: Pika[]; njesia: (n: number) => string }) {
  const s = useStilet();
  const [zgjedhur, setZgjedhur] = useState<string>();
  const max = Math.max(...pikat.map((p) => p.vlera), 1);
  const aktive = pikat.find((p) => p.celesi === zgjedhur) ?? pikat.reduce((a, b) => (b.vlera > a.vlera ? b : a));
  const mesi = Math.floor((pikat.length - 1) / 2);
  return (
    <View style={s.karta}>
      <View accessibilityLiveRegion="polite">
        <Text style={s.vleraMadhe}>{njesia(aktive.vlera)}</Text>
        <Text style={s.vogel}>{aktive.ePlote}{zgjedhur ? '' : ' · më e larta'}</Text>
      </View>
      <View style={s.shtyllat}>
        {pikat.map((p) => (
          <Pressable key={p.celesi} style={s.shtylla} onPress={() => setZgjedhur(p.celesi === zgjedhur ? undefined : p.celesi)}
            accessibilityRole="button" accessibilityLabel={`${p.ePlote}, ${njesia(p.vlera)}`} accessibilityState={{ selected: p === aktive }}>
            <View style={[s.mbushja, { height: p.vlera ? Math.max(4, (p.vlera / max) * LARTESIA) : 0 }, p !== aktive && s.eZbehte]} />
          </Pressable>
        ))}
      </View>
      <View style={s.boshti}>
        {[...new Set([0, mesi, pikat.length - 1])].map((i) => <Text key={i} style={s.vogel}>{pikat[i].etiketa}</Text>)}
      </View>
    </View>
  );
}

/** Shirita horizontalë me emër dhe vlerë. `nga`: e plota e secilit (p.sh. orët e hapura); pa të, krahasohen me më të madhin. */
export function Shiritat({ rreshtat }: { rreshtat: { emri: string; vlera: number; teksti?: string; nga?: number }[] }) {
  const s = useStilet();
  const max = Math.max(...rreshtat.map((r) => r.vlera), 1);
  return (
    <View style={s.karta}>
      {rreshtat.map((r) => (
        <View key={r.emri} style={s.rreshti} accessible accessibilityLabel={`${r.emri}, ${r.teksti ?? r.vlera}`}>
          <View style={s.rreshtiKoka}>
            <Text style={s.emri} numberOfLines={1}>{r.emri}</Text>
            <Text style={s.vlera}>{r.teksti ?? r.vlera}</Text>
          </View>
          <View style={s.binari}>
            <View style={[s.shiriti, { width: `${Math.min(100, (r.vlera / (r.nga || max)) * 100)}%` }]} />
          </View>
        </View>
      ))}
    </View>
  );
}

const useStilet = krijoStilet((n) => ({
  karta: { padding: hapesira.m, gap: hapesira.s, borderRadius: rrezja.shume_e_madhe, backgroundColor: n.siperfaqja, borderWidth: 1, borderColor: n.kufiri },
  vleraMadhe: { ...tipografia.emriSherbimit, color: n.teksti },
  vogel: { ...tipografia.etiketa, color: n.tekstiDyte },
  shtyllat: { flexDirection: 'row', height: LARTESIA, gap: 2, borderBottomWidth: 1, borderBottomColor: n.kufiri },
  shtylla: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  mbushja: { width: '100%', maxWidth: 24, borderTopLeftRadius: 4, borderTopRightRadius: 4, backgroundColor: n.kryesorja },
  eZbehte: { opacity: 0.55 },
  boshti: { flexDirection: 'row', justifyContent: 'space-between' },
  rreshti: { gap: 6 },
  rreshtiKoka: { flexDirection: 'row', justifyContent: 'space-between', gap: hapesira.s },
  emri: { flex: 1, fontFamily: fontet.mesatar, fontSize: 14, lineHeight: 20, color: n.teksti },
  vlera: { fontFamily: fontet.iTrashe, fontSize: 14, lineHeight: 20, color: n.teksti },
  binari: { height: 8, borderRadius: 4, backgroundColor: n.kryesorjaEButë, overflow: 'hidden' },
  shiriti: { height: 8, borderTopRightRadius: 4, borderBottomRightRadius: 4, backgroundColor: n.kryesorja },
}));
