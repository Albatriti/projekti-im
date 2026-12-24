import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { useSinjaliITermineve } from '@/lib/njoftimet';
import { useQasjaESallonit } from './QasjaESallonit';
import { bashkoFaqen, llojiIGabimit, merrNumrinNePritje, merrTerminetESallonit, type Filtrat, type Kursori, type TerminiISallonit } from './terminet';

type Gjendja = {
  terminet: TerminiISallonit[];
  duke: 'fillimi' | 'rifreskim' | 'faqja' | null;
  gabim: boolean;
  para?: Kursori;
  nePritje?: number;
};

const fillimi: Gjendja = { terminet: [], duke: 'fillimi', gabim: false };

export function useTerminetESallonit(id?: number, filtrat?: Filtrat) {
  const kerkimi = filtrat?.kerkimi ?? '';
  const data = filtrat?.data ?? '';
  const kategoria = filtrat?.kategoria ?? null;
  const statusi = filtrat?.statusi ?? null;
  const renditja = filtrat?.renditja ?? 'fillimi_asc';
  const ndryshimi = useSinjaliITermineve();
  const { provoPerseri } = useQasjaESallonit();
  const kerkesa = useRef<AbortController | null>(null);
  const [gjendja, setGjendja] = useState(fillimi);
  const leximiIFundit = useRef<unknown>(null);

  const ngarko = useCallback(async (duke: NonNullable<Gjendja['duke']>, para?: Kursori) => {
    if (duke === 'faqja' && (kerkesa.current || para === undefined)) return;
    kerkesa.current?.abort();
    const kontrolli = new AbortController();
    kerkesa.current = kontrolli;
    setGjendja((e) => duke === 'fillimi'
      ? { ...fillimi, nePritje: e.nePritje }
      : { ...e, duke, gabim: false });

    try {
      const [faqja, nePritje] = await Promise.all([
        merrTerminetESallonit(kontrolli.signal, id, para,
          id === undefined ? { kerkimi, data, kategoria, statusi, renditja } : undefined),
        id === undefined && duke !== 'faqja' ? merrNumrinNePritje(kontrolli.signal) : undefined,
      ]);
      if (kontrolli.signal.aborted) return;
      setGjendja((e) => ({
        ...bashkoFaqen(e.terminet, faqja, duke === 'faqja', id),
        nePritje: nePritje ?? e.nePritje,
        duke: null,
        gabim: false,
      }));
    } catch (gabimi) {
      if (kontrolli.signal.aborted) return;
      if (llojiIGabimit(gabimi) === 'qasja') {
        setGjendja(fillimi);
        provoPerseri();
      } else {
        setGjendja((e) => ({ ...e, duke: null, gabim: true }));
      }
    } finally {
      if (kerkesa.current === kontrolli) kerkesa.current = null;
    }
  }, [id, provoPerseri, kerkimi, data, kategoria, statusi, renditja]);

  useFocusEffect(useCallback(() => {
    // Each notification revision invalidates the focused query.
    void ndryshimi;
    // Të njëjtët filtra: lista mbetet në ekran derisa të vijë e reja, pa u zbrazur.
    void ngarko(leximiIFundit.current === ngarko ? 'rifreskim' : 'fillimi');
    leximiIFundit.current = ngarko;
    return () => {
      kerkesa.current?.abort();
      kerkesa.current = null;
    };
  }, [ngarko, ndryshimi]));

  return { ...gjendja, ngarko };
}
