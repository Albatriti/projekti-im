import { router, useNavigationContainerRef, usePathname } from 'expo-router';
import { useEffect, useRef } from 'react';

import { useQasjaESallonit } from '@/lib/salloni/QasjaESallonit';
import { useSesioni } from '@/lib/sesioni';

export default function HyrjaAutomatikeEPronarit({ ePare }: { ePare: boolean }) {
  const { perdoruesi, dukeLexuar } = useSesioni();
  const { qasja } = useQasjaESallonit();
  const shtegu = usePathname();
  const navigimi = useNavigationContainerRef();
  const id = perdoruesi?.id ?? null;
  const sesioniFundit = useRef<string | null | undefined>(undefined);
  const hyrjaNePritje = useRef<string | null>(null);

  useEffect(() => {
    if (dukeLexuar) return;
    if (sesioniFundit.current !== id) {
      // Sesioni i ruajtur nuk duhet ta ndërpresë një lidhje ose ekran të hapur.
      hyrjaNePritje.current = sesioniFundit.current === undefined ? null : id;
      sesioniFundit.current = id;
    }
    if (!id || hyrjaNePritje.current !== id || qasja === 'dukeKontrolluar') return;
    if (!ePare || !navigimi.isReady() || shtegu === '/hyrja') return;

    hyrjaNePritje.current = null;
    if (qasja === 'pronari' && shtegu !== '/salloni' && !shtegu.startsWith('/salloni/')) {
      router.replace('/salloni/permbledhje');
    }
  }, [dukeLexuar, ePare, id, navigimi, qasja, shtegu]);

  return null;
}
