import { useCallback, useRef, type ComponentRef } from 'react';
import { TextInput, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollView, type View } from 'react-native';

import { useTastiera } from '@/lib/salloni/useTastiera';
import { hapesira } from '@/theme/tokenat';

/**
 * Kur hapet tastiera, fusha ku po shkruhet del mbi tastierë dhe mbi shiritin poshtë.
 * `dritarja` është View-ja rreth ScrollView-së, `lista` vetë ScrollView-ja.
 * `hapur`: me tastierën hapur hiqet zona e sigurt poshtë, sepse Android e fut tastierën brenda saj
 * dhe shiriti poshtë do të fryhej e do të mbulonte fushën.
 */
export function useFushaMbiTastiere() {
  const lista = useRef<ComponentRef<typeof ScrollView>>(null);
  const dritarja = useRef<ComponentRef<typeof View>>(null);
  const zhvendosja = useRef(0);
  const trego = useCallback(() => {
    setTimeout(() => {
      const fusha = TextInput.State.currentlyFocusedInput();
      if (!fusha || !dritarja.current) return;
      dritarja.current.measureInWindow((_x, y, _gj, lartesia) => {
        fusha.measureInWindow((_fx, fy, _fgj, fLartesia) => {
          const mbuluar = fy + fLartesia + hapesira.l - (y + lartesia);
          if (mbuluar > 0) lista.current?.scrollTo({ y: zhvendosja.current + mbuluar, animated: true });
        });
      });
    }, 150);
  }, []);
  const hapur = useTastiera(trego) > 0;
  const onScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    zhvendosja.current = e.nativeEvent.contentOffset.y;
  }, []);
  return { lista, dritarja, onScroll, trego, hapur };
}
