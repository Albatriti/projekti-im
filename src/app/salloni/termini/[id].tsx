import { cmimiTerminit } from '@/lib/cmimiTerminit';
import ZhvendosTerminin from '@/components/salloni/ZhvendosTerminin';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Modal, Platform, ScrollView, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TekstSalloni } from '@/components/salloni/FaqjaESallonit';
import TerminiPamja from '@/components/salloni/TerminiPamja';
import Zgjedhja from '@/components/salloni/Zgjedhja';
import Butoni from '@/components/ui/Butoni';
import Fusha from '@/components/ui/Fusha';
import GjendjaEGabimit from '@/components/ui/GjendjaEGabimit';
import { useToast } from '@/components/ui/Toast';
import { useMundTeVeproje, useQasjaESallonit } from '@/lib/salloni/QasjaESallonit';
import { arsyejaERefuzimit, dergoVendimin, llojiIGabimit, type Vendimi } from '@/lib/salloni/terminet';
import { useKategoriteESallonit } from '@/lib/salloni/useKategoriteESallonit';
import { gabimiISallonit, rpcSalloni, useLeximSalloni } from '@/lib/salloni/operacionet';
import { useTerminetESallonit } from '@/lib/salloni/useTerminetESallonit';
import { krijoStilet, useTema } from '@/theme/Tema';
import { hapesira, rrezja, tipografia } from '@/theme/tokenat';

const arsyet = [
  'Orari nuk është i disponueshëm.',
  'Salloni është i mbyllur.',
  'Shërbimi nuk është i disponueshëm.',
  'Arsye tjetër.',
];

function etiketaECmimit(detajet: { booked_price?: number | null; current_price?: number | null }) {
  const cmimi = cmimiTerminit(detajet.booked_price, detajet.current_price);
  return cmimi.vlera ? `${cmimi.etiketa} · ${cmimi.vlera}` : cmimi.etiketa;
}

export default function DetajetETerminit() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const numer = typeof id === 'string' && /^\d+$/.test(id) ? Number(id) : NaN;
  if (!Number.isSafeInteger(numer) || numer <= 0) {
    return <Korniza><Butoni teksti="Shiko terminet" onPress={kthehu} />
      <Mesazhi>Numri i terminit është i pavlefshëm.</Mesazhi></Korniza>;
  }
  return <Detajet key={numer} id={numer} />;
}

function kthehu() {
  if (router.canGoBack()) router.back();
  else router.replace('/salloni/kerkesat');
}

