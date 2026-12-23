import NavigimiISallonit from '@/components/salloni/NavigimiISallonit';
import EkraniIQasjes from '@/components/salloni/EkraniIQasjes';
import { useQasjaESallonit } from '@/lib/salloni/QasjaESallonit';

export const unstable_settings = { initialRouteName: 'index' };

export default function SallonLayout() {
  const { qasja } = useQasjaESallonit();

  // Mos e zgjidh lidhjen e thellë para kontrollit të parë të sesionit.
  if (qasja === 'dukeKontrolluar') {
    return <EkraniIQasjes pershkrimi="Po kontrollohet qasja…" />;
  }
  return <NavigimiISallonit qasja={qasja} />;
}
