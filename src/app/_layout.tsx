import { SplashScreen, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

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

// Roja: shiriti (Kreu, Terminet, Profili) shihet edhe pa llogari.
// "Rezervo" kërkon llogari; "Hyrja" shihet vetëm pa llogari.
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
      {/* Kreu · Terminet · Profili (shiriti poshtë). Secili ekran e ka titullin e vet. */}
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Protected guard={perdoruesi !== null}>
        <Stack.Screen name="rezervo/[id]" options={{ title: 'Rezervo' }} />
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
