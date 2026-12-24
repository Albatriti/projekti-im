import * as Haptics from 'expo-haptics';
import { router, Tabs } from 'expo-router';
import { Pressable, View } from 'react-native';

import { Ikona, type EmriIkones } from '@/components/Ikona';
import Gradienti from '@/components/ui/Gradienti';
import { useLeximSalloni, rpcSalloni } from '@/lib/salloni/operacionet';
import { krijoStilet, useTema } from '@/theme/Tema';
import { fontet, hija } from '@/theme/tokenat';

export const unstable_settings = { initialRouteName: 'permbledhje' };
// Paneli mbyll vetë kërkesat që u kaloi ora pa përgjigje. Nëse mbyllja dështon, numri lexohet prapë saktë.
const lexoNumrin = async (signal: AbortSignal) => {
  await rpcSalloni('mbyll_kerkesat_e_skaduara', {}, signal).catch(() => {});
  return rpcSalloni<number>('numri_i_termineve_ne_pritje', {}, signal);
};
const tabs: { name: string; title: string; ikona: EmriIkones }[] = [
  { name: 'permbledhje', title: 'Sot', ikona: 'shtepia' },
  { name: 'kalendari', title: 'Kalendari', ikona: 'kalendari' },
  { name: 'shto', title: 'Termin', ikona: 'plus' },
  { name: 'kerkesat', title: 'Kërkesat', ikona: 'pritje' },
  { name: 'me-shume', title: 'Më shumë', ikona: 'meShume' },
];

// I njëjti shirit si te klientja: katër skeda dhe veprimi kryesor, i ngritur në qendër.
export default function PronariTabs() {
  const styles = useStilet();
  const { tema: { ngjyrat: n } } = useTema();
  const { data: pending, gabim, rifresko } = useLeximSalloni(lexoNumrin, true);
  return <Tabs screenListeners={{ tabPress: () => { Haptics.selectionAsync().catch(() => {}); void rifresko(); } }} screenOptions={{
    headerShown: false, sceneStyle: { backgroundColor: n.sfondi }, tabBarActiveTintColor: n.kryesorja,
    tabBarInactiveTintColor: n.tekstiZbehte, tabBarStyle: { backgroundColor: n.siperfaqja, borderTopColor: n.kufiri },
    tabBarLabelStyle: { fontFamily: fontet.gjysmeITrashe, fontSize: 11 }, tabBarHideOnKeyboard: true,
    tabBarBadgeStyle: { backgroundColor: n.kryesorja, color: n.mbiKryesoren, fontFamily: fontet.iTrashe, fontSize: 11 },
  }}>
    {tabs.map(({ name, title, ikona }) => <Tabs.Screen key={name} name={name} options={name === 'shto' ? {
      title, tabBarAccessibilityLabel: 'Shto një termin',
      tabBarIcon: () => (
        <View style={styles.rrethi}>
          <Gradienti rrezja={26} />
          <Ikona emri={ikona} ngjyra={n.mbiKryesoren} madhesia={26} />
        </View>
      ),
      // Nuk hap skedë: hap formularin mbi skedën ku je, që "mbrapa" të kthejë aty.
      tabBarButton: ({ children, accessibilityLabel }) => (
        <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} style={styles.qendra}
          onPress={() => { Haptics.selectionAsync().catch(() => {}); router.push('/salloni/manual'); }}>
          {children}
        </Pressable>
      ),
    } : {
      title, tabBarIcon: ({ color }) => <Ikona emri={ikona} ngjyra={color} madhesia={22} />,
      tabBarBadge: name === 'kerkesat' && !gabim && pending ? pending : undefined,
    }} />)}
  </Tabs>;
}

const useStilet = krijoStilet((n) => ({
  qendra: { flex: 1, alignItems: 'center', justifyContent: 'flex-start' },
  rrethi: { width: 52, height: 52, borderRadius: 26, marginTop: -14, backgroundColor: n.kryesorja, alignItems: 'center',
    justifyContent: 'center', borderWidth: 4, borderColor: n.siperfaqja, ...hija(n, 1) },
}));
