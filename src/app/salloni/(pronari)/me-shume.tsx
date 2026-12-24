import { router } from 'expo-router';
import { Alert } from 'react-native';

import Faqja, { KarteSalloni, TekstSalloni, TitullSalloni } from '@/components/salloni/FaqjaESallonit';
import Butoni from '@/components/ui/Butoni';
import { pastroKujtesat } from '@/lib/kujtesat';
import { dil } from '@/lib/sesioni';

const meVone = ['Cilësimet'];
export default function MeShume() {
  return <Faqja title="Më shumë">
    <Butoni teksti="Orari i punës" varianti="dytesor" onPress={() => router.push('/salloni/orari')} />
    <Butoni teksti="Orët e bllokuara" varianti="dytesor" onPress={() => router.push({ pathname: '/salloni/orari', params: { pamja: 'bllokime' } })} />
    <Butoni teksti="Galeria" varianti="dytesor" onPress={() => router.push('/salloni/galeria')} />
    <Butoni teksti="Informacioni i sallonit" varianti="dytesor" onPress={() => router.push('/salloni/informacioni')} />
    <Butoni teksti="Klientët" varianti="dytesor" onPress={() => router.push('/salloni/klientet')} />
    <Butoni teksti="Statistikat" varianti="dytesor" onPress={() => router.push('/salloni/statistikat')} />
    <Butoni teksti="Lista e pritjes" varianti="dytesor" onPress={() => router.push('/salloni/pritja')} />
    <Butoni teksti="Njoftimet" varianti="dytesor" onPress={() => router.push('/salloni/njoftimet')} />
    <Butoni teksti="Profili" varianti="dytesor" onPress={() => router.push('/profili')} />
    <Butoni teksti="Dil nga llogaria" varianti="rrezik" onPress={() => Alert.alert('Dil nga llogaria?', undefined, [
      { text: 'Kthehu', style: 'cancel' },
      { text: 'Dil', style: 'destructive', onPress: () => {
        void pastroKujtesat().then(dil).catch(() => Alert.alert('Dalja nuk u krye'));
      } },
    ])} />
    <TitullSalloni>Në fazat e ardhshme</TitullSalloni>
    {meVone.map((emri) => <KarteSalloni key={emri}><TekstSalloni>{emri} · Nuk është aktiv</TekstSalloni></KarteSalloni>)}
  </Faqja>;
}
