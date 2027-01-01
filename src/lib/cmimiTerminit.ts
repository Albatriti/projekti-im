/**
 * 15 → "15 €", 12.5 → "12,50 €", 1640.5 → "1 640,50 €". Njëlloj kudo.
 * E shkruajmë vetë, sepse Intl jep rezultat tjetër në telefona të ndryshëm ("€15.00").
 */
export function formatoEuro(vlera: number) {
  const [euro, cent] = vlera.toFixed(2).split('.');
  const meHapesira = euro.replace(/\B(?=(\d{3})+$)/g, '\u00a0');
  return `${meHapesira}${cent === '00' ? '' : `,${cent}`}\u00a0€`;
}

export function cmimiTerminit(rezervuar?: number | null, aktual?: number | null) {
  if (rezervuar != null) return { etiketa: 'Çmimi i rezervuar', vlera: formatoEuro(rezervuar) };
  if (aktual != null) return { etiketa: 'Çmimi aktual', vlera: formatoEuro(aktual) };
  return { etiketa: 'Çmimi i padisponueshëm', vlera: null };
}
