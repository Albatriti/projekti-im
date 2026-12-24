import { useEffect } from 'react';
import { BackHandler, Keyboard, StyleSheet, View } from 'react-native';

import NavigimiISallonit from '@/components/salloni/NavigimiISallonit';
import EkraniIQasjes from '@/components/salloni/EkraniIQasjes';
import Butoni from '@/components/ui/Butoni';
import { useQasjaESallonit } from '@/lib/salloni/QasjaESallonit';

export const unstable_settings = { initialRouteName: 'index' };

export default function SallonLayout() {
  const { qasja, ruajNavigimin, provoPerseri } = useQasjaESallonit();
  const mbulo = ruajNavigimin && qasja !== 'pronari';

  useEffect(() => {
    if (!mbulo) return;
    Keyboard.dismiss();
    const degjuesi = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => degjuesi.remove();
  }, [mbulo]);

  if (qasja === 'dukeKontrolluar' && !ruajNavigimin) {
    return <EkraniIQasjes pershkrimi="Po kontrollohet qasja…" />;
  }

  return (
    <View style={styles.ekrani}>
      <View style={[styles.ekrani, mbulo && styles.privat]}
        pointerEvents={mbulo ? 'none' : 'auto'}
        accessibilityElementsHidden={mbulo}
        importantForAccessibility={mbulo ? 'no-hide-descendants' : 'auto'}>
        <NavigimiISallonit qasja={ruajNavigimin ? 'pronari' : qasja} />
      </View>
      {mbulo && (
        <View style={StyleSheet.absoluteFill} accessibilityViewIsModal>
          <EkraniIQasjes pershkrimi={qasja === 'gabim' ? 'Qasja nuk u verifikua. Kontrollo lidhjen.' : 'Po kontrollohet qasja…'}>
            {qasja === 'gabim' && <Butoni teksti="Provo përsëri" onPress={provoPerseri} />}
          </EkraniIQasjes>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({ ekrani: { flex: 1 }, privat: { opacity: 0 } });
