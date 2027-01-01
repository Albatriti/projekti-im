import { useInformacioninPublik } from '@/lib/InformacioniPublik';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { cmimiTerminit } from '@/lib/cmimiTerminit';
import { Ikona, type EmriIkones } from '@/components/Ikona';
import Butoni from '@/components/ui/Butoni';
import { Yjet } from '@/components/vleresimet/Yjet';
import { salloni } from '@/constants/salloni';
import type { MbylljaETerminit, Termini } from '@/data/api';
import type { VleresimiIm } from '@/data/vleresimet';
import { dataShkurt, emriDites, kohezgjatja, ora } from '@/lib/koha';
import { hapLidhjen, lidhjaEKalendarit } from '@/lib/lidhjet';
import { pamjaEKategorise } from '@/theme/kategorite';
import { krijoStilet, useTema } from '@/theme/Tema';
import { fontet, hapesira, rrezja, tipografia } from '@/theme/tokenat';

import { arsyejaPerKlienten, shpjegimiIMbylljes } from './mbyllja';
import { mundTeAnulohet, pamjaETerminit } from './statusi';

// Përmbajtja e panelit me detajet e një termini. Anulimi ka hapin e vet të konfirmimit
// brenda panelit (jo Alert), që të shihet qartë çfarë po anulon.
export default function DetajetETerminit({
  t,
  vizita,
  mbyllja,
  tani,
  dukeAnuluar,
  vleresimi,
  onVlereso,
  pretKryerjen,
  shenimi,
  onNdrysho,
  onAnulo,
  onRezervoPerseri,
  onMbyll,
}: {
  t: Termini;
  /** Shërbimet e tjera aktive që u rezervuan bashkë me këtë. */
  vizita: Termini[];
  mbyllja?: MbylljaETerminit;
  tani: number;
  dukeAnuluar: boolean;
  vleresimi?: VleresimiIm;
  /** Vetëm kur termini është kryer. */
  onVlereso?: () => void;
  /** Termini ka kaluar, por salloni ende s'e ka shënuar si të kryer. */
  pretKryerjen?: boolean;
  /** Çfarë i shkroi klientja sallonit kur rezervoi. */
  shenimi?: string;
  /** Mungon kur databaza ende s'e ka ndryshimin e orës. */
  onNdrysho?: () => void;
  onAnulo: () => void;
  onRezervoPerseri: () => void;
  onMbyll: () => void;
}) {
  const styles = useStilet();
  const { tema } = useTema();
  const n = tema.ngjyrat;
  const [poPyet, setPoPyet] = useState(false);

  const fillimi = new Date(t.starts_at);
  const fundi = new Date(t.ends_at);
  const minuta = Math.round((fundi.getTime() - fillimi.getTime()) / 60_000);
  const s = pamjaETerminit(t, n, tani);
  const pamja = pamjaEKategorise(t.services?.categories?.name, tema);
  const { emri } = useInformacioninPublik();
  const cmimi = cmimiTerminit(t.booked_price, t.services?.price);
  const arsyeja = arsyejaPerKlienten(mbyllja?.reason ?? null);
  const anulohet = mundTeAnulohet(t.status, t.starts_at, tani);

  function shtoNeKalendar() {
    const lidhja = lidhjaEKalendarit({
      titulli: `${t.services?.name ?? 'Termin'} · ${emri}`,
      vendi: [emri, salloni.adresa, salloni.qyteti].filter(Boolean).join(', '),
      fillimi: t.starts_at,
      fundi: t.ends_at,
    });
    void hapLidhjen([lidhja], 'Kalendari nuk u hap', 'Terminin e gjen gjithmonë këtu, te Terminet.');
  }

  if (poPyet) {
    return (
      <View style={styles.pyetja}>
        <View style={[styles.rrethi, { backgroundColor: n.gabimSfondi }]}>
          <Ikona emri="x" ngjyra={n.gabim} madhesia={28} />
        </View>
        <Text style={styles.titulli} accessibilityRole="header">
          Ta anulojmë terminin?
        </Text>
        <Text style={styles.pyetjaTeksti}>
          {t.services?.name ?? 'Shërbimi'}, {emriDites(fillimi).toLowerCase()} {dataShkurt(fillimi)} në{' '}
          {ora(fillimi)}. Ora lirohet për klientet e tjera dhe anulimi nuk kthehet mbrapsht.
          {vizita.length > 0 && ' Shërbimet e tjera të kësaj vizite mbeten.'}
        </Text>
        <View style={styles.butonat}>
          <Butoni teksti="Po, anuloje" varianti="rrezik" iPlote dukeNgarkuar={dukeAnuluar} onPress={onAnulo} />
          <Butoni teksti="Jo, mbaje" varianti="dytesor" iPlote onPress={() => setPoPyet(false)} />
        </View>
      </View>
    );
  }

  return (
    // Në telefona të vegjël detajet lëvizin, që butonat të mos priten poshtë.
    <ScrollView style={styles.lista} showsVerticalScrollIndicator={false}>
      <View style={styles.koka}>
        <View style={[styles.ikona, { backgroundColor: pamja.sfondi }]}>
          <Ikona emri={pamja.ikona} ngjyra={pamja.ngjyra} madhesia={22} />
        </View>
        <View style={styles.kokaMesi}>
          {t.services?.categories?.name && (
            <Text style={[styles.kategoria, { color: pamja.ngjyra }]}>{t.services.categories.name}</Text>
          )}
          <Text style={styles.titulli} accessibilityRole="header">
            {t.services?.name ?? 'Shërbim'}
          </Text>
        </View>
      </View>

      <View style={[styles.statusi, { backgroundColor: s.sfondi }]}>
        <Ikona emri={s.ikona} ngjyra={s.ngjyra} madhesia={18} />
        <View style={styles.statusiMesi}>
          <Text style={[styles.statusiTitulli, { color: s.ngjyra }]}>{s.teksti}</Text>
          <Text style={styles.statusiTeksti}>{shpjegimiIMbylljes(mbyllja, t.status) ?? s.shpjegimi}</Text>
          {arsyeja && (
            <Text style={styles.statusiTeksti}>
              <Text style={styles.arsyeja}>Arsyeja: </Text>
              {arsyeja}
            </Text>
          )}
        </View>
      </View>

      <View style={styles.rreshtat}>
        <Rreshti ikona="kalendari" titulli="Dita" vlera={`${emriDites(fillimi)}, ${dataShkurt(fillimi)}`} />
        <Rreshti ikona="ora" titulli="Ora" vlera={`${ora(fillimi)} – ${ora(fundi)}`} />
        <Rreshti ikona="shkendija" titulli="Kohëzgjatja" vlera={kohezgjatja(minuta)} />
        <Rreshti ikona="salloni" titulli={cmimi.etiketa} vlera={cmimi.vlera ?? '—'} />
        <Rreshti ikona="vendi" titulli="Vendi" vlera={`${emri}, ${salloni.qyteti}`} />
        {vizita.length > 0 && (
          <Rreshti ikona="plus" titulli="Bashkë me"
            vlera={[...vizita].sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at))
              .map((x) => `${x.services?.name ?? 'Shërbim'}, ${ora(new Date(x.starts_at))}`).join('\n')} />
        )}
        {!!shenimi && <Rreshti ikona="info" titulli="Shënimi yt" vlera={shenimi} />}
      </View>

      {vleresimi && (
        <View style={styles.vleresimi}>
          <Yjet sa={vleresimi.stars} />
          <Text style={styles.statusiTeksti}>{vleresimi.comment ?? 'Vlerësimi yt'}</Text>
        </View>
      )}

      {pretKryerjen && (
        <Text style={[styles.statusiTeksti, styles.vleresimi]}>Mund ta vlerësosh vizitën sapo salloni ta shënojë si të kryer.</Text>
      )}

      <View style={styles.butonat}>
        {onVlereso && (
          <Butoni teksti={vleresimi ? 'Ndrysho vlerësimin' : 'Vlerëso vizitën'} ikona="ylli"
            varianti={vleresimi ? 'dytesor' : 'kryesor'} iPlote onPress={onVlereso} />
        )}
        {anulohet && onNdrysho && (
          <Butoni teksti="Ndrysho ditën ose orën" ikona="ora" varianti="dytesor" iPlote onPress={onNdrysho} />
        )}
        {anulohet && t.status === 'konfirmuar' && (
          <Butoni teksti="Shto në kalendar" ikona="kalendari" varianti="dytesor" iPlote onPress={shtoNeKalendar} />
        )}
        {anulohet ? (
          <Butoni teksti="Anulo terminin" varianti="rrezik" iPlote onPress={() => setPoPyet(true)} />
        ) : (
          <Butoni teksti="Rezervo përsëri" ikona="kalendari" iPlote varianti={onVlereso && !vleresimi ? 'dytesor' : 'kryesor'} onPress={onRezervoPerseri} />
        )}
        <Butoni teksti="Mbyll" varianti="tekst" iPlote onPress={onMbyll} />
      </View>
    </ScrollView>
  );
}

