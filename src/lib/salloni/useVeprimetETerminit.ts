import * as Haptics from 'expo-haptics';
import { useRef, useState } from 'react';
import { Alert } from 'react-native';

import { useToast } from '@/components/ui/Toast';
import { useMundTeVeproje, useQasjaESallonit } from './QasjaESallonit';
import { ditaESallonit, gabimiISallonit, oraESallonit, rpcSalloni } from './operacionet';
import { ditaMeFjale } from './datat';
import { dergoVendimin, llojiIGabimit, type TerminiISallonit } from './terminet';

export type Veprimi = 'konfirmuar' | 'refuzuar' | 'kryer' | 'anuluar';

const SUKSESI: Record<Veprimi, string> = {
  konfirmuar: 'Termini u pranua',
  refuzuar: 'Termini u refuzua',
  kryer: 'Termini u shënua si i kryer',
  anuluar: 'Termini u anulua',
};

/**
 * Veprimet mbi një termin, të njëjta te Sot, te Kërkesat dhe te detajet.
 * Një veprim në një kohë; pas suksesit ose konfliktit rilexohen të dhënat.
 */
export function useVeprimetETerminit(rifresko: () => Promise<void> | void) {
  const { provoPerseri } = useQasjaESallonit();
  const mundTeVeproje = useMundTeVeproje();
  const toast = useToast();
  const bllokimi = useRef(false);
  const poPyet = useRef(false);
  const [duke, setDuke] = useState<Veprimi | null>(null);
  const [gabimi, setGabimi] = useState('');

  async function vepro(id: number, veprimi: Veprimi, arsyeja?: string): Promise<boolean> {
    if (!mundTeVeproje() || bllokimi.current) return false;
    setDuke(veprimi);
    setGabimi('');
    try {
      if (veprimi === 'konfirmuar' || veprimi === 'refuzuar') {
        if (!await dergoVendimin(bllokimi, id, veprimi, arsyeja)) return false;
      } else {
        bllokimi.current = true;
        await (veprimi === 'anuluar'
          ? rpcSalloni('anulo_nga_salloni', { termini_id: id, arsyeja })
          : rpcSalloni('kryej_terminin', { termini_id: id }));
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      toast(SUKSESI[veprimi]);
      await rifresko();
      return true;
    } catch (e) {
      const lloji = llojiIGabimit(e);
      if (lloji === 'qasja') provoPerseri();
      else {
        setGabimi(lloji === 'konflikt' ? 'Termini ka ndryshuar ndërkohë. Shiko gjendjen e re.' : gabimiISallonit(e));
        if (lloji === 'konflikt') await rifresko();
      }
      return false;
    } finally {
      bllokimi.current = false;
      setDuke(null);
    }
  }

  /** Pyet para veprimit: salloni nuk mund ta kthejë mbrapsht pasi klientja njoftohet. */
  async function pyet(t: TerminiISallonit, veprimi: 'konfirmuar' | 'kryer') {
    if (poPyet.current) return;
    poPyet.current = true;
    // Shënimi i klientes shihet para pranimit, edhe kur pranohet nga lista. Po mungoi, pyetja del pa të.
    const shenimi = veprimi === 'konfirmuar'
      ? await rpcSalloni<string | null>('shenimi_i_klientes', { termini: t.id }).catch(() => null) : null;
    poPyet.current = false;
    if (!mundTeVeproje()) return;
    const kur = `${ditaMeFjale(ditaESallonit(new Date(t.starts_at)))} · ${oraESallonit(t.starts_at)}`;
    Alert.alert(veprimi === 'kryer' ? 'Termini u krye?' : 'Ta pranoj terminin?',
      `${t.customer_name ?? 'Pa emër'}\n${t.service_name}\n${kur}${shenimi ? `\n\nShënimi i klientes: ${shenimi}` : ''}`, [
        { text: 'Kthehu', style: 'cancel' },
        { text: veprimi === 'kryer' ? 'Po, u krye' : 'Prano', onPress: () => void vepro(t.id, veprimi) },
      ]);
  }

  return { vepro, pyet, duke, gabimi, setGabimi };
}
