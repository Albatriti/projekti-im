import { useRef, useState } from 'react';

import { useMundTeVeproje, useQasjaESallonit } from './QasjaESallonit';
import { gabimiISallonit } from './operacionet';
import { llojiIGabimit } from './terminet';

export function useRuaj() {
  const { provoPerseri } = useQasjaESallonit();
  const mundTeVeproje = useMundTeVeproje();
  const lock = useRef(false);
  const [duke, setDuke] = useState(false);
  const [mesazhi, setMesazhi] = useState('');
  async function ruaj(veprimi: () => Promise<void>, suksesi = 'U ruajt.') {
    if (!mundTeVeproje() || lock.current) return;
    lock.current = true;
    setDuke(true);
    setMesazhi('');
    try { await veprimi(); setMesazhi(suksesi); }
    catch (e) {
      if (llojiIGabimit(e) === 'qasja') provoPerseri();
      else setMesazhi(gabimiISallonit(e));
    } finally { lock.current = false; setDuke(false); }
  }
  return { duke, mesazhi, setMesazhi, ruaj };
}
