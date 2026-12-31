import { useId, useRef, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useTema } from '@/theme/Tema';

// Gradienti i markës (lavandë → trëndafil, si logoja), si sfond që mbush prindin.
// Vendoset si fëmija i parë; përmbajtja e prindit del sipër tij.
export default function Gradienti({
  rrezja = 0,
  tejdukshmeria = 1,
  diagonal = true,
}: {
  rrezja?: number;
  tejdukshmeria?: number;
  diagonal?: boolean;
}) {
  const n = useTema().tema.ngjyrat;
  // id-ja duhet të jetë unike për çdo gradient në ekran (pa ":" që SVG s'i do)
  const id = `gr${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  // Në Android SVG me "100%" mban madhësinë e parë kur prindi zgjerohet (p.sh. "Vazhdo" → "Hyr dhe konfirmo"),
  // prandaj kur ndryshon madhësia vizatohet nga e para.
  const madhesiaEFundit = useRef<string | null>(null);
  const [vizatimi, setVizatimi] = useState('fillimi');
  function matMadhesine({ nativeEvent: { layout } }: LayoutChangeEvent) {
    const eRe = `${Math.round(layout.width)}x${Math.round(layout.height)}`;
    if (madhesiaEFundit.current !== null && madhesiaEFundit.current !== eRe) setVizatimi(eRe);
    madhesiaEFundit.current = eRe;
  }
  return (
    <View
      onLayout={matMadhesine}
      style={[StyleSheet.absoluteFill, { borderRadius: rrezja, overflow: 'hidden', opacity: tejdukshmeria }]}
      pointerEvents="none"
    >
      <Svg key={vizatimi} width="100%" height="100%">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2={diagonal ? '1' : '0'}>
            <Stop offset="0" stopColor={n.gradientiFillim} />
            <Stop offset="1" stopColor={n.gradientiFund} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}