function Detajet({ id }: { id: number }) {
  const stilet = useStilet();
  const n = useTema().tema.ngjyrat;
  const { qasja, provoPerseri } = useQasjaESallonit();
  const shfaqToast = useToast();
  const { terminet: [termini], duke, gabim, ngarko } = useTerminetESallonit(id);
  const kategorite = useKategoriteESallonit();
  const lexoShtese = useCallback((signal: AbortSignal) => rpcSalloni<{
    completed_at: string | null; notes: string | null; can_complete: boolean; booked_price?: number | null; current_price?: number | null;
  } | null>('detajet_shtese_te_terminit', { termini_id: id }, signal), [id]);
  const shtese = useLeximSalloni(lexoShtese, true);
  const [dukePerfunduar, setDukePerfunduar] = useState(false);
  const mundTeVeproje = useMundTeVeproje();
  const bllokimi = useRef(false);
  const [dukeVendosur, setDukeVendosur] = useState<Vendimi | null>(null);
  const [gabimi, setGabimi] = useState('');
  const [zhvendos, setZhvendos] = useState(false);
  const [refuzimi, setRefuzimi] = useState(false);
  const [arsyeja, setArsyeja] = useState('');
  const [shpjegimi, setShpjegimi] = useState('');
  const arsyejaPlote = arsyejaERefuzimit(arsyeja, shpjegimi);
  const veprime = termini?.status === 'ne_pritje' && !duke && !gabim;

  async function vendos(vendimi: Vendimi) {
    if (!mundTeVeproje() || !veprime || bllokimi.current || (vendimi === 'refuzuar' && (!arsyeja || arsyejaPlote.length > 300))) return;
    setDukeVendosur(vendimi);
    setGabimi('');
    try {
      if (!await dergoVendimin(bllokimi, id, vendimi, vendimi === 'refuzuar' ? arsyejaPlote : undefined)) return;
      setRefuzimi(false);
      shfaqToast(vendimi === 'konfirmuar' ? 'Termini u konfirmua.' : 'Termini u refuzua.');
      await ngarko('rifreskim');
    } catch (e) {
      const lloji = llojiIGabimit(e);
      if (lloji === 'qasja') {
        setRefuzimi(false);
        provoPerseri();
      } else if (lloji === 'konflikt') {
        setRefuzimi(false);
        setGabimi('Termini ka ndryshuar. Vendimi yt nuk u ruajt.');
        await ngarko('rifreskim');
      } else {
        setGabimi('Vendimi nuk u ruajt. Kontrollo orarin dhe lidhjen, pastaj provo përsëri.');
      }
    } finally {
      setDukeVendosur(null);
    }
  }

  async function perfundo() {
    if (!mundTeVeproje() || bllokimi.current) return;
    bllokimi.current = true;
    setDukePerfunduar(true);
    setGabimi('');
    try {
      await rpcSalloni('kryej_terminin', { termini_id: id });
      shfaqToast('Termini u përfundua.');
      await shtese.rifresko();
    } catch (e) {
      if (llojiIGabimit(e) === 'qasja') provoPerseri();
      else { setGabimi(gabimiISallonit(e)); await shtese.rifresko(); }
    } finally {
      bllokimi.current = false;
      setDukePerfunduar(false);
    }
  }

  function pyetPerKonfirmim() {
    if (!termini || bllokimi.current) return;
    const fillimi = new Date(termini.starts_at);
    const fundi = new Date(termini.ends_at);
    Alert.alert('Konfirmo terminin?', `${termini.service_name}\n${fillimi.toLocaleString()} – ${fundi.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`, [
      { text: 'Kthehu', style: 'cancel' },
      { text: 'Konfirmo', onPress: () => void vendos('konfirmuar') },
    ]);
  }

  function mbyllRefuzimin() {
    if (!bllokimi.current && !dukeVendosur) setRefuzimi(false);
  }

  return (
    <Korniza>
      <Butoni teksti="Kthehu" varianti="tekst" joAktiv={dukeVendosur !== null} onPress={kthehu} />
      <Text style={stilet.titulli} accessibilityRole="header">Detajet e terminit</Text>
      {duke && <ActivityIndicator color={n.kryesorja} accessibilityLabel="Po ngarkohet termini" />}
      {gabim && <GjendjaEGabimit titulli="Termini nuk u ngarkua"
        gabimi="Kontrollo lidhjen dhe provo përsëri." onProvo={() => void ngarko('rifreskim')} />}
      {termini && <TerminiPamja completed={!!shtese.data?.completed_at} shfaqKrijimin termini={termini} kategoria={kategorite.find((k) => k.id === termini.category_id)?.name} />}
      {!!shtese.data?.notes && <Mesazhi>{'Shënim privat · ' + shtese.data.notes}</Mesazhi>}
      {shtese.data && <TekstSalloni>{etiketaECmimit(shtese.data)}</TekstSalloni>}
      {shtese.data?.can_complete && <Butoni teksti="Shëno si të përfunduar"
          dukeNgarkuar={dukePerfunduar} onPress={() => Alert.alert('Përfundo terminin?', undefined, [
            { text: 'Kthehu', style: 'cancel' }, { text: 'Përfundo', onPress: () => void perfundo() },
          ])} />}
      {!termini && !gabim && !duke && <Mesazhi>Termini nuk u gjet.</Mesazhi>}
      {!refuzimi && !!gabimi && <Mesazhi>{gabimi}</Mesazhi>}
      {termini && !duke && !gabim && (!shtese.data?.can_complete) && !shtese.data?.completed_at &&
        (termini.status === 'ne_pritje' || termini.status === 'konfirmuar') && <>
        <Butoni teksti={zhvendos ? 'Fshih alternativat' : 'Zhvendos terminin'} varianti="dytesor" onPress={() => setZhvendos(!zhvendos)} />
        {zhvendos && <ZhvendosTerminin termini={termini} refresh={async () => {setZhvendos(false);await ngarko('rifreskim');}} />}
      </>}
      {veprime && <>
        <Butoni teksti="Konfirmo terminin" joAktiv={dukeVendosur !== null}
          dukeNgarkuar={dukeVendosur === 'konfirmuar'} onPress={pyetPerKonfirmim} />
        <Butoni teksti="Refuzo terminin" varianti="rrezik" joAktiv={dukeVendosur !== null}
          onPress={() => { setGabimi(''); setRefuzimi(true); }} />
      </>}
      <Modal visible={refuzimi && qasja === 'pronari'} transparent animationType="slide" onRequestClose={mbyllRefuzimin}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={stilet.mbulesa}>
          <SafeAreaView edges={['bottom']} style={stilet.paneli} accessibilityViewIsModal>
            <ScrollView contentContainerStyle={stilet.permbajtja} keyboardShouldPersistTaps="handled">
              <Text style={stilet.titulli} accessibilityRole="header">Refuzo terminin</Text>
              <Mesazhi>Arsyeja ruhet privatisht në sallon.</Mesazhi>
              {arsyet.map((a) => <Zgjedhja key={a} teksti={a} zgjedhur={arsyeja === a}
                ndalur={dukeVendosur !== null} onPress={() => setArsyeja(a)} />)}
              <Fusha etiketa="Shpjegim (opsional)" multiline value={shpjegimi}
                editable={!dukeVendosur} maxLength={260} onChangeText={setShpjegimi} />
              {!!gabimi && <Mesazhi>{gabimi}</Mesazhi>}
              <Butoni teksti="Refuzo" varianti="rrezik" dukeNgarkuar={dukeVendosur === 'refuzuar'}
                joAktiv={!arsyeja || !veprime || !!dukeVendosur} onPress={() => void vendos('refuzuar')} />
              <Butoni teksti="Kthehu" varianti="tekst" joAktiv={!!dukeVendosur} onPress={mbyllRefuzimin} />
            </ScrollView>
          </SafeAreaView>
        </KeyboardAvoidingView>
      </Modal>
    </Korniza>
  );
}

function Korniza({ children }: { children: React.ReactNode }) {
  const stilet = useStilet();
  return <SafeAreaView style={stilet.ekrani}><ScrollView contentContainerStyle={stilet.permbajtja}>{children}</ScrollView></SafeAreaView>;
}

function Mesazhi({ children }: { children: string }) {
  return <Text accessibilityLiveRegion="polite" style={useStilet().teksti}>{children}</Text>;
}

const useStilet = krijoStilet((n) => ({
  ekrani: { flex: 1, backgroundColor: n.sfondi },
  permbajtja: { padding: hapesira.m, gap: hapesira.m },
  titulli: { ...tipografia.titulliEkranit, color: n.teksti },
  teksti: { ...tipografia.teksti, color: n.tekstiDyte },
  mbulesa: { flex: 1, justifyContent: 'flex-end', backgroundColor: n.erresimiIFotos },
  paneli: { maxHeight: '92%', backgroundColor: n.sfondi, borderTopLeftRadius: rrezja.mesatare, borderTopRightRadius: rrezja.mesatare },
}));
