import { Link, SplashScreen, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet } from 'react-native';

import { ButoniDil } from '@/components/ButoniDil';
import { ngjyrat } from '@/constants/ngjyrat';
import { SesioniProvider, useSesioni } from '@/lib/sesioni';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <SesioniProvider>
      <StatusBar style="light" />
      <Harta />
    </SesioniProvider>
  );
}

// Roja: Kreu (salloni dhe shërbimet) shihet edhe pa llogari.
// "Rezervo" do të kërkojë llogari; "Hyrja" shihet vetëm pa llogari.
// Kur sesioni ndryshon (hyrje / dalje), ekrani ndryshon vetë, pa router.push.
// Roja është vetëm për përdoruesin: të dhënat i mbron RLS-i në server.
function Harta() {
  const { perdoruesi, dukeLexuar } = useSesioni();
  if (!dukeLexuar) SplashScreen.hide();

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: ngjyrat.sfondi },
        headerTintColor: ngjyrat.teksti,
        headerShadowVisible: false,
        contentStyle: { backgroundColor: ngjyrat.sfondi },
      }}
    >
      <Stack.Screen
        name="index"
        options={{
          title: 'FixIt',
          headerLeft: () => (perdoruesi ? <ButoniDil /> : null),
          headerRight: () =>
            perdoruesi ? (
              <Link href="/terminet" style={styles.linku}>
                Terminet
              </Link>
            ) : (
              <Link href="/hyrja" style={styles.linku}>
                Hyr
              </Link>
            ),
        }}
      />
      <Stack.Protected guard={perdoruesi !== null}>
        <Stack.Screen name="rezervo/[id]" options={{ title: 'Rezervo' }} />
        <Stack.Screen name="terminet" options={{ title: 'Terminet e mia' }} />
      </Stack.Protected>
      <Stack.Protected guard={perdoruesi === null}>
        <Stack.Screen
          name="hyrja"
          options={{ title: 'Hyr ose krijo llogari', presentation: 'modal' }}
        />
      </Stack.Protected>
    </Stack>
  );
}

const styles = StyleSheet.create({
  linku: { color: ngjyrat.vjollceEHapur, fontSize: 16, fontWeight: '600' },
});
