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
import { useReducedMotion } from 'react-native-reanimated';

import HyrjaEAnimuar from '@/components/HyrjaEAnimuar';
import HyrjaAutomatikeEPronarit from '@/components/salloni/HyrjaAutomatikeEPronarit';
import ShiritiPaInternet from '@/components/ShiritiPaInternet';
import { ToastProvider } from '@/components/ui/Toast';
import { MireseerdhjaProvider, useMireseerdhja } from '@/lib/mireseerdhja';
import { NjoftimetProvider } from '@/lib/njoftimet';
import { TePreferuaritProvider } from '@/lib/tePreferuarit';
import { SesioniProvider, useSesioni } from '@/lib/sesioni';
import { InformacioniPublik } from '@/lib/InformacioniPublik';
import { QasjaESallonit } from '@/lib/salloni/QasjaESallonit';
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
        <MireseerdhjaProvider>
          <ToastProvider>
            <TePreferuaritProvider>
              <NjoftimetProvider>
                <QasjaESallonit>
                  <InformacioniPublik>
                    <Harta fontetGati={fontetGati || gabimFontesh !== null} />
                  </InformacioniPublik>
                </QasjaESallonit>
              </NjoftimetProvider>
            </TePreferuaritProvider>
          </ToastProvider>
        </MireseerdhjaProvider>
      </SesioniProvider>
    </TemaProvider>
  );
}

// Roja: herën e parë del vetëm prezantimi (mireseerdhje); pastaj aplikacioni.
// Shiriti (Kreu, Shërbimet, Rezervo, Terminet, Profili) shihet edhe pa llogari.
// Rezervimi kërkon llogari vetëm kur dërgohet; "Hyrja" shihet vetëm pa llogari.
// Roja e mbyll ekranin e hyrjes. Pas verifikimit, pronari kalon te përmbledhja e sallonit.
// Roja është vetëm për përdoruesin: të dhënat i mbron RLS-i në server.
function Harta({ fontetGati }: { fontetGati: boolean }) {
  const { perdoruesi, dukeLexuar } = useSesioni();
  const { tema, dukeLexuar: dukeLexuarTemen } = useTema();
  const { ePare, dukeLexuar: dukeLexuarPrezantimin } = useMireseerdhja();
  const n = tema.ngjyrat;
  const pakLevizje = useReducedMotion();

  // Splash-i fshihet vetëm kur dihet sesioni, tema, prezantimi dhe fontet: pa "dridhje" në hapje.
  const gati = !dukeLexuar && !dukeLexuarTemen && !dukeLexuarPrezantimin && fontetGati;
  if (gati) SplashScreen.hide();
  if (!gati) return null;

  return (
    <>
      <StatusBar style={tema.emri === 'errët' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          // E njëjta lëvizje në iPhone dhe Android; pa lëvizje kur telefoni e kërkon
          animation: pakLevizje ? 'none' : 'slide_from_right',
          headerStyle: { backgroundColor: n.sfondi },
          headerTintColor: n.teksti,
          headerTitleStyle: { fontFamily: fontet.serif, fontSize: 20 },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: n.sfondi },
        }}
      >
        <Stack.Protected guard={!ePare}>
          <Stack.Screen name="mireseerdhje" options={{ headerShown: false, animation: 'fade' }} />
        </Stack.Protected>
        <Stack.Protected guard={ePare}>
          {/* Shiriti poshtë. Secili ekran e ka titullin e vet. */}
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="salloni" options={{ headerShown: false }} />
          {/* Detajet e shërbimit dhe rezervimi shihen pa llogari; hyrja kërkohet vetëm në hapin e fundit. */}
          <Stack.Screen name="sherbimi/[id]" options={{ title: '' }} />
          <Stack.Screen name="rezervo/[id]" options={{ title: 'Rezervo' }} />
          <Stack.Screen name="vleresimet" options={{ title: 'Vlerësimet' }} />
          <Stack.Protected guard={perdoruesi !== null}>
            <Stack.Screen name="njoftimet" options={{ title: 'Njoftimet' }} />
            <Stack.Screen name="pritja" options={{ title: 'Lista e pritjes' }} />
            <Stack.Screen name="ndrysho/[id]" options={{ title: 'Ndrysho orën' }} />
            <Stack.Screen name="vlereso/[id]" options={{ title: 'Vlerëso' }} />
            <Stack.Screen name="termini-u-dergua" options={{ headerShown: false, gestureEnabled: false }} />
          </Stack.Protected>
          <Stack.Protected guard={perdoruesi === null}>
            <Stack.Screen
              name="hyrja"
              options={{ headerShown: false, presentation: 'modal', animation: pakLevizje ? 'none' : 'slide_from_bottom' }}
            />
          </Stack.Protected>
        </Stack.Protected>
      </Stack>
      <HyrjaAutomatikeEPronarit ePare={ePare} />
      <ShiritiPaInternet />
      <HyrjaEAnimuar />
    </>
  );
}