function Rreshti({ ikona, titulli, vlera }: { ikona: EmriIkones; titulli: string; vlera: string }) {
  const styles = useStilet();
  const n = useTema().tema.ngjyrat;
  return (
    <View style={styles.rreshti}>
      <Ikona emri={ikona} ngjyra={n.tekstiDyte} madhesia={18} />
      <Text style={styles.rreshtiTitulli}>{titulli}</Text>
      <Text style={styles.rreshtiVlera}>{vlera}</Text>
    </View>
  );
}

const useStilet = krijoStilet((n) => ({
  lista: { flexGrow: 0 },
  koka: { flexDirection: 'row', alignItems: 'center', gap: hapesira.m },
  ikona: { width: 44, height: 44, borderRadius: rrezja.mesatare, alignItems: 'center', justifyContent: 'center' },
  kokaMesi: { flex: 1, gap: hapesira.xxs },
  kategoria: { ...tipografia.mbititull, textTransform: 'uppercase' },
  titulli: { ...tipografia.titulliSeksionit, color: n.teksti },
  statusi: {
    flexDirection: 'row',
    gap: hapesira.s,
    marginTop: hapesira.l,
    padding: hapesira.m,
    borderRadius: rrezja.e_madhe,
  },
  statusiMesi: { flex: 1, gap: hapesira.xxs },
  statusiTitulli: { fontFamily: fontet.iTrashe, fontSize: 15 },
  statusiTeksti: { ...tipografia.pershkrimi, color: n.teksti },
  arsyeja: { fontFamily: fontet.iTrashe },
  rreshtat: { gap: hapesira.s, marginTop: hapesira.l },
  rreshti: { flexDirection: 'row', alignItems: 'center', gap: hapesira.s },
  rreshtiTitulli: { ...tipografia.pershkrimi, color: n.tekstiDyte, width: 92 },
  rreshtiVlera: { flex: 1, fontFamily: fontet.gjysmeITrashe, fontSize: 15, color: n.teksti },
  vleresimi: { gap: hapesira.xs, marginTop: hapesira.l },
  butonat: { gap: hapesira.xs, marginTop: hapesira.xl },
  pyetja: { alignItems: 'center', gap: hapesira.s },
  rrethi: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  pyetjaTeksti: { ...tipografia.teksti, color: n.tekstiDyte, textAlign: 'center' },
}));
