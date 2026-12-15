import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";

import { Ikona } from "@/components/Ikona";
import { salloni } from "@/constants/salloni";
import { neShqip } from "@/lib/gabimet";
import { hyr, krijoLlogari } from "@/lib/sesioni";
import { krijoStilet, useTema } from "@/theme/Tema";
import { fontet, tipografia } from "@/theme/tokenat";

// Ekrani i hyrjes. Pas hyrjes nuk ka router.push: roja në _layout.tsx e mbyll vetë këtë ekran dhe kthehesh te Kreu.
export default function Hyrja() {
  const styles = useStilet();
  const { tema } = useTema();
  const n = tema.ngjyrat;
  const [email, setEmail] = useState("");
  const [fjalekalimi, setFjalekalimi] = useState("");
  const [mesazhi, setMesazhi] = useState<{ tekst: string; gabim: boolean } | null>(null);
  const [duke, setDuke] = useState(false);

  // #region veprimi
  async function vepro(cili: "hyr" | "krijo") {
    if (!email.trim() || !fjalekalimi) return setMesazhi({ tekst: "Shkruani email-in dhe fjalëkalimin.", gabim: true });
    setDuke(true);
    setMesazhi(null);
    try {
      if (cili === "hyr") {
        await hyr(email.trim(), fjalekalimi);
      } else if ((await krijoLlogari(email.trim(), fjalekalimi)) === "konfirmo") {
        setMesazhi({ tekst: "Llogaria u krijua. Hapni email-in, konfirmojeni, pastaj hyni.", gabim: false });
      }
    } catch (e) {
      setMesazhi({ tekst: neShqip(e), gabim: true });
    } finally {
      setDuke(false);
    }
  }
  // #endregion

  return (
    <View style={styles.ekrani}>
      <View style={styles.logo}>
        <Ikona emri="shkendija" ngjyra={n.mbiKryesoren} madhesia={26} />
      </View>
      <Text style={styles.titulli}>{salloni.emri}</Text>
      <Text style={styles.nentitulli}>Shërbimet i sheh edhe pa llogari. Llogaria të duhet vetëm për të rezervuar një termin.</Text>
      <TextInput
        style={styles.fusha}
        placeholder="Email-i"
        placeholderTextColor={n.tekstiZbehte}
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
      />
      <TextInput
        style={styles.fusha}
        placeholder="Fjalëkalimi"
        placeholderTextColor={n.tekstiZbehte}
        value={fjalekalimi}
        onChangeText={setFjalekalimi}
        secureTextEntry
        autoComplete="password"
      />
      {mesazhi ? <Text style={mesazhi.gabim ? styles.gabimi : styles.info}>{mesazhi.tekst}</Text> : null}
      <Pressable style={[styles.butoni, duke && styles.duke]} onPress={() => vepro("hyr")} disabled={duke} accessibilityRole="button">
        <Text style={styles.butoniTekst}>{duke ? "Prisni…" : "Hyr"}</Text>
      </Pressable>
      <Pressable style={[styles.dytesor, duke && styles.duke]} onPress={() => vepro("krijo")} disabled={duke} accessibilityRole="button">
        <Text style={styles.dytesorTekst}>Krijo llogari</Text>
      </Pressable>
    </View>
  );
}

const useStilet = krijoStilet((n) => ({
  ekrani: { flex: 1, padding: 24, gap: 12, justifyContent: "center", backgroundColor: n.sfondi },
  logo: { width: 56, height: 56, borderRadius: 18, backgroundColor: n.kryesorja, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  titulli: { ...tipografia.titulliEkranit, color: n.teksti },
  nentitulli: { fontFamily: fontet.normal, fontSize: 15, color: n.tekstiDyte, marginBottom: 8 },
  fusha: {
    padding: 14,
    fontFamily: fontet.normal,
    fontSize: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: n.kufiri,
    backgroundColor: n.siperfaqja,
    color: n.teksti,
  },
  gabimi: { color: n.gabim, fontFamily: fontet.normal, fontSize: 14 },
  info: { color: n.sukses, fontFamily: fontet.normal, fontSize: 14 },
  butoni: { marginTop: 4, padding: 14, borderRadius: 12, backgroundColor: n.kryesorja, alignItems: "center" },
  butoniTekst: { color: n.mbiKryesoren, fontFamily: fontet.iTrashe, fontSize: 16 },
  dytesor: { padding: 14, borderRadius: 14, borderWidth: 1, borderColor: n.kufiri, backgroundColor: n.siperfaqja, alignItems: "center" },
  dytesorTekst: { color: n.kryesorja, fontFamily: fontet.iTrashe, fontSize: 16 },
  duke: { opacity: 0.6 },
}));
