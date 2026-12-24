import { useEffect, useState } from 'react';

/** Koha tani, e rifreskuar çdo 30 sekonda ("pas 25 min" nuk mbetet i vjetër në ekran). */
export function useTani(): number {
  const [tani, setTani] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setTani(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);
  return tani;
}
