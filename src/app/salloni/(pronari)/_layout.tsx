import { Tabs } from 'expo-router';

import { Ikona, type EmriIkones } from '@/components/Ikona';
import { useLeximSalloni, rpcSalloni } from '@/lib/salloni/operacionet';
import { useTema } from '@/theme/Tema';
import { fontet } from '@/theme/tokenat';

export const unstable_settings = { initialRouteName: 'permbledhje' };
const lexoNumrin = (signal: AbortSignal) => rpcSalloni<number>('numri_i_termineve_ne_pritje', {}, signal);
const tabs: { name: string; title: string; ikona: EmriIkones }[] = [
  { name: 'permbledhje', title: 'Përmbledhje', ikona: 'shtepia' },
  { name: 'kalendari', title: 'Kalendari', ikona: 'kalendari' },
  { name: 'kerkesat', title: 'Kërkesat', ikona: 'pritje' },
  { name: 'sherbimet', title: 'Shërbimet', ikona: 'shkendija' },
  { name: 'me-shume', title: 'Më shumë', ikona: 'perdoruesi' },
];
export default function PronariTabs() {
  const { tema: { ngjyrat: n } } = useTema();
  const { data: pending, gabim, rifresko } = useLeximSalloni(lexoNumrin, true);
  return <Tabs screenListeners={{ tabPress: () => void rifresko() }} screenOptions={{
    headerShown: false, sceneStyle: { backgroundColor: n.sfondi }, tabBarActiveTintColor: n.kryesorja,
    tabBarInactiveTintColor: n.tekstiDyte, tabBarStyle: { backgroundColor: n.siperfaqja, borderTopColor: n.kufiri },
    tabBarLabelStyle: { fontFamily: fontet.gjysmeITrashe, fontSize: 10 }, tabBarHideOnKeyboard: true,
  }}>
    {tabs.map(({ name, title, ikona }) => <Tabs.Screen key={name} name={name} options={{
      title, tabBarIcon: ({ color }) => <Ikona emri={ikona} ngjyra={color} madhesia={22} />,
      tabBarBadge: name === 'kerkesat' && !gabim && pending ? pending : undefined,
    }} />)}
  </Tabs>;
}
