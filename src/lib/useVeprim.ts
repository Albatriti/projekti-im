import { useRef, useState } from 'react';

import { neShqip } from '@/lib/gabimet';

/**
 * Një veprim i klientes: një nga një (dy prekje shpejt bëjnë një thirrje), me gabimin në shqip.
 * Mos përdor useRuaj te ekranet e klientes: ai lejon vetëm pronaren.
 */
export function useVeprim() {
  const lock = useRef(false);
  const [duke, setDuke] = useState(false);
  const [gabimi, setGabimi] = useState('');

  async function vepro(veprimi: () => Promise<void>): Promise<boolean> {
    if (lock.current) return false;
    lock.current = true;
    setDuke(true);
    setGabimi('');
    try {
      await veprimi();
      return true;
    } catch (e) {
      setGabimi(neShqip(e));
      return false;
    } finally {
      lock.current = false;
      setDuke(false);
    }
  }
  return { duke, gabimi, vepro };
}
