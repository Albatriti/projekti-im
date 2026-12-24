import { Image } from 'expo-image';
import * as Picker from 'expo-image-picker';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

import Faqja, { GrupSalloni, KarteSalloni, TekstSalloni } from '@/components/salloni/FaqjaESallonit';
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
    });
  }
  return <Faqja title="Galeria" duke={lista.duke} gabim={lista.gabim} rifresko={lista.rifresko}>
    <Butoni teksti="Kthehu" varianti="tekst" onPress={() => router.replace('/salloni/me-shume')} />
    <Butoni teksti="Zgjidh foto" dukeNgarkuar={duke} onPress={() => void fotoERe()} />
    {zgjedhur && <KarteSalloni>
      <Image source={{ uri: zgjedhur.uri }} contentFit="contain" accessibilityLabel="Fotoja e zgjedhur"
        style={{ width: '100%', aspectRatio: 1.6 }} />
      <Butoni teksti="Publiko foton" joAktiv={duke} onPress={() => ngarkoZgjedhjen(zgjedhur)} />
      <Butoni teksti="Anulo zgjedhjen" varianti="tekst" joAktiv={duke} onPress={() => setZgjedhur(null)} />
    </KarteSalloni>}
    <TekstSalloni>JPG, PNG ose WebP · deri në 5 MB.</TekstSalloni>
    {!!faza && <TekstSalloni>{faza}</TekstSalloni>}
    {!!mesazhi && <TekstSalloni>{mesazhi}</TekstSalloni>}
    {lista.data?.foto.map((r,i,all) => <KarteSalloni key={r.path}>
      <Image source={{uri:r.url}} contentFit="cover" accessibilityLabel={'Fotoja ' + (i+1)}
        style={{width:'100%',aspectRatio:1.6,borderRadius:rrezja.mesatare}} />
      <GrupSalloni>
        <Butoni teksti="Lart" varianti="tekst" joAktiv={duke || i===0} onPress={() => vepro(r.path,'up')} />
        <Butoni teksti="Poshtë" varianti="tekst" joAktiv={duke || i===all.length-1} onPress={() => vepro(r.path,'down')} />
        <Butoni teksti="Hiq foton" varianti="rrezik" joAktiv={duke} onPress={() => vepro(r.path,'remove')} />
      </GrupSalloni>
    </KarteSalloni>)}
    {lista.data?.foto.length===0 && <TekstSalloni>Ende nuk ka foto të publikuara.</TekstSalloni>}
    {lista.data?.jetim.map((path,i) => <KarteSalloni key={path}>
      <TekstSalloni>Skedar i papublikuar {i+1}</TekstSalloni>
      <Butoni teksti="Pastro skedarin" joAktiv={duke} varianti="rrezik" onPress={() => vepro(path,'cleanup')} />
    </KarteSalloni>)}
  </Faqja>;
}
