// KONFIGURIMI QENDROR: emri i aplikacionit dhe të dhënat e sallonit.
// Kur ta keni sallonin e vërtetë dhe emrin përfundimtar, ndryshoni VETËM këtë file.
//
// Rregull: mos shpikni të dhëna. Çdo fushë që ende s'e dimë mbetet null,
// dhe ekrani e fsheh vetë (p.sh. pa telefon s'del butoni "Telefono").

export const aplikacioni = {
  emri: 'FixIt', // i përkohshëm: propozimet ishin Nur, Hijeshi, Vela, Petale, Aura
  versioni: '1.0.0',
  /** Linku i faqes së privatësisë (GitHub Pages). null derisa të publikohet. */
  linkuIPrivatesise: null as string | null,
} as const;

export const salloni = {
  // TË PËRKOHSHME: emri dhe qyteti janë për provë, derisa të zgjidhet salloni i vërtetë.
  emri: 'Beauty Studio Elira',
  qyteti: 'Prishtinë',
  /** Rruga dhe numri, p.sh. "Rr. Agim Ramadani 12". */
  adresa: null as string | null,
  /** Në formatin ndërkombëtar, p.sh. "+38344123456". */
  telefoni: null as string | null,
  email: null as string | null,
  /** Vetëm emri i llogarisë, pa @. */
  instagram: null as string | null,
  /** Koordinatat për "Hap në hartë". */
  lokacioni: null as { lat: number; lng: number } | null,
  /** Dy-tre fjali për sallonin, nga vetë pronari. */
  pershkrimi: null as string | null,

  // FOTOT: vetëm foto të sallonit, me lejen e pronarit. Shembull:
  //   fotoKryesore: require("../../assets/salloni/kryesore.jpg"),
  //   galeria: [require("../../assets/salloni/punim-1.jpg"), ...],
  // Pa foto, Kreu përdor një kompozim tipografik dhe galeria nuk shfaqet.
  fotoKryesore: null as number | null,
  galeria: [] as number[],

  orari: 'E hënë – E shtunë · 09:00–19:00',

  // Orari që përdoret për oraret e lira (duhet të përputhet me tekstin më lart).
  // Ditët sipas JavaScript: 0 = e diel, 1 = e hënë, ... 6 = e shtunë.
  diteTePunes: [1, 2, 3, 4, 5, 6],
  hapetNe: 9, // 09:00
  mbylletNe: 19, // 19:00
  hapiMinuta: 30, // terminet fillojnë çdo 30 minuta
  diteParaprakisht: 14, // sa ditë përpara mund të rezervohet
} as const;
