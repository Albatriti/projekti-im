import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { merrKategorite, type Kategoria } from '@/data/api';

export function useKategoriteESallonit() {
  const [kategorite, setKategorite] = useState<Kategoria[]>([]);
  useFocusEffect(useCallback(() => {
    let aktiv = true;
    void merrKategorite().then((r) => { if (aktiv) setKategorite(r); }).catch(() => {});
    return () => { aktiv = false; };
  }, []));
  return kategorite;
}
