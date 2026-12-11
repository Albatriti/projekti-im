import { Tabs } from 'expo-router';

import { Ikona } from '@/components/Ikona';
import { ngjyrat } from '@/constants/ngjyrat';

// Shiriti poshtë: Kreu · Terminet · Profili. Shihet edhe pa llogari;
// Terminet dhe Profili pa llogari tregojnë vetëm butonin "Hyr".
export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: ngjyrat.sfondi },
        tabBarActiveTintColor: ngjyrat.vjollceEHapur,
        tabBarInactiveTintColor: ngjyrat.tekstiZbehte,
        tabBarStyle: { backgroundColor: ngjyrat.siperfaqja, borderTopColor: ngjyrat.kufiri },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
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
