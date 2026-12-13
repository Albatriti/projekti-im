import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { Ikona } from "@/components/Ikona";
import { ngjyrat } from "@/constants/ngjyrat";
import { salloni } from "@/constants/salloni";
import { neShqip } from "@/lib/gabimet";
import { hyr, krijoLlogari } from "@/lib/sesioni";

// Ekrani i hyrjes. Pas hyrjes nuk ka router.push: roja në _layout.tsx e mbyll vetë këtë ekran dhe kthehesh te Kreu.
export default function Hyrja() {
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
        <Ikona emri="shkendija" ngjyra={ngjyrat.mbiVjollce} madhesia={26} />
      </View>
      <Text style={styles.titulli}>{salloni.emri}</Text>
      <Text style={styles.nentitulli}>Shërbimet i sheh edhe pa llogari. Llogaria të duhet vetëm për të rezervuar një termin.</Text>
      <TextInput
        style={styles.fusha}
        placeholder="Email-i"
        placeholderTextColor={ngjyrat.tekstiZbehte}
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
      />
      <TextInput
        style={styles.fusha}
        placeholder="Fjalëkalimi"
        placeholderTextColor={ngjyrat.tekstiZbehte}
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

const styles = StyleSheet.create({
  ekrani: { flex: 1, padding: 24, gap: 12, justifyContent: "center", backgroundColor: ngjyrat.sfondi },
  logo: { width: 56, height: 56, borderRadius: 18, backgroundColor: ngjyrat.vjollce, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  titulli: { fontSize: 28, fontWeight: "800", color: ngjyrat.teksti },
  nentitulli: { fontSize: 15, color: ngjyrat.tekstiDyte, marginBottom: 8 },
  fusha: {
    padding: 14,
    fontSize: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: ngjyrat.kufiri,
    backgroundColor: ngjyrat.siperfaqja,
    color: ngjyrat.teksti,
  },
  gabimi: { color: ngjyrat.gabimi, fontSize: 14 },
  info: { color: ngjyrat.suksesi, fontSize: 14 },
  butoni: { marginTop: 4, padding: 14, borderRadius: 12, backgroundColor: ngjyrat.vjollce, alignItems: "center" },
  butoniTekst: { color: ngjyrat.mbiVjollce, fontWeight: "700", fontSize: 16 },
  dytesor: { padding: 14, borderRadius: 14, borderWidth: 1, borderColor: ngjyrat.kufiri, backgroundColor: ngjyrat.siperfaqja, alignItems: "center" },
  dytesorTekst: { color: ngjyrat.vjollceEHapur, fontWeight: "700", fontSize: 16 },
  duke: { opacity: 0.6 },
});
