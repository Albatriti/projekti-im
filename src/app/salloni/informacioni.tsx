import { useState } from 'react';

import Faqja from '@/components/salloni/KornizaSallonit';
import { Mesazhi } from '@/components/salloni/Pjeset';
import Butoni from '@/components/ui/Butoni';
import Fusha from '@/components/ui/Fusha';
import { useToast } from '@/components/ui/Toast';
import { salloni } from '@/constants/salloni';
import { merrInfoSalloni, type InfoSalloni } from '@/data/saloniPublik';
import { useInformacioninPublik } from '@/lib/InformacioniPublik';
import { rpcSalloni, useLeximSalloni } from '@/lib/salloni/operacionet';
import { useRuaj } from '@/lib/salloni/useRuaj';

export default function Informacioni() {
  const { rifresko } = useInformacioninPublik();
  const info = useLeximSalloni(merrInfoSalloni);
  const toast = useToast();
  const [ndryshimet, setNdryshimet] = useState<Partial<InfoSalloni>>({});
  const vlerat = { name: salloni.emri, description: salloni.pershkrimi ?? '', address: salloni.adresa ?? '', ...info.data, ...ndryshimet };
  const { duke, mesazhi, ruaj } = useRuaj();
  const kaNdryshime = Object.keys(ndryshimet).length > 0;

  async function ruajInformacionin() {
    const ok = await ruaj(async () => {
      await rpcSalloni('ruaj_informacionin', { emri: vlerat.name, pershkrimi: vlerat.description, adresa: vlerat.address });
      await Promise.all([info.rifresko(), rifresko(true)]);
    }, '');
    if (ok) { setNdryshimet({}); toast('Informacioni u ruajt'); }
  }

  return (
    <Faqja title="Informacioni" nentitulli="Kështu e shohin klientet sallonin" mbrapa="/salloni/me-shume"
      duke={info.duke} gabim={info.gabim} skelet={info.data === undefined} rifresko={info.rifresko}
      poshte={<Butoni teksti="Ruaj" style={{ flex: 1 }} dukeNgarkuar={duke} joAktiv={!kaNdryshime || vlerat.name.trim().length < 2 || info.data === undefined}
        onPress={() => void ruajInformacionin()} />}>
      <Fusha etiketa="Emri i sallonit" ikona="salloni" value={vlerat.name} maxLength={80} onChangeText={(name) => setNdryshimet({ ...ndryshimet, name })}
        gabimi={vlerat.name.trim().length < 2 ? 'Shkruaj emrin e sallonit.' : null} />
      <Fusha etiketa="Përshkrimi" value={vlerat.description} maxLength={600} multiline onChangeText={(description) => setNdryshimet({ ...ndryshimet, description })}
        ndihma={`${vlerat.description.length} nga 600 shkronja`} />
      <Fusha etiketa="Adresa" ikona="vendi" value={vlerat.address} maxLength={160} onChangeText={(address) => setNdryshimet({ ...ndryshimet, address })} />
      {!!mesazhi && <Mesazhi gabim>{mesazhi}</Mesazhi>}
    </Faqja>
  );
}
