// Zgjedhja e ditës dhe e orës me prekje. Zëvendëson fushat ku duhej shkruar "VVVV-MM-DD" dhe "OO:MM".
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { Ikona, type EmriIkones } from '@/components/Ikona';
import Gradienti from '@/components/ui/Gradienti';
import { ditaShkurt } from '@/lib/koha';
import { ditaESallonit, shtoDite } from '@/lib/oraSallonit';
import { ditaMeFjale, ditaRelative, muajiMeFjale, qelizatEMuajit, shtoMuaj, siData } from '@/lib/salloni/datat';
import { krijoStilet, useTema } from '@/theme/Tema';
import { fontet, hapesira, prekjaMin, rrezja, tipografia } from '@/theme/tokenat';

const KOKAT = ['H', 'M', 'M', 'E', 'P', 'Sh', 'D'];

export function KalendariMujor({ vlera, onZgjidh, min, max }: {
  vlera: string | null; onZgjidh: (dita: string) => void; min?: string; max?: string;
}) {
  const s = useStilet();
  const sot = ditaESallonit();
  const [muaji, setMuaji] = useState((vlera ?? sot).slice(0, 7));
  const kaPara = !min || shtoMuaj(muaji, -1) >= min.slice(0, 7);
  const kaPas = !max || shtoMuaj(muaji, 1) <= max.slice(0, 7);
  return (
    <View style={s.muaji}>
      <View style={s.muajiKoka}>
        <Shigjeta ikona="majtas" etiketa="Muaji i kaluar" aktive={kaPara} onPress={() => setMuaji(shtoMuaj(muaji, -1))} />
        <Text style={s.muajiTitulli} accessibilityLiveRegion="polite">{muajiMeFjale(`${muaji}-01`)}</Text>
        <Shigjeta ikona="djathtas" etiketa="Muaji tjetër" aktive={kaPas} onPress={() => setMuaji(shtoMuaj(muaji, 1))} />
      </View>
      <View style={s.rrjeta}>
        {KOKAT.map((k, i) => <View key={i} style={s.qeliza}><Text style={s.kokaTeksti}>{k}</Text></View>)}
        {qelizatEMuajit(muaji).map((d, i) => {
          if (!d) return <View key={`b${i}`} style={s.qeliza} />;
          const jashte = (!!min && d < min) || (!!max && d > max);
          const aktive = d === vlera;
          return (
            <View key={d} style={s.qeliza}>
              <Pressable disabled={jashte} onPress={() => onZgjidh(d)} accessibilityRole="button"
                accessibilityLabel={ditaMeFjale(d)} accessibilityState={{ selected: aktive, disabled: jashte }}
                style={[s.dita, d === sot && s.ditaSot, aktive && s.ditaAktive, jashte && s.jashte]}>
                <Text style={[s.ditaTeksti, aktive && s.tekstAktiv]}>{Number(d.slice(8))}</Text>
              </Pressable>
            </View>
          );
        })}
      </View>
    </View>
  );
}

export function Shigjeta({ ikona, etiketa, aktive = true, onPress }: {
  ikona: EmriIkones; etiketa: string; aktive?: boolean; onPress: () => void;
}) {
  const s = useStilet();
  const n = useTema().tema.ngjyrat;
  return (
    <Pressable onPress={onPress} disabled={!aktive} hitSlop={4} accessibilityRole="button" accessibilityLabel={etiketa}
      accessibilityState={{ disabled: !aktive }} style={[s.shigjeta, !aktive && s.jashte]}>
      <Ikona emri={ikona} ngjyra={n.teksti} madhesia={20} />
    </Pressable>
  );
}

function FushaQeHapet({ etiketa, teksti, ikona, bosh, children }: {
  etiketa: string; teksti: string; ikona: EmriIkones; bosh?: boolean; children: (mbyll: () => void) => React.ReactNode;
}) {
  const s = useStilet();
  const n = useTema().tema.ngjyrat;
  const [hapur, setHapur] = useState(false);
  return (
    <View style={s.fushaJashte}>
      <Text style={s.etiketa}>{etiketa}</Text>
      <Pressable onPress={() => setHapur(!hapur)} accessibilityRole="button" accessibilityState={{ expanded: hapur }}
        accessibilityLabel={`${etiketa}, ${teksti}`} style={[s.fusha, hapur && s.fushaHapur]}>
        <Ikona emri={ikona} ngjyra={hapur ? n.kryesorja : n.tekstiZbehte} madhesia={18} />
        <Text style={[s.fushaTeksti, bosh && { color: n.tekstiZbehte }]}>{teksti}</Text>
        <Ikona emri={hapur ? 'lart' : 'poshte'} ngjyra={n.tekstiDyte} madhesia={18} />
      </Pressable>
      {hapur && children(() => setHapur(false))}
    </View>
  );
}

