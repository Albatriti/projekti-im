import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Text } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Ikona } from '@/components/Ikona';
import { krijoStilet, useTema } from '@/theme/Tema';
import { fontet, hapesira, hija, rrezja } from '@/theme/tokenat';

type Lloji = 'sukses' | 'info';
type Njoftimi = { id: number; teksti: string; lloji: Lloji };

const KohaNeEkran = 2600;
const ToastContext = createContext<(teksti: string, lloji?: Lloji) => void>(() => {});

/** shfaqToast("Termini u anulua") — njoftim i shkurtër poshtë ekranit, që zhduket vetë. */
export function useToast() {
  return useContext(ToastContext);
}

// Mbështjell aplikacionin; një njoftim në një kohë, mbi shiritin e skedave.
export function ToastProvider({ children }: { children: ReactNode }) {
  const [njoftimi, setNjoftimi] = useState<Njoftimi | null>(null);
  const kohematesi = useRef<ReturnType<typeof setTimeout> | null>(null);

  const shfaq = useCallback((teksti: string, lloji: Lloji = 'sukses') => {
    if (kohematesi.current) clearTimeout(kohematesi.current);
    setNjoftimi({ id: Date.now(), teksti, lloji });
    // Lexuesi i ekranit e lexon menjëherë
    AccessibilityInfo.announceForAccessibility(teksti);
    kohematesi.current = setTimeout(() => setNjoftimi(null), KohaNeEkran);
  }, []);

  return (
    <ToastContext.Provider value={shfaq}>
      {children}
      {njoftimi && <Pamja key={njoftimi.id} njoftimi={njoftimi} />}
    </ToastContext.Provider>
  );
}

function Pamja({ njoftimi }: { njoftimi: Njoftimi }) {
  const styles = useStilet();
  const n = useTema().tema.ngjyrat;
  const insets = useSafeAreaInsets();
  return (
    <Animated.View
      entering={FadeInDown.duration(220)}
      exiting={FadeOutDown.duration(180)}
      // 72 ≈ lartësia e shiritit të skedave, që toast-i të mos e mbulojë
      style={[styles.toast, { bottom: insets.bottom + 72 }]}
      pointerEvents="none"
    >
      <Ikona emri={njoftimi.lloji === 'sukses' ? 'ok' : 'pritje'} ngjyra={n.sfondi} madhesia={16} />
      <Text style={styles.teksti}>{njoftimi.teksti}</Text>
    </Animated.View>
  );
}

const useStilet = krijoStilet((n) => ({
  toast: {
    position: 'absolute',
    alignSelf: 'center',
    maxWidth: '88%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: hapesira.xs,
    paddingHorizontal: hapesira.m,
    paddingVertical: hapesira.s,
    borderRadius: rrezja.plote,
    backgroundColor: n.teksti,
    ...hija(n, 2),
  },
  teksti: { fontFamily: fontet.gjysmeITrashe, fontSize: 14, color: n.sfondi, flexShrink: 1 },
}));
