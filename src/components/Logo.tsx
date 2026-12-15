import { Text, View } from 'react-native';
import Svg, { Defs, G, LinearGradient, Path, Stop } from 'react-native-svg';

import { aplikacioni } from '@/constants/salloni';
import { krijoStilet, useTema } from '@/theme/Tema';
import { fontet, hapesira } from '@/theme/tokenat';

// Simboli "Syri me qerpikë": vetulla, qepalla e mbyllur dhe pesë qerpikë.
// Qetësi dhe kujdes për veten. E njëjta gjeometri si te scripts/gjenero-ikonat.js.
const VETULLA = 'M300 330 C 400 270 600 262 724 320';
const QEPALLA = 'M286 500 C 400 620 624 620 738 500';
const QERPIKET = [
  'M360 560 L330 620',
  'M430 588 L416 656',
  'M512 596 L512 668',
  'M594 588 L608 656',
  'M664 560 L694 620',
];

export function Simboli({ madhesia = 40 }: { madhesia?: number }) {
  const { tema } = useTema();
  const n = tema.ngjyrat;
  const [nga, deri] = tema.emri === 'errët' ? ['#DCCBFB', n.kryesorja] : ['#8A5BB5', n.kryesorja];
  return (
    // viewBox prerë rreth simbolit, që të mbushë hapësirën e dhënë
    <Svg width={madhesia} height={madhesia} viewBox="262 236 500 500" accessibilityLabel={`Logo e ${aplikacioni.emri}`}>
      <Defs>
        <LinearGradient id="vetulla" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={n.theksi} />
          <Stop offset="1" stopColor={deri} />
        </LinearGradient>
        <LinearGradient id="qepalla" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={nga} />
          <Stop offset="1" stopColor={deri} />
        </LinearGradient>
      </Defs>
      <G fill="none" strokeLinecap="round" strokeLinejoin="round">
        <Path d={VETULLA} stroke="url(#vetulla)" strokeWidth={30} />
        <Path d={QEPALLA} stroke="url(#qepalla)" strokeWidth={36} />
        {QERPIKET.map((d) => (
          <Path key={d} d={d} stroke={n.kryesorja} strokeWidth={24} />
        ))}
      </G>
    </Svg>
  );
}

/** Simboli + emri i aplikacionit (emri merret nga konfigurimi, që të ndryshojë në një vend). */
export function LogoMeEmer({ madhesia = 64 }: { madhesia?: number }) {
  const styles = useStilet();
  return (
    <View style={styles.bashke}>
      <Simboli madhesia={madhesia} />
      <Text style={[styles.emri, { fontSize: madhesia * 0.5, lineHeight: madhesia * 0.6 }]}>{aplikacioni.emri}</Text>
    </View>
  );
}

const useStilet = krijoStilet((n) => ({
  bashke: { alignItems: 'center', gap: hapesira.s },
  emri: { fontFamily: fontet.serif, color: n.teksti, letterSpacing: 0.5 },
}));
