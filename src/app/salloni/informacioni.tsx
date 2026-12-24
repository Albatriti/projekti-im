import { useInformacioninPublik } from '@/lib/InformacioniPublik';
import { router } from 'expo-router';
import { useState } from 'react';

import Faqja, { TekstSalloni } from '@/components/salloni/FaqjaESallonit';
import Butoni from '@/components/ui/Butoni';
import Fusha from '@/components/ui/Fusha';
import { salloni } from '@/constants/salloni';
import { merrInfoSalloni, type InfoSalloni } from '@/data/saloniPublik';
import { rpcSalloni, useLeximSalloni } from '@/lib/salloni/operacionet';
import { useRuaj } from '@/lib/salloni/useRuaj';

export default function Informacioni() {
  const { rifresko } = useInformacioninPublik();
  const info = useLeximSalloni(merrInfoSalloni);
  const [edited, setEdited] = useState<Partial<InfoSalloni>>({});
  const values = { name:salloni.emri, description:salloni.pershkrimi ?? '', address:salloni.adresa ?? '', ...info.data, ...edited };
  const { duke, mesazhi, ruaj } = useRuaj();
  return <Faqja title="Informacioni i sallonit" duke={info.duke} gabim={info.gabim} rifresko={info.rifresko}>
    <Butoni teksti="Kthehu" varianti="tekst" onPress={() => router.replace('/salloni/me-shume')} />
    <TekstSalloni>Këto të dhëna shfaqen në faqen e klientëve.</TekstSalloni>
    <Fusha etiketa="Emri" value={values.name} maxLength={80} onChangeText={(name) => setEdited({...edited,name})} />
    <Fusha etiketa="Përshkrimi" value={values.description} maxLength={600} multiline onChangeText={(description) => setEdited({...edited,description})} />
    <Fusha etiketa="Adresa" value={values.address} maxLength={160} onChangeText={(address) => setEdited({...edited,address})} />
    <Butoni teksti="Ruaj" dukeNgarkuar={duke} joAktiv={values.name.trim().length<2 || info.duke} onPress={() => void ruaj(async () => {
      await rpcSalloni('ruaj_informacionin',{emri:values.name,pershkrimi:values.description,adresa:values.address});
      await Promise.all([info.rifresko(), rifresko(true)]);setEdited({});
    })} />
    {!!mesazhi && <TekstSalloni>{mesazhi}</TekstSalloni>}
  </Faqja>;
}
