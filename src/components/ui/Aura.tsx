import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';

import { useTema } from '@/theme/Tema';

// Dritë e butë lavandë + trëndafil (ngjyrat e logos), si sfond dekorativ pas përmbajtjes.
// Vetëm ngjyrat e temës: kryesorja dhe theksi, shumë të zbehura.
export default function Aura({ forca = 1 }: { forca?: number }) {
  const { tema } = useTema();
  const n = tema.ngjyrat;
  const alfa = (tema.emri === 'errët' ? 0.22 : 0.16) * forca;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
        <Defs>
          <RadialGradient id="aura-lavande" cx="85" cy="10" r="65" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={n.kryesorja} stopOpacity={alfa} />
            <Stop offset="1" stopColor={n.kryesorja} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="aura-trendafil" cx="10" cy="95" r="60" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={n.theksi} stopOpacity={alfa * 0.9} />
            <Stop offset="1" stopColor={n.theksi} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx="85" cy="10" r="65" fill="url(#aura-lavande)" />
        <Circle cx="10" cy="95" r="60" fill="url(#aura-trendafil)" />
      </Svg>
    </View>
  );
}
