import { Pressable, Text, View } from 'react-native';

import { Ikona, type EmriIkones } from '@/components/Ikona';
import Gradienti from '@/components/ui/Gradienti';
import { dataShkurt, ditaShkurt, emriDites, muajiDheViti, pjesaEDites, type PjesaEDites } from '@/lib/koha';
import { krijoStilet, useTema } from '@/theme/Tema';
import { fontet, hapesira, prekjaMin, rrezja, tipografia } from '@/theme/tokenat';

// Zgjedhja e ditës dhe e orës: e njëjta pamje te rezervimi dhe te ndryshimi i terminit.

const PJESET: { emri: PjesaEDites; ikona: EmriIkones }[] = [
  { emri: 'Paradite', ikona: 'dielli' },
  { emri: 'Pasdite', ikona: 'ora' },
  { emri: 'Mbrëmje', ikona: 'hena' },
];

export function ZgjedhjaEDites({ ditet, saTeLira, zgjedhur, onZgjidh, lejoPlot }: {
  ditet: Date[];
  saTeLira: (d: Date) => number;
  zgjedhur: Date | null;
  onZgjidh: (d: Date) => void;
  /** Dita plot hapet, p.sh. për listën e pritjes. */
  lejoPlot?: boolean;
}) {
  const styles = useStilet();
  // Ditët, të ndara sipas muajit
  const muajt: { titulli: string; ditet: Date[] }[] = [];
  for (const d of ditet) {
    const titulli = muajiDheViti(d);
    const iFundit = muajt[muajt.length - 1];
    if (iFundit?.titulli === titulli) iFundit.ditet.push(d);
    else muajt.push({ titulli, ditet: [d] });
  }
  return muajt.map((m) => (
    <View key={m.titulli}>
      <Text style={styles.muaji}>{m.titulli}</Text>
      <View style={styles.rrjeta}>
        {m.ditet.map((d) => {
          const numri = saTeLira(d);
          const plot = numri === 0;
          const aktive = zgjedhur?.getTime() === d.getTime();
          return (
            <Pressable
              key={d.getTime()}
              onPress={() => onZgjidh(d)}
              disabled={plot && !lejoPlot}
              style={[styles.dita, aktive && styles.aktive, plot && styles.plot]}
              accessibilityRole="button"
              accessibilityState={{ selected: aktive, disabled: plot && !lejoPlot }}
              accessibilityLabel={`${emriDites(d)}, ${dataShkurt(d)}, ${plot ? 'e zënë' : `${numri} orë të lira`}`}
            >
              {aktive && <Gradienti />}
              <Text style={[styles.ditaEmri, aktive && styles.tekstAktiv]}>{ditaShkurt(d)}</Text>
              <Text style={[styles.ditaData, aktive && styles.tekstAktiv]}>{d.getDate()}</Text>
              <Text style={[styles.ditaLira, aktive && styles.tekstAktiv]}>{plot ? 'Plot' : `${numri} të lira`}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  ));
}

export function ZgjedhjaEOres({ oret, teksti, zgjedhur, onZgjidh }: {
  oret: Date[];
  /** Ora si tekst "HH:mm", sipas orës së sallonit. */
  teksti: (o: Date) => string;
  zgjedhur: Date | null;
  onZgjidh: (o: Date) => void;
}) {
  const styles = useStilet();
  const n = useTema().tema.ngjyrat;
  return PJESET.map((p) => {
    const teKesaj = oret.filter((o) => pjesaEDites(new Date(`2000-01-01T${teksti(o)}:00`)) === p.emri);
    if (teKesaj.length === 0) return null;
    return (
      <View key={p.emri}>
        <View style={styles.pjesa}>
          <Ikona emri={p.ikona} ngjyra={n.tekstiDyte} madhesia={14} />
          <Text style={styles.pjesaEmri}>{p.emri}</Text>
        </View>
        <View style={styles.rrjeta}>
          {teKesaj.map((o) => {
            const aktive = zgjedhur?.getTime() === o.getTime();
            return (
              <Pressable
                key={o.getTime()}
                onPress={() => onZgjidh(o)}
                style={[styles.ora, aktive && styles.aktive]}
                accessibilityRole="button"
                accessibilityState={{ selected: aktive }}
                accessibilityLabel={`Ora ${teksti(o)}`}
              >
                {aktive && <Gradienti />}
                <Text style={[styles.oraTeksti, aktive && styles.tekstAktiv]}>{teksti(o)}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    );
  });
}

const useStilet = krijoStilet((n) => ({
  muaji: { ...tipografia.mbititull, color: n.tekstiDyte, marginTop: hapesira.l, marginBottom: hapesira.xs },
  rrjeta: { flexDirection: 'row', flexWrap: 'wrap', gap: hapesira.xs },
  dita: {
    width: '23%',
    paddingVertical: hapesira.s,
    alignItems: 'center',
    borderRadius: rrezja.e_madhe,
    backgroundColor: n.siperfaqja,
    borderWidth: 1,
    borderColor: n.kufiri,
    overflow: 'hidden',
  },
  plot: { opacity: 0.4 },
  ditaEmri: { ...tipografia.etiketa, color: n.tekstiDyte },
  ditaData: { ...tipografia.titulliSeksionit, color: n.teksti },
  ditaLira: { fontFamily: fontet.mesatar, fontSize: 11, lineHeight: 14, color: n.tekstiZbehte },
  pjesa: { flexDirection: 'row', alignItems: 'center', gap: hapesira.xs, marginTop: hapesira.l, marginBottom: hapesira.xs },
  pjesaEmri: { ...tipografia.mbititull, color: n.tekstiDyte },
  ora: {
    width: '23%',
    minHeight: prekjaMin,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: rrezja.mesatare,
    borderWidth: 1,
    borderColor: n.kufiri,
    backgroundColor: n.siperfaqja,
    overflow: 'hidden',
  },
  oraTeksti: { fontFamily: fontet.gjysmeITrashe, fontSize: 15, color: n.teksti },
  aktive: { backgroundColor: n.kryesorja, borderColor: 'transparent' },
  tekstAktiv: { color: n.mbiKryesoren },
}));
