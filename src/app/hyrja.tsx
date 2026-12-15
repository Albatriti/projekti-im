import * as WebBrowser from "expo-web-browser";
import { router } from "expo-router";
import { useRef, useState, type ComponentRef } from "react";
import {
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Ikona } from "@/components/Ikona";
import { Simboli } from "@/components/Logo";
import Butoni from "@/components/ui/Butoni";
import Fusha, { type InstancaEFushes } from "@/components/ui/Fusha";
import { useToast } from "@/components/ui/Toast";
import { aplikacioni, salloni } from "@/constants/salloni";
import { neShqip } from "@/lib/gabimet";
import { hyr, krijoLlogari } from "@/lib/sesioni";
import { krijoStilet, useTema } from "@/theme/Tema";
import { fontet, hapesira, rrezja, tipografia } from "@/theme/tokenat";

type Menyra = "hyr" | "krijo";
const FJALEKALIMI_MIN = 6; // minimumi i Supabase Auth

// Ekrani i hyrjes. Pas hyrjes nuk ka router.push: roja në _layout.tsx e mbyll vetë këtë ekran
// dhe kthehesh aty ku ishe (p.sh. te rezervimi, me ditën dhe orën e zgjedhur).
export default function Hyrja() {
  const styles = useStilet();
  const n = useTema().tema.ngjyrat;
  const [menyra, setMenyra] = useState<Menyra>("hyr");
  const [email, setEmail] = useState("");
  const [fjalekalimi, setFjalekalimi] = useState("");
  // Gabimet e fushave dalin vetëm pasi provon të vazhdosh, jo gjatë shkrimit.
  const [provoi, setProvoi] = useState(false);
  const [gabimiServerit, setGabimiServerit] = useState<string | null>(null);
  const [emailiPerKonfirmim, setEmailiPerKonfirmim] = useState<string | null>(
    null,
  );
  const [duke, setDuke] = useState(false);
  const shfaqToast = useToast();
  const fjalekalimiRef = useRef<InstancaEFushes>(null);
  const listaRef = useRef<ComponentRef<typeof ScrollView>>(null);

  // Kur hapet tastiera, lista lëviz deri në fund që fusha dhe butoni të duken.
  function shfaqButonin() {
    setTimeout(() => listaRef.current?.scrollToEnd({ animated: true }), 250);
  }

  // #region kontrolli
  const emailiPaster = email.trim();
  const gabimEmaili = !emailiPaster
    ? "Shkruaj email-in."
    : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailiPaster)
      ? "Ky nuk duket si email. Shembull: emri@gmail.com"
      : null;
  const gabimFjalekalimi = !fjalekalimi
    ? "Shkruaj fjalëkalimin."
    : menyra === "krijo" && fjalekalimi.length < FJALEKALIMI_MIN
      ? `Fjalëkalimi duhet të ketë të paktën ${FJALEKALIMI_MIN} shenja.`
      : null;
  // #endregion

  function ndryshoMenyren(m: Menyra) {
    setMenyra(m);
    setProvoi(false);
    setGabimiServerit(null);
  }

  // #region veprimi
  async function vepro() {
    setProvoi(true);
    setGabimiServerit(null);
    if (gabimEmaili || gabimFjalekalimi) return;
    setDuke(true);
    try {
      if (menyra === "hyr") {
        await hyr(emailiPaster, fjalekalimi);
        shfaqToast("Mirë se u ktheve");
      } else if ((await krijoLlogari(emailiPaster, fjalekalimi)) === "hyri") {
        shfaqToast("Llogaria u krijua");
      } else {
        // Llogaria u krijua, por Supabase kërkon konfirmimin e email-it para hyrjes.
        setEmailiPerKonfirmim(emailiPaster);
        setMenyra("hyr");
        setProvoi(false);
      }
    } catch (e) {
      setGabimiServerit(neShqip(e));
    } finally {
      setDuke(false);
    }
  }
  // #endregion

  return (
    // "padding" në të dy sistemet: me edge-to-edge (SDK 58) Android-i nuk e ngushton më vetë ekranin.
    // Koka është brenda ekranit (jo e Stack-ut), që llogaritja e tastierës të jetë e saktë.
    <SafeAreaView style={styles.ekrani} edges={["top", "bottom"]}>
      <View style={styles.shiritiLart}>
        <Pressable
          onPress={() => router.back()}
          style={styles.mbyll}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Mbyll"
        >
          <Ikona emri="mbyll" ngjyra={n.teksti} madhesia={22} />
        </Pressable>
      </View>
      <KeyboardAvoidingView style={styles.ekrani} behavior="padding">
        <ScrollView
          ref={listaRef}
          contentContainerStyle={styles.permbajtja}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
        >
          <View style={styles.koka}>
            <Simboli madhesia={56} />
            <Text style={styles.titulli} accessibilityRole="header">
              {menyra === "hyr" ? "Mirë se u ktheve" : "Krijo llogarinë"}
            </Text>
            <Text style={styles.nentitulli}>
              {menyra === "hyr"
                ? `Hyr për të rezervuar te ${salloni.emri}.`
                : "Një llogari, që terminet e tua të jenë gjithmonë me ty."}
            </Text>
          </View>

          {/* Hyr / Krijo llogari */}
          <View style={styles.ndarja} accessibilityRole="tablist">
            {(["hyr", "krijo"] as const).map((m) => {
              const aktive = menyra === m;
              return (
                <Pressable
                  key={m}
                  onPress={() => ndryshoMenyren(m)}
                  style={[styles.ndarjaOpsioni, aktive && styles.ndarjaAktive]}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: aktive }}
                >
                  <Text
                    style={[
                      styles.ndarjaTeksti,
                      aktive && styles.ndarjaTekstiAktiv,
                    ]}
                  >
                    {m === "hyr" ? "Hyr" : "Krijo llogari"}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {emailiPerKonfirmim && (
            <View style={styles.konfirmo} accessibilityLiveRegion="polite">
              <Ikona emri="emailiRi" ngjyra={n.sukses} madhesia={22} />
              <View style={styles.konfirmoMesi}>
                <Text style={styles.konfirmoTitulli}>Kontrollo email-in</Text>
                <Text style={styles.konfirmoTeksti}>
                  Të dërguam një lidhje te {emailiPerKonfirmim}. Hape, konfirmo
                  llogarinë, pastaj hyr këtu.
                </Text>
              </View>
            </View>
          )}

          <View style={styles.forma}>
            <Fusha
              etiketa="Email-i"
              ikona="emaili"
              placeholder="emri@gmail.com"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              keyboardType="email-address"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => fjalekalimiRef.current?.focus()}
              onFocus={shfaqButonin}
              gabimi={provoi ? gabimEmaili : null}
            />
            <Fusha
              ref={fjalekalimiRef}
              etiketa="Fjalëkalimi"
              ikona="dryni"
              fjalekalim
              placeholder={
                menyra === "krijo"
                  ? `Të paktën ${FJALEKALIMI_MIN} shenja`
                  : "Fjalëkalimi yt"
              }
              value={fjalekalimi}
              onChangeText={setFjalekalimi}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete={
                menyra === "krijo" ? "new-password" : "current-password"
              }
              textContentType={menyra === "krijo" ? "newPassword" : "password"}
              returnKeyType="go"
              onSubmitEditing={vepro}
              onFocus={shfaqButonin}
              gabimi={provoi ? gabimFjalekalimi : null}
              ndihma={
                menyra === "krijo"
                  ? `Të paktën ${FJALEKALIMI_MIN} shenja.`
                  : undefined
              }
            />

            {gabimiServerit && (
              <View
                style={styles.gabimServeri}
                accessibilityLiveRegion="polite"
              >
                <Ikona emri="x" ngjyra={n.gabim} madhesia={16} />
                <Text style={styles.gabimServeriTeksti}>{gabimiServerit}</Text>
              </View>
            )}

            <Butoni
              teksti={menyra === "hyr" ? "Hyr" : "Krijo llogarinë"}
              iPlote
              dukeNgarkuar={duke}
              onPress={vepro}
              style={styles.butoni}
            />
          </View>

          <Text style={styles.shenim}>
            Shërbimet dhe oraret i sheh edhe pa llogari. Llogaria të duhet vetëm
            për të dërguar një rezervim.
          </Text>
          {aplikacioni.linkuIPrivatesise && (
            <Pressable
              onPress={() =>
                WebBrowser.openBrowserAsync(aplikacioni.linkuIPrivatesise!)
              }
              accessibilityRole="link"
              hitSlop={8}
            >
              <Text style={styles.lidhja}>Politika e privatësisë</Text>
            </Pressable>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const useStilet = krijoStilet((n) => ({
  ekrani: { flex: 1, backgroundColor: n.sfondi },
  shiritiLart: { paddingHorizontal: hapesira.s, alignItems: "flex-start" },
  mbyll: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  permbajtja: {
    flexGrow: 1,
    justifyContent: "center",
    padding: hapesira.xl,
    gap: hapesira.l,
  },
  koka: { alignItems: "center", gap: hapesira.xs },
  titulli: {
    ...tipografia.titulliEkranit,
    color: n.teksti,
    textAlign: "center",
    marginTop: hapesira.s,
  },
  nentitulli: {
    ...tipografia.teksti,
    color: n.tekstiDyte,
    textAlign: "center",
  },
  ndarja: {
    flexDirection: "row",
    padding: 4,
    borderRadius: rrezja.mesatare + 4,
    backgroundColor: n.siperfaqja,
    borderWidth: 1,
    borderColor: n.kufiri,
  },
  ndarjaOpsioni: {
    flex: 1,
    minHeight: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: rrezja.mesatare,
  },
  ndarjaAktive: { backgroundColor: n.kryesorjaEButë },
  ndarjaTeksti: {
    fontFamily: fontet.mesatar,
    fontSize: 14,
    color: n.tekstiDyte,
  },
  ndarjaTekstiAktiv: { fontFamily: fontet.iTrashe, color: n.kryesorja },
  konfirmo: {
    flexDirection: "row",
    gap: hapesira.s,
    padding: hapesira.m,
    borderRadius: rrezja.e_madhe,
    backgroundColor: n.suksesSfondi,
  },
  konfirmoMesi: { flex: 1, gap: 2 },
  konfirmoTitulli: {
    fontFamily: fontet.iTrashe,
    fontSize: 15,
    color: n.teksti,
  },
  konfirmoTeksti: { ...tipografia.pershkrimi, color: n.teksti },
  forma: { gap: hapesira.m },
  gabimServeri: {
    flexDirection: "row",
    alignItems: "center",
    gap: hapesira.xs,
    padding: hapesira.s,
    borderRadius: rrezja.mesatare,
    backgroundColor: n.gabimSfondi,
  },
  gabimServeriTeksti: { flex: 1, ...tipografia.gabimi, color: n.gabim },
  butoni: { marginTop: hapesira.xs },
  shenim: { ...tipografia.etiketa, color: n.tekstiZbehte, textAlign: "center" },
  lidhja: {
    ...tipografia.etiketa,
    color: n.kryesorja,
    textAlign: "center",
    textDecorationLine: "underline",
  },
}));
