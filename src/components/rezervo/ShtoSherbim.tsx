import { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import RreshtiSherbimit from '@/components/RreshtiSherbimit';
import GjendjaEGabimit from '@/components/ui/GjendjaEGabimit';
import PaneliPoshte from '@/components/ui/PaneliPoshte';
import { SkeletonLista } from '@/components/ui/Skeleton';
import { merrKategorite, merrSherbimet, type Kategoria, type Sherbimi } from '@/data/api';
import { neShqip } from '@/lib/gabimet';
import { krijoStilet } from '@/theme/Tema';
import { hapesira, tipografia } from '@/theme/tokenat';

type Props = {
  dukshem: boolean;
  /** Shërbimet që janë tashmë në rezervim: nuk shfaqen. */
  zgjedhur: number[];
  onMbyll: () => void;
  onZgjidh: (id: number) => void;
};

// Paneli ku klientja i shton rezervimit një shërbim tjetër.
export default function ShtoSherbim({ dukshem, zgjedhur, onMbyll, onZgjidh }: Props) {
  return (
    <PaneliPoshte dukshem={dukshem} onMbyll={onMbyll}>
      {(mbyll) => <Lista zgjedhur={zgjedhur} onZgjidh={(id) => mbyll(() => onZgjidh(id))} />}
    </PaneliPoshte>
  );
}

function Lista({ zgjedhur, onZgjidh }: Pick<Props, 'zgjedhur' | 'onZgjidh'>) {
  const styles = useStilet();
  const [katalogu, setKatalogu] = useState<{ kategorite: Kategoria[]; sherbimet: Sherbimi[] } | null>(null);
  const [gabimi, setGabimi] = useState<string | null>(null);
  const [prova, setProva] = useState(0);

  useEffect(() => {
    let aktiv = true;
    Promise.all([merrKategorite(), merrSherbimet()])
      .then(([kategorite, sherbimet]) => { if (aktiv) setKatalogu({ kategorite, sherbimet }); })
      .catch((e) => { if (aktiv) setGabimi(neShqip(e)); });
    return () => { aktiv = false; };
  }, [prova]);

  return (
    <>
      <Text style={styles.titulli} accessibilityRole="header">Shto një shërbim</Text>
      <Text style={styles.pershkrimi}>Bëhet menjëherë pas shërbimit të fundit që zgjodhe.</Text>
      {gabimi && (
        <GjendjaEGabimit
          titulli="Nuk u ngarkuan shërbimet"
          gabimi={gabimi}
          onProvo={() => {
            setGabimi(null);
            setProva((p) => p + 1);
          }}
        />
      )}
      {!katalogu && !gabimi && <SkeletonLista sa={4} />}
      <ScrollView style={styles.lista}>
        {katalogu?.kategorite.map((k) => {
          const teKategorise = katalogu.sherbimet.filter((s) => s.category_id === k.id && !zgjedhur.includes(s.id));
          if (teKategorise.length === 0) return null;
          return (
            <View key={k.id}>
              <Text style={styles.kategoria}>{k.name}</Text>
              {teKategorise.map((s, i) => (
                <RreshtiSherbimit
                  key={s.id}
                  emri={s.name}
                  kategoria={k.name}
                  minuta={s.duration_min}
                  cmimi={s.price}
                  iFundit={i === teKategorise.length - 1}
                  onPress={() => onZgjidh(s.id)}
                />
              ))}
            </View>
          );
        })}
      </ScrollView>
    </>
  );
}

const useStilet = krijoStilet((n) => ({
  titulli: { ...tipografia.titulliSeksionit, color: n.teksti },
  pershkrimi: { ...tipografia.pershkrimi, color: n.tekstiDyte, marginTop: hapesira.xxs },
  lista: { flexShrink: 1, marginTop: hapesira.xs },
  kategoria: { ...tipografia.mbititull, color: n.tekstiDyte, textTransform: 'uppercase', marginTop: hapesira.m },
}));
