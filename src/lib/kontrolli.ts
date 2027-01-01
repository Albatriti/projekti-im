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

/** Kodi i rikuperimit. Supabase lejon 6–10 shifra, sipas konfigurimit. */
export function gabimIKodit(kodi: string): string | null {
  const paster = kodi.trim();
  if (!paster) return 'Shkruaj kodin që të erdhi në email.';
  if (!/^\d{6,10}$/.test(paster)) return 'Kodi nuk është i plotë. Kontrolloje te email-i.';
  return null;
}

// Profili (rregullat janë të njëjta me kontrollet në databazë, j9-profili-preferuarit.sql)
export function gabimIEmrit(emri: string): string | null {
  const paster = emri.trim();
  if (paster.length < 2) return 'Shkruaj emrin (të paktën 2 shkronja).';
  if (paster.length > 60) return 'Emri është shumë i gjatë.';
  return null;
}

/** Telefoni është opsional. Lejohen shifra, hapësira dhe "+" në fillim. */
export function gabimITelefonit(telefoni: string): string | null {
  const paster = telefoni.trim();
  if (!paster) return null;
  if (!/^\+?[0-9 ]{6,20}$/.test(paster)) return 'Shkruaje vetëm me shifra, p.sh. +383 44 123 456';
  return null;
}
