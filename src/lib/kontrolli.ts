// Kontrolli i formularit të hyrjes, para se të thirret serveri.
// Kthen mesazhin e gabimit në shqip, ose null kur gjithçka është në rregull.

/** Minimumi i Supabase Auth për fjalëkalimin. */
export const FJALEKALIMI_MIN = 6;

export function gabimIEmailit(email: string): string | null {
  const paster = email.trim();
  if (!paster) return 'Shkruaj email-in.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(paster)) return 'Ky nuk duket si email. Shembull: emri@gmail.com';
  return null;
}

/** Gjatësia kontrollohet vetëm kur krijohet llogari (te hyrja, serveri thotë nëse është gabim). */
export function gabimIFjalekalimit(fjalekalimi: string, menyra: 'hyr' | 'krijo'): string | null {
  if (!fjalekalimi) return 'Shkruaj fjalëkalimin.';
  if (menyra === 'krijo' && fjalekalimi.length < FJALEKALIMI_MIN) {
    return `Fjalëkalimi duhet të ketë të paktën ${FJALEKALIMI_MIN} shenja.`;
  }
  return null;
}
