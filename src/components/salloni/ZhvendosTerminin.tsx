import { useState } from 'react';
import { Alert, Text, View } from 'react-native';

import { Mesazhi } from '@/components/salloni/Pjeset';
import { FushaDates, FushaOres } from '@/components/salloni/ZgjedhesitEKohes';
import Zgjedhja from '@/components/salloni/Zgjedhja';
import Butoni from '@/components/ui/Butoni';
import { useToast } from '@/components/ui/Toast';
import { ditaESallonit, kohaESallonit, oraESallonit, shtoDite } from '@/lib/oraSallonit';
import { ditaMeFjale } from '@/lib/salloni/datat';
import { rpcSalloni } from '@/lib/salloni/operacionet';
import type { TerminiISallonit } from '@/lib/salloni/terminet';
import { useRuaj } from '@/lib/salloni/useRuaj';
import { krijoStilet } from '@/theme/Tema';
import { hapesira, tipografia } from '@/theme/tokenat';

const siTekst = (koha: string) => `${ditaMeFjale(ditaESallonit(new Date(koha)))} · ${oraESallonit(koha)}`;

/** Dita dhe ora e dëshiruar → deri në 8 orë të lira afër saj → një prekje për të zgjedhur, një për të ruajtur. */
export default function ZhvendosTerminin({ termini, refresh }: { termini: TerminiISallonit; refresh: () => Promise<void> }) {
  const s = useStilet();
  const toast = useToast();
  const sot = ditaESallonit();
  const [dita, setDita] = useState(() => ditaESallonit(new Date(termini.starts_at)));
  const [ora, setOra] = useState(() => oraESallonit(termini.starts_at));
  const [oret, setOret] = useState<{ starts_at: string }[]>();
  const [zgjedhur, setZgjedhur] = useState<string>();
  const { duke, mesazhi, ruaj } = useRuaj();

  function ndrysho(veprimi: () => void) { veprimi(); setOret(undefined); setZgjedhur(undefined); }
  function kerko() {
    void ruaj(async () => {
      setZgjedhur(undefined);
      setOret(await rpcSalloni('alternativa_termini', {
        sherbimi: termini.service_id, preferuar: kohaESallonit(dita, ora), termini: termini.id,
      }));
    }, '');
  }
  // Klientja nuk e pranon dot orën e re në aplikacion, prandaj marrëveshja bëhet para ndryshimit.
  function pyet() {
    if (!zgjedhur) return;
    Alert.alert('A e ke dakorduar me klienten?', `Ora e re: ${siTekst(zgjedhur)}\nNdryshimi vlen menjëherë dhe ajo njoftohet.`, [
      { text: 'Ende jo', style: 'cancel' },
      { text: 'Po, zhvendose', onPress: () => void zhvendos() },
    ]);
  }
  async function zhvendos() {
    if (!zgjedhur) return;
    const ok = await ruaj(async () => {
      await rpcSalloni('zhvendos_terminin', { termini: termini.id, fillimi_i_pare: termini.starts_at, fillimi_i_ri: zgjedhur });
    }, '');
    if (ok) { toast('Termini u zhvendos'); await refresh(); }
  }

  return (
    <>
      <FushaDates etiketa="Dita" vlera={dita} min={sot} max={shtoDite(sot, 60)} onZgjidh={(d) => ndrysho(() => setDita(d))} />
      <FushaOres etiketa="Rreth orës" vlera={ora} onZgjidh={(o) => ndrysho(() => setOra(o))} />
      {!oret && <Butoni teksti="Gjej orë të lira" iPlote dukeNgarkuar={duke} onPress={kerko} />}
      {oret && (oret.length ? <>
        <Text style={s.etiketa}>Orët e lira më afër</Text>
        <View style={s.oret}>
          {oret.map((o) => <Zgjedhja key={o.starts_at} teksti={siTekst(o.starts_at)} zgjedhur={zgjedhur === o.starts_at}
            ndalur={duke} onPress={() => setZgjedhur(o.starts_at)} />)}
        </View>
        <Butoni teksti="Zhvendos terminin" iPlote joAktiv={!zgjedhur} dukeNgarkuar={duke} onPress={pyet} />
      </> : <Mesazhi>Nuk ka orë të lira në këtë ditë dhe gjashtë ditët pas saj. Provo një datë tjetër.</Mesazhi>)}
      {!!mesazhi && <Mesazhi gabim>{mesazhi}</Mesazhi>}
    </>
  );
}

const useStilet = krijoStilet((n) => ({
  oret: { flexDirection: 'row', flexWrap: 'wrap', gap: hapesira.xs },
  etiketa: { ...tipografia.etiketa, color: n.tekstiDyte },
}));
