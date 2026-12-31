import { useInformacioninPublik } from '@/lib/InformacioniPublik';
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
import ButoniGoogle from "@/components/hyrja/ButoniGoogle";
import RikuperoFjalekalimin from "@/components/hyrja/RikuperoFjalekalimin";
import Butoni from "@/components/ui/Butoni";
import Fusha, { type InstancaEFushes } from "@/components/ui/Fusha";
import { useToast } from "@/components/ui/Toast";
import { aplikacioni } from "@/constants/salloni";
import { neShqip } from "@/lib/gabimet";
import { hyrMeGoogle } from "@/lib/hyrjaGoogle";
import { FJALEKALIMI_MIN, gabimIEmailit, gabimIFjalekalimit } from "@/lib/kontrolli";
import { hyr, krijoLlogari } from "@/lib/sesioni";
import { krijoStilet, useTema } from "@/theme/Tema";
import { fontet, hapesira, prekjaMin, rrezja, tipografia } from "@/theme/tokenat";

type Menyra = "hyr" | "krijo";
// Roja e mbyll ekranin e hyrjes. Klientja kthehet aty ku ishte, përfshirë rezervimin e nisur.
export default function Hyrja() {
  const styles = useStilet();
  const { emri: emriSallonit } = useInformacioninPublik();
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
  const [dukeGoogle, setDukeGoogle] = useState(false);
  const [rikuperon, setRikuperon] = useState(false);
  const shfaqToast = useToast();
  const fjalekalimiRef = useRef<InstancaEFushes>(null);
  const listaRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const fillimiIFormes = useRef(0);

  // Kur hapet tastiera, lista lëviz që fushat dhe butoni "Hyr" të duken bashkë.
  // Jo deri në fund: poshtë janë Google dhe shënimet, dhe fusha do të dilte nga ekrani.
  function shfaqFushat() {
    setTimeout(() => listaRef.current?.scrollTo({ y: fillimiIFormes.current - hapesira.m, animated: true }), 250);
  }

  // Te rikuperimi butoni është afër fundit.
  function shfaqFundin() {
    setTimeout(() => listaRef.current?.scrollToEnd({ animated: true }), 250);
  }

  // #region kontrolli
  const emailiPaster = email.trim();
  // Rregullat janë te lib/kontrolli.ts (dhe testohen te __tests__/kontrolli.test.ts)
  const gabimEmaili = gabimIEmailit(email);
  const gabimFjalekalimi = gabimIFjalekalimit(fjalekalimi, menyra);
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

  async function vazhdoMeGoogle() {
    setGabimiServerit(null);
    setDukeGoogle(true);
    try {
      if (await hyrMeGoogle()) shfaqToast("Mirë se erdhe");
    } catch (e) {
      setGabimiServerit(neShqip(e));
    } finally {
      setDukeGoogle(false);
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
          {rikuperon ? (
            <RikuperoFjalekalimin
              email={email}
              ndryshoEmailin={setEmail}
              kthehu={() => {
                setRikuperon(false);
                setFjalekalimi("");
                ndryshoMenyren("hyr");
              }}
              shfaqButonin={shfaqFundin}
            />
          ) : (
          <>
          <View style={styles.koka}>
            <Simboli madhesia={56} />
            <Text style={styles.titulli} accessibilityRole="header">
              {menyra === "hyr" ? "Mirë se u ktheve" : "Krijo llogarinë"}
            </Text>
            <Text style={styles.nentitulli}>
              {menyra === "hyr"
                ? `Hyr për të rezervuar te ${emriSallonit}.`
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

          <View
            style={styles.forma}
            onLayout={(e) => {
              fillimiIFormes.current = e.nativeEvent.layout.y;
            }}
          >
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
              onFocus={shfaqFushat}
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
              onFocus={shfaqFushat}
              gabimi={provoi ? gabimFjalekalimi : null}
              ndihma={
                menyra === "krijo"
                  ? `Të paktën ${FJALEKALIMI_MIN} shenja.`
                  : undefined
              }
            />

            {menyra === "hyr" && (
              <Pressable
                onPress={() => setRikuperon(true)}
                style={styles.harrova}
                accessibilityRole="button"
              >
                <Text style={styles.harrovaTeksti}>Harrove fjalëkalimin?</Text>
              </Pressable>
            )}

            {gabimiServerit && (
              <View
                style={styles.gabimServeri}
                accessibilityLiveRegion="polite"
              >
                <Ikona emri="x" ngjyra={n.gabim} madhesia={18} />
                <Text style={styles.gabimServeriTeksti}>{gabimiServerit}</Text>
              </View>
            )}

            <Butoni
              teksti={menyra === "hyr" ? "Hyr" : "Krijo llogarinë"}
              iPlote
              dukeNgarkuar={duke}
              joAktiv={dukeGoogle}
              onPress={vepro}
              style={styles.butoni}
            />
            <ButoniGoogle onPress={vazhdoMeGoogle} dukeNgarkuar={dukeGoogle} joAktiv={duke} />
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
          </>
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
    padding: hapesira.xxs,
    borderRadius: rrezja.mesatare + hapesira.xxs,
    backgroundColor: n.siperfaqja,
    borderWidth: 1,
    borderColor: n.kufiri,
  },
  ndarjaOpsioni: {
    flex: 1,
    minHeight: prekjaMin,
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
  konfirmoMesi: { flex: 1, gap: hapesira.xxs },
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
  // Më afër fushës së fjalëkalimit; vetë prekja mbetet 48.
  harrova: {
    alignSelf: "flex-end",
    minHeight: prekjaMin,
    justifyContent: "center",
    marginVertical: -hapesira.s,
  },
  harrovaTeksti: { ...tipografia.etiketa, color: n.kryesorja },
  shenim: { ...tipografia.etiketa, color: n.tekstiZbehte, textAlign: "center" },
  lidhja: {
    ...tipografia.etiketa,
    color: n.kryesorja,
    textAlign: "center",
    textDecorationLine: "underline",
  },
}));
