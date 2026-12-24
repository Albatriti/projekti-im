import { useEffect, useState } from 'react';
import { Keyboard } from 'react-native';

/** Lartësia e tastierës, ose 0 kur është e mbyllur. `kurHapet` thirret sa herë që hapet. */
export function useTastiera(kurHapet?: () => void) {
  const [lartesia, setLartesia] = useState(0);
  useEffect(() => {
    const hapet = Keyboard.addListener('keyboardDidShow', (e) => {
      setLartesia(e.endCoordinates.height);
      kurHapet?.();
    });
    const mbyllet = Keyboard.addListener('keyboardDidHide', () => setLartesia(0));
    return () => { hapet.remove(); mbyllet.remove(); };
  }, [kurHapet]);
  return lartesia;
}
