import { useState } from "react";
import { ActivityIndicator, Alert, Pressable, StyleSheet } from "react-native";

import { Ikona } from "@/components/Ikona";
import { ngjyrat } from "@/constants/ngjyrat";
import { dil } from "@/lib/sesioni";

// Butoni “Dil” (ikonë) në shiritin e Kreut. Pas daljes roja në _layout.tsx e kthen aplikacionin pa llogari.
export function ButoniDil() {
  const [duke, setDuke] = useState(false);

  async function dalja() {
    setDuke(true);
    try {
      await dil();
    } catch (e) {
      setDuke(false);
      Alert.alert("Dalja nuk u krye", (e as Error).message);
    }
  }

  return (
    <Pressable
      onPress={dalja}
      disabled={duke}
      accessibilityRole="button"
      accessibilityLabel="Dil nga llogaria"
      hitSlop={8}
      style={styles.butoni}
    >
      {duke ? (
        <ActivityIndicator size="small" color={ngjyrat.tekstiDyte} />
      ) : (
        <Ikona emri="dil" ngjyra={ngjyrat.tekstiDyte} madhesia={18} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  butoni: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: ngjyrat.siperfaqja,
    borderWidth: 1,
    borderColor: ngjyrat.kufiri,
    alignItems: "center",
    justifyContent: "center",
  },
});
