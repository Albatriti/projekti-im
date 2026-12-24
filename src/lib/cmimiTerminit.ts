const euro = new Intl.NumberFormat('sq-AL', { style: 'currency', currency: 'EUR', maximumFractionDigits: 2 });

export function formatoEuro(vlera: number) {
  return euro.format(vlera);
}

export function cmimiTerminit(rezervuar?: number | null, aktual?: number | null) {
  if (rezervuar != null) return { etiketa: 'Çmimi i rezervuar', vlera: formatoEuro(rezervuar) };
  if (aktual != null) return { etiketa: 'Çmimi aktual', vlera: formatoEuro(aktual) };
  return { etiketa: 'Çmimi i padisponueshëm', vlera: null };
}
