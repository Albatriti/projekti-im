import { Link, SplashScreen, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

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

// Roja: pa hyrë shihet vetëm "hyrja"; i hyrë, ekranet e FixIt.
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
      <Stack.Protected guard={perdoruesi !== null}>
        <Stack.Screen
          name="index"
          options={{
            title: 'FixIt',
            headerLeft: () => <ButoniDil />,
            headerRight: () => (
              <Link
                href="/shto-ofrues"
                style={{ color: ngjyrat.vjollceEHapur, fontSize: 16, fontWeight: '600' }}
              >
                + Shto
              </Link>
            ),
          }}
        />
        <Stack.Screen name="shto-ofrues" options={{ title: 'Shto sallon', presentation: 'modal' }} />
      </Stack.Protected>
      <Stack.Protected guard={perdoruesi === null}>
        <Stack.Screen name="hyrja" options={{ title: 'Hyrja', headerShown: false }} />
      </Stack.Protected>
    </Stack>
  );
}
