// Pjesët e vogla që përsëriten në ekranet e sallonit.
import { Children, Fragment, isValidElement, useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { Ikona, type EmriIkones } from '@/components/Ikona';
import Butoni from '@/components/ui/Butoni';
import { pamjaEKategorise } from '@/theme/kategorite';
import { krijoStilet, useTema } from '@/theme/Tema';
import { fontet, hapesira, prekjaMin, rrezja, tipografia } from '@/theme/tokenat';

/** Katror me ikonë, si te shërbimet e klientes. Me `kategoria` merr ikonën dhe ngjyrën e saj. */
export function IkonaNeKuti({ ikona, kategoria }: { ikona?: EmriIkones; kategoria?: string }) {
  const s = useStilet();
  const { tema } = useTema();
  const pamja = pamjaEKategorise(kategoria, tema);
  return (
    <View style={[s.kuti, { backgroundColor: ikona ? tema.ngjyrat.kryesorjaEButë : pamja.sfondi }]}>
      <Ikona emri={ikona ?? pamja.ikona} ngjyra={ikona ? tema.ngjyrat.kryesorja : pamja.ngjyra} madhesia={20} />
    </View>
  );
}

/** Titulli i seksionit, me shkëndijën e klientes dhe një veprim opsional djathtas. */
export function Seksioni({ titulli, veprimi, onVeprimi }: { titulli: string; veprimi?: string; onVeprimi?: () => void }) {
  const s = useStilet();
  const n = useTema().tema.ngjyrat;
  return (
    <View style={s.seksioni}>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Ikona emri="shkendija" ngjyra={n.theksi} madhesia={14} />
      </View>
      <Text style={s.seksioniTitulli} accessibilityRole="header">{titulli}</Text>
      {veprimi && onVeprimi && (
        <Pressable onPress={onVeprimi} hitSlop={14} accessibilityRole="button">
          <Text style={s.seksioniVeprimi}>{veprimi}</Text>
        </Pressable>
      )}
    </View>
  );
}

/** Kartë me rreshta të ndarë me vija të holla. */
export function ListaNeKarte({ children }: { children: ReactNode }) {
  const s = useStilet();
  const rreshtat = Children.toArray(children).filter(isValidElement);
  return (
    <View style={s.lista}>
      {rreshtat.map((r, i) => <Fragment key={r.key}>{i > 0 && <View style={s.vija} />}{r}</Fragment>)}
    </View>
  );
}

/** Rresht që hap diçka: ikonë, titull, përshkrim dhe një vlerë opsionale djathtas. */
export function Rreshti({ teksti, pershkrimi, vlera, ikona, kategoria, para, onPress, rrezik, zbehte }: {
  teksti: string;
  pershkrimi?: string;
  vlera?: string;
  ikona?: EmriIkones;
  kategoria?: string;
  /** Element në vend të ikonës (p.sh. inicialet). */
  para?: ReactNode;
  onPress?: () => void;
  rrezik?: boolean;
  zbehte?: boolean;
}) {
  const s = useStilet();
  const n = useTema().tema.ngjyrat;
  const brenda = (
    <>
      {para ?? ((ikona || kategoria !== undefined) && <IkonaNeKuti ikona={ikona} kategoria={kategoria} />)}
      <View style={s.mesi}>
        <Text style={[s.rreshtiTitulli, rrezik && { color: n.gabim }]}>{teksti}</Text>
        {!!pershkrimi && <Text style={s.rreshtiPershkrimi}>{pershkrimi}</Text>}
      </View>
      {!!vlera && <Text style={s.vlera}>{vlera}</Text>}
      {onPress && <Ikona emri="djathtas" ngjyra={n.tekstiZbehte} madhesia={18} />}
    </>
  );
  return onPress
    ? <Pressable accessibilityRole="button" onPress={onPress}
        accessibilityLabel={[teksti, pershkrimi, vlera].filter(Boolean).join(', ')}
        style={({ pressed }) => [s.rreshti, zbehte && s.zbehte, pressed && s.shtypur]}>{brenda}</Pressable>
    : <View style={[s.rreshti, zbehte && s.zbehte]}>{brenda}</View>;
}

/** Gjendja bosh: çfarë mungon dhe çfarë mund të bësh. */
export function Bosh({ ikona, titulli, teksti, butoni, onPress }: {
  ikona: EmriIkones; titulli: string; teksti?: string; butoni?: string; onPress?: () => void;
}) {
  const s = useStilet();
  const n = useTema().tema.ngjyrat;
  return (
    <View style={s.bosh}>
      <View style={s.boshRrethi}><Ikona emri={ikona} ngjyra={n.kryesorja} madhesia={26} /></View>
      <Text style={s.boshTitulli}>{titulli}</Text>
      {!!teksti && <Text style={s.boshTeksti}>{teksti}</Text>}
      {butoni && onPress && <Butoni teksti={butoni} varianti="dytesor" onPress={onPress} style={s.boshButoni} />}
    </View>
  );
}

/** Inicialet e klientes në rreth. */
export function Avatari({ emri }: { emri: string | null }) {
  const s = useStilet();
  const inicialet = (emri ?? '').trim().split(/\s+/).slice(0, 2).map((p) => p.charAt(0).toUpperCase()).join('');
  return <View style={s.avatari}><Text style={s.avatariTeksti}>{inicialet || '?'}</Text></View>;
}

/** Mesazh brenda faqes. Gabimi ka edhe ikonë, jo vetëm ngjyrë. */
export function Mesazhi({ children, gabim }: { children: string; gabim?: boolean }) {
  const s = useStilet();
  const n = useTema().tema.ngjyrat;
  return (
    <View style={[s.mesazhi, gabim && { backgroundColor: n.gabimSfondi }]} accessibilityLiveRegion="polite">
      <Ikona emri={gabim ? 'x' : 'info'} ngjyra={gabim ? n.gabim : n.kryesorja} madhesia={18} />
      <Text style={s.mesazhiTeksti}>{children}</Text>
    </View>
  );
}

/** Kërkim që nis vetë pak pasi ndalon së shkruari. Nuk ka buton "Kërko". */
export function Kerkimi({ etiketa, onKerko }: { etiketa: string; onKerko: (teksti: string) => void }) {
  const s = useStilet();
  const n = useTema().tema.ngjyrat;
  const [teksti, setTeksti] = useState('');
  const kerko = useRef(onKerko);
  const iFundit = useRef('');
  useEffect(() => { kerko.current = onKerko; }, [onKerko]);
  useEffect(() => {
    const t = setTimeout(() => {
      if (iFundit.current === teksti.trim()) return;
      iFundit.current = teksti.trim();
      kerko.current(teksti.trim());
    }, 350);
    return () => clearTimeout(t);
  }, [teksti]);
  return (
    <View style={s.kerkimi}>
      <Ikona emri="kerko" ngjyra={n.tekstiZbehte} madhesia={18} />
      <TextInput style={s.kerkimiFusha} value={teksti} onChangeText={setTeksti} maxLength={100}
        placeholder={etiketa} placeholderTextColor={n.tekstiZbehte} accessibilityLabel={etiketa}
        returnKeyType="search" autoCorrect={false} />
      {!!teksti && (
        <Pressable onPress={() => setTeksti('')} hitSlop={12} accessibilityRole="button" accessibilityLabel="Pastro kërkimin">
          <Ikona emri="mbyll" ngjyra={n.tekstiDyte} madhesia={18} />
        </Pressable>
      )}
    </View>
  );
}

const useStilet = krijoStilet((n) => ({
  kuti: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  seksioni: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: hapesira.m },
  seksioniTitulli: { flex: 1, ...tipografia.titulliSeksionit, color: n.teksti },
  seksioniVeprimi: { fontFamily: fontet.gjysmeITrashe, fontSize: 14, color: n.kryesorja },
  lista: { backgroundColor: n.siperfaqja, borderColor: n.kufiri, borderWidth: 1, borderRadius: rrezja.shume_e_madhe,
    paddingHorizontal: hapesira.m, paddingVertical: hapesira.xxs },
  vija: { height: 1, backgroundColor: n.kufiri },
  rreshti: { flexDirection: 'row', alignItems: 'center', gap: hapesira.s, minHeight: prekjaMin, paddingVertical: hapesira.s },
  mesi: { flex: 1, gap: 2 },
  rreshtiTitulli: { ...tipografia.emriSherbimit, color: n.teksti },
  rreshtiPershkrimi: { ...tipografia.pershkrimi, color: n.tekstiDyte },
  vlera: { ...tipografia.cmimi, color: n.teksti },
  shtypur: { opacity: 0.6 },
  zbehte: { opacity: 0.55 },
  bosh: { alignItems: 'center', gap: hapesira.xs, paddingVertical: hapesira.xl, paddingHorizontal: hapesira.m },
  boshRrethi: { width: 60, height: 60, borderRadius: 30, backgroundColor: n.kryesorjaEButë, alignItems: 'center',
    justifyContent: 'center', marginBottom: hapesira.xxs },
  boshTitulli: { ...tipografia.titulliSeksionit, color: n.teksti, textAlign: 'center' },
  boshTeksti: { ...tipografia.pershkrimi, color: n.tekstiDyte, textAlign: 'center' },
  boshButoni: { marginTop: hapesira.s },
  avatari: { width: 44, height: 44, borderRadius: 22, backgroundColor: n.theksiEButë, alignItems: 'center', justifyContent: 'center' },
  avatariTeksti: { fontFamily: fontet.serif, fontSize: 18, lineHeight: 22, color: n.theksi },
  mesazhi: { flexDirection: 'row', alignItems: 'center', gap: hapesira.xs, padding: hapesira.s,
    borderRadius: rrezja.mesatare, backgroundColor: n.kryesorjaEButë },
  mesazhiTeksti: { flex: 1, fontFamily: fontet.mesatar, fontSize: 13, lineHeight: 18, color: n.teksti },
  kerkimi: { flexDirection: 'row', alignItems: 'center', gap: hapesira.s, minHeight: prekjaMin + 4, backgroundColor: n.siperfaqja,
    borderWidth: 1, borderColor: n.kufiri, borderRadius: rrezja.e_madhe, paddingHorizontal: hapesira.m },
  kerkimiFusha: { flex: 1, paddingVertical: hapesira.s, ...tipografia.teksti, color: n.teksti },
}));