/** Data: tregon ditën me fjalë dhe hap kalendarin nën fushë. */
export function FushaDates({ etiketa, vlera, onZgjidh, min, max, bosh = 'Zgjidh ditën' }: {
  etiketa: string; vlera: string | null; onZgjidh: (dita: string) => void; min?: string; max?: string; bosh?: string;
}) {
  return (
    <FushaQeHapet etiketa={etiketa} ikona="kalendari" teksti={vlera ? ditaMeFjale(vlera) : bosh} bosh={!vlera}>
      {(mbyll) => <KalendariMujor vlera={vlera} min={min} max={max} onZgjidh={(d) => { onZgjidh(d); mbyll(); }} />}
    </FushaQeHapet>
  );
}

const ORET = Array.from({ length: 18 }, (_, i) => String(i + 6).padStart(2, '0'));
const MINUTAT = ['00', '15', '30', '45'];

/** Ora: zgjidhet ora, pastaj minutat. */
export function FushaOres({ etiketa, vlera, onZgjidh }: { etiketa: string; vlera: string; onZgjidh: (ora: string) => void }) {
  const s = useStilet();
  const [ora, minuta] = vlera.split(':');
  return (
    <FushaQeHapet etiketa={etiketa} ikona="ora" teksti={vlera}>
      {(mbyll) => (
        <View style={s.muaji}>
          <View style={s.oret}>
            {ORET.map((o) => <Kutiza key={o} teksti={o} aktive={o === ora} onPress={() => onZgjidh(`${o}:${minuta}`)} />)}
          </View>
          <Text style={s.kokaTeksti}>Minutat</Text>
          <View style={s.oret}>
            {MINUTAT.map((m) => <Kutiza key={m} teksti={`:${m}`} aktive={m === minuta}
              onPress={() => { onZgjidh(`${ora}:${m}`); mbyll(); }} />)}
          </View>
        </View>
      )}
    </FushaQeHapet>
  );
}

function Kutiza({ teksti, aktive, onPress }: { teksti: string; aktive: boolean; onPress: () => void }) {
  const s = useStilet();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: aktive }}
      style={[s.kutiza, aktive && s.ditaAktive]}>
      <Text style={[s.ditaTeksti, aktive && s.tekstAktiv]}>{teksti}</Text>
    </Pressable>
  );
}

/** Ora e një termini, si te rezervimi i klientes. */
export function KutiaEOres({ teksti, aktive, onPress }: { teksti: string; aktive: boolean; onPress: () => void }) {
  const s = useStilet();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`Ora ${teksti}`}
      accessibilityState={{ selected: aktive }} style={[s.oraTerminit, aktive && s.oraAktive]}>
      {aktive && <Gradienti />}
      <Text style={[s.oraTeksti, aktive && s.tekstAktiv]}>{teksti}</Text>
    </Pressable>
  );
}

