import * as Haptics from 'expo-haptics';
import { Tabs } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { Ikona } from '@/components/Ikona';
import Gradienti from '@/components/ui/Gradienti';
import { krijoStilet, useTema } from '@/theme/Tema';
import { fontet, hija } from '@/theme/tokenat';

// Shiriti poshtë: Kreu · Shërbimet · Rezervo · Terminet · Profili.
// "Rezervo" është veprimi kryesor: rreth i ngritur në qendër.
// Shihet edhe pa llogari; Terminet dhe Profili pa llogari tregojnë vetëm butonin "Hyr".
export default function TabsLayout() {
  const styles = useStilet();
  const n = useTema().tema.ngjyrat;
  const pakLevizje = useReducedMotion();

  return (
    <Tabs
      // Dridhje shumë e lehtë kur ndërron skedën
      screenListeners={{ tabPress: () => Haptics.selectionAsync().catch(() => {}) }}
      screenOptions={{
        headerShown: false,
        animation: pakLevizje ? 'none' : 'fade',
        sceneStyle: { backgroundColor: n.sfondi },
        tabBarActiveTintColor: n.kryesorja,
        tabBarInactiveTintColor: n.tekstiZbehte,
        tabBarStyle: { backgroundColor: n.siperfaqja, borderTopColor: n.kufiri },
        tabBarLabelStyle: { fontFamily: fontet.gjysmeITrashe, fontSize: 11 },
        tabBarHideOnKeyboard: true,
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
        name="sherbimet"
        options={{
          title: 'Shërbimet',
          tabBarIcon: ({ color }) => <Ikona emri="shkendija" ngjyra={color} madhesia={22} />,
        }}
      />
      <Tabs.Screen
        name="termin-i-ri"
        options={{
          title: 'Rezervo',
          tabBarAccessibilityLabel: 'Rezervo një termin',
          tabBarIcon: () => (
            <View style={styles.rrethi}>
              <Gradienti rrezja={26} />
              <Ikona emri="plus" ngjyra={n.mbiKryesoren} madhesia={26} />
            </View>
          ),
          tabBarButton: ({ children, onPress, accessibilityState, accessibilityLabel, testID }) => (
            <Pressable
              onPress={onPress}
              accessibilityRole="button"
              accessibilityState={accessibilityState}
              accessibilityLabel={accessibilityLabel}
              testID={testID}
              style={styles.butoniQendror}
            >
              {children}
            </Pressable>
          ),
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

const useStilet = krijoStilet((n) => ({
  butoniQendror: { flex: 1, alignItems: 'center', justifyContent: 'flex-start' },
  rrethi: {
    width: 52,
    height: 52,
    borderRadius: 26,
    marginTop: -14,
    backgroundColor: n.kryesorja,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: n.siperfaqja,
    ...hija(n, 1),
  },
}));
