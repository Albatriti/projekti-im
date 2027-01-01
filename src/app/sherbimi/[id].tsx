import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Ikona, type EmriIkones } from '@/components/Ikona';
import RreshtiSherbimit from '@/components/RreshtiSherbimit';
import ZemraEPreferuar from '@/components/ZemraEPreferuar';
import Butoni from '@/components/ui/Butoni';
import GjendjaEGabimit from '@/components/ui/GjendjaEGabimit';
import { Skeleton } from '@/components/ui/Skeleton';
import TitulliSeksionit from '@/components/ui/TitulliSeksionit';
import { KartaVleresimit, Mesatarja } from '@/components/vleresimet/PjesetEVleresimeve';
import { merrSherbimet, merrSherbimin, type Sherbimi, type SherbimiMeKategori } from '@/data/api';
import { merrVleresimet, type Vleresimet } from '@/data/vleresimet';
import { neShqip } from '@/lib/gabimet';
import { formatoEuro } from '@/lib/cmimiTerminit';
import { kohezgjatja } from '@/lib/koha';
import { pamjaEKategorise } from '@/theme/kategorite';
import { krijoStilet, useTema } from '@/theme/Tema';
import { fontet, hapesira, rrezja, tipografia } from '@/theme/tokenat';

// Detajet e një shërbimi. Shihet pa llogari. Tregon vetëm të dhëna të vërteta nga databaza
// (emri, kategoria, kohëzgjatja, çmimi); përshkrim do të ketë kur ta japë salloni.
export default function DetajetESherbimit() {
  const styles = useStilet();
  const { tema } = useTema();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [sherbimi, setSherbimi] = useState<SherbimiMeKategori | null>(null);
  const [teNgjashme, setTeNgjashme] = useState<Sherbimi[]>([]);
  const [vleresimet, setVleresimet] = useState<Vleresimet | null>(null);
  const [gabimi, setGabimi] = useState<string | null>(null);

  const ngarko = useCallback(() => {
    Promise.all([merrSherbimin(Number(id)), merrSherbimet()])
      .then(([s, te]) => {
        setSherbimi(s);
        setTeNgjashme(te.filter((t) => t.category_id === s.category_id && t.id !== s.id));
        setGabimi(null);
      })
      .catch((e) => setGabimi(neShqip(e)));
    void merrVleresimet({ sherbimi: Number(id), sa: 2 }).then(setVleresimet).catch(() => {});
  }, [id]);

  useEffect(ngarko, [ngarko]);

  if (gabimi) {
    return (
      <View style={styles.ekrani}>
        <GjendjaEGabimit
          titulli="Nuk u ngarkua shërbimi"
          gabimi={gabimi}
          onProvo={() => {
            setGabimi(null);
            ngarko();
          }}
        />
      </View>
    );
  }
  if (!sherbimi) {
    return (
      <View style={[styles.ekrani, styles.permbajtja]} accessible accessibilityLabel="Duke u ngarkuar">
        <Skeleton gjeresia={76} lartesia={76} rrezja={24} />
        <Skeleton gjeresia="30%" lartesia={12} style={styles.ngarkimi} />
        <Skeleton gjeresia="75%" lartesia={36} style={styles.ngarkimi} />
      </View>
    );
  }

  const kategoria = sherbimi.categories?.name;
  const pamja = pamjaEKategorise(kategoria, tema);

  return (
    <View style={styles.ekrani}>
      <ScrollView contentContainerStyle={styles.permbajtja}>
        <View style={styles.kokaRreshti}>
          <View style={[styles.ikona, { backgroundColor: pamja.sfondi }]}>
            <Ikona emri={pamja.ikona} ngjyra={pamja.ngjyra} madhesia={34} />
          </View>
          <ZemraEPreferuar serviceId={sherbimi.id} emri={sherbimi.name} />
        </View>
        {kategoria && <Text style={[styles.kategoria, { color: pamja.ngjyra }]}>{kategoria}</Text>}
        <Text style={styles.emri} accessibilityRole="header">
          {sherbimi.name}
        </Text>

        {!!sherbimi.description && <Text style={styles.pershkrimi}>{sherbimi.description}</Text>}
        <View style={styles.faktet}>
          <Fakti ikona="ora" titulli="Kohëzgjatja" vlera={kohezgjatja(sherbimi.duration_min)} />
          <Fakti ikona="shkendija" titulli="Çmimi" vlera={formatoEuro(sherbimi.price)} />
        </View>

        <TitulliSeksionit titulli="Si rezervohet" />
        <View style={styles.hapat}>
          <Hapi numri={1} teksti="Zgjidh ditën dhe një orë të lirë." />
          <Hapi numri={2} teksti="Dërgo kërkesën. Pagesa bëhet në sallon." />
          <Hapi numri={3} teksti="Salloni e konfirmon terminin. Statusin e sheh te Terminet." />
        </View>

        {!!vleresimet?.count && (
          <>
            <TitulliSeksionit
              titulli="Vlerësimet"
              veprimi={vleresimet.count > vleresimet.list.length ? 'Të gjitha' : undefined}
              onVeprimi={() => router.push({ pathname: '/vleresimet', params: { sherbimi: String(sherbimi.id), emri: sherbimi.name } })}
            />
            <Mesatarja v={vleresimet} />
            {vleresimet.list.map((v) => <KartaVleresimit key={v.id} v={v} meSherbimin={false} />)}
          </>
        )}

        {teNgjashme.length > 0 && (
          <>
            <TitulliSeksionit titulli={`Të tjera në ${kategoria ?? 'këtë kategori'}`} />
            {teNgjashme.map((s, i) => (
              <RreshtiSherbimit
                key={s.id}
                emri={s.name}
                kategoria={kategoria}
                minuta={s.duration_min}
                cmimi={s.price}
                iFundit={i === teNgjashme.length - 1}
                onPress={() => router.push(`/sherbimi/${s.id}`)}
              />
            ))}
          </>
        )}
      </ScrollView>

      {/* Paneli poshtë: çmimi dhe veprimi kryesor, gjithmonë i dukshëm */}
      <SafeAreaView edges={['bottom']} style={styles.paneliJashte}>
        <View style={styles.paneli}>
          <View style={styles.paneliMesi}>
            <Text style={styles.paneliCmimi}>{formatoEuro(sherbimi.price)}</Text>
            <Text style={styles.paneliKoha}>{kohezgjatja(sherbimi.duration_min)}</Text>
          </View>
          <Butoni teksti="Zgjidh orën" ikona="kalendari" onPress={() => router.push(`/rezervo/${sherbimi.id}`)} />
        </View>
      </SafeAreaView>
    </View>
  );
}

