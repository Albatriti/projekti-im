import { Image } from 'expo-image';
import * as Picker from 'expo-image-picker';
import { useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';

import Faqja, { ButonIkone, GrupSalloni, KarteSalloni, TekstSalloni } from '@/components/salloni/KornizaSallonit';
import { Bosh, Mesazhi } from '@/components/salloni/Pjeset';
import Butoni from '@/components/ui/Butoni';
import { GALERIA, merrFotot } from '@/data/saloniPublik';
import { supabase } from '@/lib/supabase';
import { formatIFotos, mimeNgaFoto } from '@/lib/salloni/katalogu';
import { rpcSalloni, useLeximSalloni } from '@/lib/salloni/operacionet';
import { ngarkoFoton } from '@/lib/salloni/ngarkoFoton';
import { useRuaj } from '@/lib/salloni/useRuaj';
import { rrezja } from '@/theme/tokenat';

const storage = () => supabase.storage.from(GALERIA);
async function lexo(signal: AbortSignal) {
  const [foto, metadata, objektet] = await Promise.all([merrFotot(signal),
    supabase.from('salon_gallery').select('path').abortSignal(signal), storage().list('', { limit:100 })]);
  if (objektet.error || metadata.error) throw objektet.error ?? metadata.error;
  const publikuar = new Set(metadata.data?.map((r) => r.path));
  return { foto, jetim: objektet.data.filter((x) => x.id && !publikuar.has(x.name)).map((x) => x.name) };
}

export default function Galeria() {
  const lista = useLeximSalloni(lexo);
  const { duke, mesazhi, setMesazhi, ruaj } = useRuaj();
  const [zgjedhur, setZgjedhur] = useState<Picker.ImagePickerAsset | null>(null);
  const [faza, setFaza] = useState('');
  const upload = useRef<AbortController | null>(null);
  useEffect(() => () => upload.current?.abort(), []);

  async function fotoERe() {
    await ruaj(async () => {
      const picked = await Picker.launchImageLibraryAsync({ mediaTypes:['images'], base64:true, quality:1 });
      if (picked.canceled) return;
      setZgjedhur(picked.assets[0] ?? null);
    }, '');
  }

  function ngarkoZgjedhjen(foto: Picker.ImagePickerAsset) {
    void ruaj(async () => {
      if (!foto.base64 || foto.base64.length > 7_000_000) {
        setMesazhi('Zgjidh një foto JPG, PNG ose WebP deri në 5 MB.');
        throw new Error('invalid_image');
      }
      const bytes = Uint8Array.from(atob(foto.base64), (c) => c.charCodeAt(0));
      const mime = mimeNgaFoto(bytes);
      const ext = formatIFotos(mime, bytes.length);
      if (!ext) throw new Error('invalid_image');
      const random = Array.from({length:32}, () => Math.floor(Math.random()*16).toString(16)).join('');
      const path = [random.slice(0,8),random.slice(8,12),random.slice(12,16),random.slice(16,20),random.slice(20)].join('-') + '.' + ext;
      const kerkesa = new AbortController();
      upload.current = kerkesa;
      setFaza('Po ngarkohet fotoja…');
      try {
        await ngarkoFoton(path, bytes.buffer, mime, kerkesa.signal, (p) => setFaza('Po ngarkohet fotoja · ' + p + '%'));
        setFaza('Po publikohet fotoja…');
        if (kerkesa.signal.aborted) return;
        await rpcSalloni('menaxho_foton',{skedari:path,veprimi:'add'}, kerkesa.signal);
        setZgjedhur(null);
      } finally {
        upload.current = null;
        if (!kerkesa.signal.aborted) { setFaza(''); await lista.rifresko(); }
      }
    }, '');
  }
  function vepro(path: string, action: 'remove' | 'up' | 'down' | 'cleanup') {
    void ruaj(async () => {
      try {
        if (action!=='cleanup') await rpcSalloni('menaxho_foton',{skedari:path,veprimi:action});
        if (action==='remove' || action==='cleanup') {
          const result=await storage().remove([path]);
          if (result.error) throw result.error;
        }
      } finally { await lista.rifresko(); }
    }, '');
  }
  function pyetPerHeqje(path: string) {
    Alert.alert('Ta heq këtë foto?', 'Klientet nuk do ta shohin më.', [
      { text: 'Kthehu', style: 'cancel' }, { text: 'Hiqe', style: 'destructive', onPress: () => vepro(path, 'remove') },
    ]);
  }

  const foto = lista.data?.foto;
  return (
    <Faqja title="Galeria" nentitulli="Fotot e punës që i shohin klientet" mbrapa="/salloni/me-shume"
      duke={lista.duke} gabim={lista.gabim} rifresko={lista.rifresko}>
      {zgjedhur ? <KarteSalloni>
        <Image source={{ uri: zgjedhur.uri }} contentFit="contain" accessibilityLabel="Fotoja e zgjedhur" style={{ width: '100%', aspectRatio: 1.2 }} />
        <TekstSalloni>Kështu do të duket. Publikohet vetëm kur e shtyp butonin.</TekstSalloni>
        <Butoni teksti="Publiko foton" ikona="ok" dukeNgarkuar={duke} onPress={() => ngarkoZgjedhjen(zgjedhur)} />
        <Butoni teksti="Zgjidh foto" varianti="dytesor" joAktiv={duke} onPress={() => void fotoERe()} />
        <Butoni teksti="Anulo" varianti="tekst" joAktiv={duke} onPress={() => setZgjedhur(null)} />
      </KarteSalloni> : <>
        <Butoni teksti="Zgjidh foto" ikona="foto" dukeNgarkuar={duke} onPress={() => void fotoERe()} />
        <TekstSalloni>JPG, PNG ose WebP, deri në 5 MB.</TekstSalloni>
      </>}
      {!!faza && <Mesazhi>{faza}</Mesazhi>}
      {!!mesazhi && <Mesazhi gabim>{mesazhi}</Mesazhi>}
      {foto?.map((r, i) => (
        <KarteSalloni key={r.path}>
          <Image source={{ uri: r.url }} contentFit="cover" accessibilityLabel={`Fotoja ${i + 1} nga ${foto.length}`}
            style={{ width: '100%', aspectRatio: 1.4, borderRadius: rrezja.e_madhe }} />
          <GrupSalloni>
            {i > 0 && <ButonIkone ikona="lart" etiketa={`Zhvendos foton ${i + 1} më lart`} onPress={() => vepro(r.path, 'up')} />}
            {i < foto.length - 1 && <ButonIkone ikona="poshte" etiketa={`Zhvendos foton ${i + 1} më poshtë`} onPress={() => vepro(r.path, 'down')} />}
            <ButonIkone ikona="koshi" etiketa={`Hiq foton ${i + 1}`} onPress={() => pyetPerHeqje(r.path)} />
          </GrupSalloni>
        </KarteSalloni>
      ))}
      {foto?.length === 0 && !zgjedhur && <Bosh ikona="foto" titulli="Ende nuk ka foto"
        teksti="Fotot e punës janë gjëja e parë që shikon një klientje e re." />}
      {lista.data?.jetim.map((path, i) => (
        <KarteSalloni key={path}>
          <TekstSalloni>Ngarkimi {i + 1} mbeti pa u publikuar dhe zë vend kot.</TekstSalloni>
          <Butoni teksti="Fshije" joAktiv={duke} varianti="rrezik" onPress={() => vepro(path, 'cleanup')} />
        </KarteSalloni>
      ))}
    </Faqja>
  );
}