/** Shtatë ditët e javës, të gjitha në ekran, me numrin e termineve nën datë. */
export function JavaEPlote({ nga, vlera, onZgjidh, sa }: {
  nga: string; vlera: string; onZgjidh: (dita: string) => void; sa: (dita: string) => number;
}) {
  const s = useStilet();
  const sot = ditaESallonit();
  return (
    <View style={s.java}>
      {Array.from({ length: 7 }, (_, i) => shtoDite(nga, i)).map((d) => {
        const aktive = d === vlera;
        const numri = sa(d);
        return (
          <Pressable key={d} onPress={() => onZgjidh(d)} accessibilityRole="button" accessibilityState={{ selected: aktive }}
            accessibilityLabel={`${ditaMeFjale(d, sot)}, ${numri === 1 ? '1 termin' : `${numri} termine`}`}
            style={[s.kartaDites, s.diteJave, d === sot && s.ditaSot, aktive && s.oraAktive]}>
            {aktive && <Gradienti />}
            <Text style={[s.ditaEmri, aktive && s.tekstAktiv]}>{ditaShkurt(siData(d))}</Text>
            <Text style={[s.ditaNumri, aktive && s.tekstAktiv]}>{Number(d.slice(8))}</Text>
            <View style={[s.sa, !!numri && s.saPlote, aktive && s.saAktive]}>
              <Text style={[s.saTeksti, aktive && s.tekstAktiv]}>{numri || ' '}</Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Shirit ditësh që rrëshqet. `shenimi`: teksti i vogël nën datë, p.sh. "8 të lira". */
export function ShiritiIDiteve({ nga, dite, vlera, onZgjidh, shenimi, onTjeter }: {
  nga: string; dite: number; vlera: string; onZgjidh: (dita: string) => void;
  shenimi?: (dita: string) => string | undefined; onTjeter?: () => void;
}) {
  const s = useStilet();
  const n = useTema().tema.ngjyrat;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.shiritiJashte} contentContainerStyle={s.shiriti}>
      {Array.from({ length: dite }, (_, i) => shtoDite(nga, i)).map((d) => {
        const aktive = d === vlera;
        const teksti = shenimi?.(d);
        const relative = ditaRelative(d);
        return (
          <Pressable key={d} onPress={() => onZgjidh(d)} accessibilityRole="button" accessibilityState={{ selected: aktive }}
            accessibilityLabel={[ditaMeFjale(d), teksti].filter(Boolean).join(', ')} style={[s.kartaDites, aktive && s.oraAktive]}>
            {aktive && <Gradienti />}
            <Text style={[s.ditaEmri, aktive && s.tekstAktiv]}>
              {relative === 'Sot' || relative === 'Nesër' ? relative : ditaShkurt(siData(d))}
            </Text>
            <Text style={[s.ditaNumri, aktive && s.tekstAktiv]}>{Number(d.slice(8))}</Text>
            {shenimi && <Text style={[s.ditaShenimi, aktive && s.tekstAktiv]}>{teksti ?? ' '}</Text>}
          </Pressable>
        );
      })}
      {onTjeter && (
        <Pressable onPress={onTjeter} accessibilityRole="button" accessibilityLabel="Zgjidh një datë tjetër" style={s.kartaDites}>
          <Ikona emri="kalendari" ngjyra={n.kryesorja} madhesia={22} />
          <Text style={[s.ditaEmri, { color: n.kryesorja }]}>Tjetër</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

const useStilet = krijoStilet((n) => ({
  muaji: { padding: hapesira.s, gap: hapesira.xs, borderRadius: rrezja.e_madhe, borderWidth: 1, borderColor: n.kufiri,
    backgroundColor: n.siperfaqja },
  muajiKoka: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  muajiTitulli: { ...tipografia.titulliSeksionit, fontSize: 20, color: n.teksti },
  shigjeta: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  rrjeta: { flexDirection: 'row', flexWrap: 'wrap' },
  qeliza: { width: `${100 / 7}%`, alignItems: 'center', justifyContent: 'center', paddingVertical: 2 },
  kokaTeksti: { ...tipografia.etiketa, color: n.tekstiZbehte },
  dita: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  ditaSot: { borderWidth: 1, borderColor: n.kryesorja },
  ditaAktive: { backgroundColor: n.kryesorja, borderColor: n.kryesorja },
  jashte: { opacity: 0.3 },
  ditaTeksti: { fontFamily: fontet.gjysmeITrashe, fontSize: 15, color: n.teksti },
  tekstAktiv: { color: n.mbiKryesoren },
  fushaJashte: { gap: 6 },
  etiketa: { fontFamily: fontet.gjysmeITrashe, fontSize: 13, color: n.tekstiDyte },
  fusha: { flexDirection: 'row', alignItems: 'center', gap: hapesira.s, minHeight: prekjaMin + 4, paddingHorizontal: hapesira.m,
    borderRadius: rrezja.mesatare + 2, borderWidth: 1.5, borderColor: n.kufiri, backgroundColor: n.siperfaqja },
  fushaHapur: { borderColor: n.kryesorja },
  fushaTeksti: { flex: 1, ...tipografia.teksti, color: n.teksti },
  oret: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  kutiza: { width: 46, height: 40, borderRadius: rrezja.mesatare, borderWidth: 1, borderColor: n.kufiri,
    alignItems: 'center', justifyContent: 'center' },
  oraTerminit: { width: '23%', minHeight: prekjaMin, justifyContent: 'center', alignItems: 'center', borderRadius: rrezja.mesatare,
    borderWidth: 1, borderColor: n.kufiri, backgroundColor: n.siperfaqja, overflow: 'hidden' },
  oraAktive: { backgroundColor: n.kryesorja, borderColor: 'transparent' },
  oraTeksti: { fontFamily: fontet.gjysmeITrashe, fontSize: 15, color: n.teksti },
  shiritiJashte: { marginHorizontal: -hapesira.l, flexGrow: 0 },
  shiriti: { paddingHorizontal: hapesira.l, gap: hapesira.xs },
  kartaDites: { minWidth: 66, minHeight: 76, paddingVertical: hapesira.xs, paddingHorizontal: hapesira.xs, alignItems: 'center',
    justifyContent: 'center', borderRadius: rrezja.e_madhe, backgroundColor: n.siperfaqja, borderWidth: 1, borderColor: n.kufiri,
    overflow: 'hidden' },
  java: { flexDirection: 'row', gap: 6 },
  diteJave: { flex: 1, minWidth: 0, paddingHorizontal: 0 },
  sa: { minWidth: 20, borderRadius: rrezja.plote, paddingHorizontal: 5, alignItems: 'center' },
  saPlote: { backgroundColor: n.kryesorjaEButë },
  saAktive: { backgroundColor: 'transparent' },
  saTeksti: { fontFamily: fontet.iTrashe, fontSize: 11, lineHeight: 16, color: n.kryesorja },
  ditaEmri: { ...tipografia.etiketa, color: n.tekstiDyte },
  ditaNumri: { fontFamily: fontet.serif, fontSize: 24, lineHeight: 28, color: n.teksti },
  ditaShenimi: { fontFamily: fontet.mesatar, fontSize: 10, lineHeight: 14, color: n.tekstiZbehte },
}));