function Fakti({ ikona, titulli, vlera }: { ikona: EmriIkones; titulli: string; vlera: string }) {
  const styles = useStilet();
  const n = useTema().tema.ngjyrat;
  return (
    <View style={styles.fakti}>
      <Ikona emri={ikona} ngjyra={n.kryesorja} madhesia={18} />
      <Text style={styles.faktiTitulli}>{titulli}</Text>
      <Text style={styles.faktiVlera}>{vlera}</Text>
    </View>
  );
}

function Hapi({ numri, teksti }: { numri: number; teksti: string }) {
  const styles = useStilet();
  return (
    <View style={styles.hapi}>
      <View style={styles.hapiNumri}>
        <Text style={styles.hapiNumriTeksti}>{numri}</Text>
      </View>
      <Text style={styles.hapiTeksti}>{teksti}</Text>
    </View>
  );
}

const useStilet = krijoStilet((n) => ({
  ekrani: { flex: 1, backgroundColor: n.sfondi },
  permbajtja: { padding: hapesira.l, paddingBottom: hapesira.xxxl },
  ngarkimi: { marginTop: hapesira.s },
  gabimi: { ...tipografia.gabimi, color: n.gabim, padding: hapesira.l },
  kokaRreshti: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  ikona: {
    width: 76,
    height: 76,
    borderRadius: rrezja.shume_e_madhe,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: hapesira.m,
  },
  kategoria: { ...tipografia.mbititull, textTransform: 'uppercase' },
  emri: { ...tipografia.hero, color: n.teksti, marginTop: hapesira.xxs },
  pershkrimi: { ...tipografia.teksti, color: n.tekstiDyte, marginTop: hapesira.s },
  faktet: { flexDirection: 'row', gap: hapesira.s, marginTop: hapesira.xl },
  fakti: {
    flex: 1,
    gap: hapesira.xxs,
    padding: hapesira.m,
    borderRadius: rrezja.e_madhe,
    backgroundColor: n.siperfaqja,
    borderWidth: 1,
    borderColor: n.kufiri,
  },
  faktiTitulli: { ...tipografia.etiketa, color: n.tekstiZbehte, marginTop: hapesira.xxs },
  faktiVlera: { ...tipografia.cmimi, color: n.teksti },
  hapat: { gap: hapesira.s },
  hapi: { flexDirection: 'row', alignItems: 'center', gap: hapesira.s },
  hapiNumri: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: n.kryesorjaEButë,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hapiNumriTeksti: { fontFamily: fontet.iTrashe, fontSize: 13, color: n.kryesorja },
  hapiTeksti: { flex: 1, ...tipografia.pershkrimi, color: n.teksti },
  paneliJashte: { backgroundColor: n.siperfaqja, borderTopWidth: 1, borderTopColor: n.kufiri },
  paneli: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: hapesira.m,
    paddingHorizontal: hapesira.l,
    paddingVertical: hapesira.s,
  },
  paneliMesi: { flex: 1 },
  paneliCmimi: { ...tipografia.cmimi, color: n.teksti },
  paneliKoha: { ...tipografia.etiketa, color: n.tekstiDyte },
}));
