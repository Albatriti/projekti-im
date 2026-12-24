import { router } from 'expo-router';

import EkraniIQasjes from '@/components/salloni/EkraniIQasjes';
import Butoni from '@/components/ui/Butoni';
import { useQasjaESallonit } from '@/lib/salloni/QasjaESallonit';
import type { GjendjaEQasjes } from '@/lib/salloni/qasja';

const mesazhet: Record<GjendjaEQasjes, string> = {
  dukeKontrolluar: 'Po kontrollohet qasja…',
  pronari: 'Qasja e pronarit u verifikua.',
  paLeje: 'Kjo llogari nuk ka qasje për menaxhimin e sallonit.',
  paSesion: 'Hyr me llogarinë e autorizuar të sallonit.',
  gabim: 'Qasja nuk u verifikua. Kontrollo lidhjen ose hyr përsëri nga Profili.',
};

export default function HyrjaESallonit() {
  const { qasja, provoPerseri } = useQasjaESallonit();

  return (
    <EkraniIQasjes pershkrimi={mesazhet[qasja]}>
      {qasja === 'paSesion' && <Butoni teksti="Hyr" onPress={() => router.push('/hyrja')} />}
      {qasja === 'pronari' && (
        <Butoni teksti="Hap zonën e pronarit" onPress={() => router.push('/salloni/permbledhje')} />
      )}
      {(qasja === 'gabim' || qasja === 'paLeje') && (
        <Butoni teksti="Kontrollo përsëri" onPress={provoPerseri} />
      )}
      <Butoni teksti="Kthehu te profili" varianti="tekst" onPress={() => router.replace('/profili')} />
    </EkraniIQasjes>
  );
}
