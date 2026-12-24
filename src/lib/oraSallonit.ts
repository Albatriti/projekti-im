export const ZONA_E_SALLONIT = 'Europe/Belgrade';
const dita = new Intl.DateTimeFormat('en-CA', { timeZone: ZONA_E_SALLONIT, year: 'numeric', month: '2-digit', day: '2-digit' });
const ora = new Intl.DateTimeFormat('sq-AL', { timeZone: ZONA_E_SALLONIT, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
export function ditaESallonit(date = new Date()) {
  const p = dita.formatToParts(date);
  return ['year', 'month', 'day'].map((k) => p.find((x) => x.type === k)?.value).join('-');
}
export function shtoDite(day: string, number: number) {
  const d = new Date(day + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + number);
  return d.toISOString().slice(0, 10);
}
export function oraESallonit(instant: string) { return ora.format(new Date(instant)); }

const pjesetEKohes = new Intl.DateTimeFormat('en-CA', {
  timeZone: ZONA_E_SALLONIT, year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});
export function kohaESallonit(day: string, time: string) {
  const deshiruar = Date.parse(day + 'T' + time + ':00Z');
  if (!Number.isFinite(deshiruar)) throw new Error('Kontrollo daten dhe oren.');
  let kandidati = deshiruar;
  // Convert the requested wall-clock time using the salon timezone.
  for (let i = 0; i < 2; i++) {
    const p = pjesetEKohes.formatToParts(new Date(kandidati));
    const v = (key: string) => Number(p.find((x) => x.type === key)?.value);
    kandidati += deshiruar - Date.UTC(v('year'), v('month') - 1, v('day'), v('hour'), v('minute'));
  }
  const momenti = new Date(kandidati);
  if (ditaESallonit(momenti) !== day || oraESallonit(momenti.toISOString()) !== time) {
    throw new Error('Kontrollo daten dhe oren.');
  }
  return momenti.toISOString();
}

export function mesnataESallonit(day: string) {
  return kohaESallonit(day, '00:00');
}
