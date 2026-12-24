import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Ikona } from '@/components/Ikona';
import { pamjaEStatusit } from '@/components/terminet/statusi';
import { formatoEuro } from '@/lib/cmimiTerminit';
import { dataShkurt, ditaShkurt, kohezgjatja } from '@/lib/koha';
import { ditaESallonit, oraESallonit } from '@/lib/oraSallonit';
import { ditaMeFjale, ditaRelative, siData } from '@/lib/salloni/datat';
import type { TerminiISallonit } from '@/lib/salloni/terminet';
import { pamjaEKategorise } from '@/theme/kategorite';
import { krijoStilet, useTema } from '@/theme/Tema';
import { fontet, hapesira, rrezja, tipografia } from '@/theme/tokenat';

export function EtiketaEStatusit({ status, completed }: { status: TerminiISallonit['status']; completed?: boolean }) {
  const s = useStilet();
  const n = useTema().tema.ngjyrat;
  const p = completed
    ? { teksti: 'I kryer', ikona: 'ok' as const, ngjyra: n.kryesorja, sfondi: n.kryesorjaEButë }
    : pamjaEStatusit(status, n);
  return (
    <View style={[s.statusi, { backgroundColor: p.sfondi }]}>
      <Ikona emri={p.ikona} ngjyra={p.ngjyra} madhesia={12} />
      <Text style={[s.statusiTeksti, { color: p.ngjyra }]}>{p.teksti}</Text>
    </View>
  );
}

// Një termin në sytë e sallonit: kur, kush, çfarë. Ora majtas, klientja e para, shërbimi nën të.
export default function TerminiPamja({ termini: t, kategoria, onPress, completed, meDite, shfaqKrijimin, children }: {
  termini: TerminiISallonit;
  kategoria?: string;
  onPress?: () => void;
  completed?: boolean;
  /** Tregon ditën mbi orë (në listat me ditë të përziera). */
  meDite?: boolean;
  shfaqKrijimin?: boolean;
  /** Veprimet e shpejta brenda kartës. */
  children?: ReactNode;
}) {
  const s = useStilet();
  const { tema } = useTema();
  const pamja = pamjaEKategorise(kategoria, tema);
  const dita = ditaESallonit(new Date(t.starts_at));
  const d = siData(dita);
  const minuta = Math.round((Date.parse(t.ends_at) - Date.parse(t.starts_at)) / 60_000);
  const emri = t.customer_name ?? 'Pa emër';
  const iZbehte = t.status === 'anuluar' || t.status === 'refuzuar';
  const statusi = completed ? 'i kryer' : pamjaEStatusit(t.status, tema.ngjyrat).teksti;

  return (
    <View style={[s.karta, iZbehte && s.zbehte]}>
      <Pressable onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? 'button' : undefined}
        accessibilityLabel={`${emri}, ${t.service_name}, ${ditaMeFjale(dita)} në ${oraESallonit(t.starts_at)}, ${statusi}`}
        style={({ pressed }) => [s.rreshti, pressed && s.shtypur]}>
        <View style={[s.koha, { backgroundColor: pamja.sfondi }]}>
          {meDite && <Text style={[s.dita, { color: pamja.ngjyra }]}>{ditaRelative(dita) ?? ditaShkurt(d)}</Text>}
          <Text style={s.ora}>{oraESallonit(t.starts_at)}</Text>
          <Text style={[s.dita, { color: pamja.ngjyra }]}>{meDite ? dataShkurt(d) : oraESallonit(t.ends_at)}</Text>
        </View>
        <View style={s.mesi}>
          <Text style={s.emri} numberOfLines={1}>{emri}</Text>
          <Text style={s.teksti} numberOfLines={2}>{t.service_name} · {kohezgjatja(minuta)}{t.booked_price != null && ` · ${formatoEuro(t.booked_price)}`}</Text>
          {shfaqKrijimin && <Text style={s.teksti}>Kërkuar: {ditaMeFjale(ditaESallonit(new Date(t.created_at)))}</Text>}
          <EtiketaEStatusit status={t.status} completed={completed} />
        </View>
        {onPress && <Ikona emri="djathtas" ngjyra={tema.ngjyrat.tekstiZbehte} madhesia={18} />}
      </Pressable>
      {children && <View style={s.veprimet}>{children}</View>}
    </View>
  );
}

const useStilet = krijoStilet((n) => ({
  karta: { padding: hapesira.s, borderRadius: rrezja.shume_e_madhe, backgroundColor: n.siperfaqja, borderWidth: 1, borderColor: n.kufiri },
  zbehte: { opacity: 0.6 },
  shtypur: { opacity: 0.7 },
  rreshti: { flexDirection: 'row', alignItems: 'center', gap: hapesira.s },
  koha: { width: 68, minHeight: 64, paddingVertical: hapesira.xs, borderRadius: rrezja.e_madhe, alignItems: 'center', justifyContent: 'center' },
  dita: { ...tipografia.etiketa },
  ora: { fontFamily: fontet.iTrashe, fontSize: 18, lineHeight: 24, color: n.teksti },
  mesi: { flex: 1, gap: 3 },
  emri: { ...tipografia.emriSherbimit, color: n.teksti },
  teksti: { ...tipografia.pershkrimi, color: n.tekstiDyte },
  statusi: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: hapesira.xs,
    paddingVertical: 3, borderRadius: rrezja.plote, marginTop: 2 },
  statusiTeksti: { ...tipografia.statusi },
  veprimet: { flexDirection: 'row', gap: hapesira.xs, marginTop: hapesira.s },
}));
