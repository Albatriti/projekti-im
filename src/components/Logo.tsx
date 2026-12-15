import { Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { aplikacioni } from '@/constants/salloni';
import { krijoStilet, useTema } from '@/theme/Tema';
import { fontet, hapesira } from '@/theme/tokenat';

// Simboli i aplikacionit: një petale (sythi i bukurisë) mbi një hark (buza e pasqyrës / fusha e orës)
// dhe një pikë (momenti i terminit). E njëjta gjeometri si te assets/brand/*.svg.
const PETALJA = 'M512 190 C 684 318 690 588 512 742 C 334 588 340 318 512 190 Z';
const VIJA = 'M512 300 C 588 390 596 520 512 642';
const HARKU = 'M286 610 A 232 232 0 0 0 738 610';

export function Simboli({ madhesia = 40 }: { madhesia?: number }) {
  const { tema } = useTema();
  const eErret = tema.emri === 'errët';
  const [nga, deri] = eErret ? ['#D9C6FA', '#C3A6F4'] : ['#8A5BB5', '#72459B'];
  return (
    <Svg width={madhesia} height={madhesia} viewBox="100 150 824 760" accessibilityLabel={`Logo e ${aplikacioni.emri}`}>
      <Defs>
        <LinearGradient id="petalja" x1="0.2" y1="0" x2="0.8" y2="1">
          <Stop offset="0" stopColor={nga} />
          <Stop offset="1" stopColor={deri} />
        </LinearGradient>
      </Defs>
      <Path d={PETALJA} fill="url(#petalja)" />
      <Path
        d={VIJA}
        fill="none"
        stroke={tema.ngjyrat.sfondi}
        strokeWidth={10}
        strokeLinecap="round"
        opacity={0.55}
      />
      <Path d={HARKU} fill="none" stroke={tema.ngjyrat.kryesorja} strokeWidth={30} strokeLinecap="round" />
      <Circle cx={742} cy={610} r={26} fill={tema.ngjyrat.theksi} />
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
