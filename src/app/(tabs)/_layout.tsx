import { Tabs } from 'expo-router';

import { Ikona } from '@/components/Ikona';
import { useTema } from '@/theme/Tema';
import { fontet } from '@/theme/tokenat';

// Shiriti poshtë: Kreu · Terminet · Profili. Shihet edhe pa llogari;
// Terminet dhe Profili pa llogari tregojnë vetëm butonin "Hyr".
export default function TabsLayout() {
  const n = useTema().tema.ngjyrat;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: n.sfondi },
        tabBarActiveTintColor: n.kryesorja,
        tabBarInactiveTintColor: n.tekstiZbehte,
        tabBarStyle: { backgroundColor: n.siperfaqja, borderTopColor: n.kufiri },
        tabBarLabelStyle: { fontFamily: fontet.gjysmeITrashe, fontSize: 11 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Kreu',
          tabBarIcon: ({ color }) => <Ikona emri="shtepia" ngjyra={color} madhesia={22} />,
        }}
      />
      <Tabs.Screen
        name="terminet"
        options={{
          title: 'Terminet',
          tabBarIcon: ({ color }) => <Ikona emri="kalendari" ngjyra={color} madhesia={22} />,
        }}
      />
      <Tabs.Screen
        name="profili"
        options={{
          title: 'Profili',
          tabBarIcon: ({ color }) => <Ikona emri="perdoruesi" ngjyra={color} madhesia={22} />,
        }}
      />
    </Tabs>
  );
}
