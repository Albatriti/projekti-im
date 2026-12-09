// Aplikacioni është për NJË beauty sallon. Të dhënat e tij janë këtu.
// Janë të përkohshme: i ndërrojmë kur ta zgjedhim sallonin e vërtetë.
export const salloni = {
  emri: 'Beauty Studio Elira',
  qyteti: 'Prishtinë',
  orari: 'E hënë – E shtunë · 09:00–19:00',

  // Orari që përdoret për oraret e lira (duhet të përputhet me tekstin më lart).
  // Ditët sipas JavaScript: 0 = e diel, 1 = e hënë, ... 6 = e shtunë.
  diteTePunes: [1, 2, 3, 4, 5, 6],
  hapetNe: 9, // 09:00
  mbylletNe: 19, // 19:00
  hapiMinuta: 30, // terminet fillojnë çdo 30 minuta
  diteParaprakisht: 14, // sa ditë përpara mund të rezervohet
} as const;
