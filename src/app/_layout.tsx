import { CormorantGaramond_500Medium } from '@expo-google-fonts/cormorant-garamond/500Medium';
import { CormorantGaramond_500Medium_Italic } from '@expo-google-fonts/cormorant-garamond/500Medium_Italic';
import { CormorantGaramond_600SemiBold } from '@expo-google-fonts/cormorant-garamond/600SemiBold';
import { Manrope_400Regular } from '@expo-google-fonts/manrope/400Regular';
import { Manrope_500Medium } from '@expo-google-fonts/manrope/500Medium';
import { Manrope_600SemiBold } from '@expo-google-fonts/manrope/600SemiBold';
import { Manrope_700Bold } from '@expo-google-fonts/manrope/700Bold';
import { useFonts } from 'expo-font';
import { SplashScreen, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import HyrjaEAnimuar from '@/components/HyrjaEAnimuar';
import { SesioniProvider, useSesioni } from '@/lib/sesioni';
import { TemaProvider, useTema } from '@/theme/Tema';
import { fontet } from '@/theme/tokenat';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  // Fontet ngarkohen me useFonts (punon në Expo Go). Splash-i mbetet derisa të jenë gati.
  const [fontetGati, gabimFontesh] = useFonts({
    CormorantGaramond_500Medium,
    CormorantGaramond_500Medium_Italic,
    CormorantGaramond_600SemiBold,
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
    Manrope_700Bold,
  });

  return (
    <TemaProvider>
      <SesioniProvider>
        <Harta fontetGati={fontetGati || gabimFontesh !== null} />
      </SesioniProvider>
    </TemaProvider>
  );
}

// Roja: shiriti (Kreu, Terminet, Profili) shihet edhe pa llogari.
// Rezervimi kërkon llogari vetëm kur dërgohet; "Hyrja" shihet vetëm pa llogari.
// Kur sesioni ndryshon (hyrje / dalje), ekrani ndryshon vetë, pa router.push.
// Roja është vetëm për përdoruesin: të dhënat i mbron RLS-i në server.
function Harta({ fontetGati }: { fontetGati: boolean }) {
  const { perdoruesi, dukeLexuar } = useSesioni();
  const { tema, dukeLexuar: dukeLexuarTemen } = useTema();
  const n = tema.ngjyrat;

  // Splash-i fshihet vetëm kur dihet sesioni, tema dhe fontet: pa "dridhje" në hapje.
  const gati = !dukeLexuar && !dukeLexuarTemen && fontetGati;
  if (gati) SplashScreen.hide();
  if (!gati) return null;

  return (
    <>
      <StatusBar style={tema.emri === 'errët' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: n.sfondi },
          headerTintColor: n.teksti,
          headerTitleStyle: { fontFamily: fontet.gjysmeITrashe, fontSize: 17 },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: n.sfondi },
        }}
      >
        {/* Kreu · Terminet · Profili (shiriti poshtë). Secili ekran e ka titullin e vet. */}
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        {/* Detajet e shërbimit dhe rezervimi shihen pa llogari; hyrja kërkohet vetëm në hapin e fundit. */}
        <Stack.Screen name="sherbimi/[id]" options={{ title: '' }} />
        <Stack.Screen name="rezervo/[id]" options={{ title: 'Rezervo' }} />
        <Stack.Protected guard={perdoruesi !== null}>
          <Stack.Screen name="termini-u-dergua" options={{ headerShown: false, gestureEnabled: false }} />
        </Stack.Protected>
        <Stack.Protected guard={perdoruesi === null}>
          <Stack.Screen
            name="hyrja"
            options={{ title: 'Hyr ose krijo llogari', presentation: 'modal' }}
          />
        </Stack.Protected>
      </Stack>
      <HyrjaEAnimuar />
    </>
  );
}
