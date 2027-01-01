// KONFIGURIMI QENDROR: emri i aplikacionit dhe të dhënat e sallonit.
// Kur ta keni sallonin e vërtetë ndryshoni VETËM këtë file.
//
// Rregull: mos shpikni të dhëna. Çdo fushë që ende s'e dimë mbetet null,
// dhe ekrani e fsheh vetë (p.sh. pa telefon s'del butoni "Telefono").

export const aplikacioni = {
  emri: 'Bellora', // i njëjti emër duhet edhe te app.json ("name")
  versioni: '1.0.0',
  /** I njëjti email që është te politika e privatësisë. */
  emailiIKontaktit: 'albatritalushaj10@gmail.com',
  /** Faqja e privatësisë: docs/privatesia.html, e publikuar me GitHub Pages. */
  linkuIPrivatesise: 'https://albatriti.github.io/projekti-im/privatesia.html' as string | null,
} as const;

export const salloni = {
  emri: 'Sibel Glam Studio',
  qyteti: 'Istog',
  /** Rruga dhe numri, p.sh. "Rr. Agim Ramadani 12". */
  adresa: 'Rr. Lidhja e Prizrenit' as string | null,
  /** Në formatin ndërkombëtar, p.sh. "+38344123456". */
  telefoni: '+38349991442' as string | null,
  email: null as string | null,
  /** Vetëm emri i llogarisë, pa @. */
  instagram: 'sibel_glam_studio' as string | null,
  /** Koordinatat për "Hap në hartë". */
  lokacioni: { lat: 42.777198, lng: 20.490841 } as { lat: number; lng: number } | null,
  /** Dy-tre fjali për sallonin, nga vetë pronari. */
  pershkrimi:
    'Sibel Glam Studio është një sallon modern bukurie në Istog, ku ofrojmë shërbime profesionale për flokë, grim, thonj, vetulla dhe qerpikë. Synojmë që çdo kliente të ndihet e veçantë dhe të largohet nga salloni e kënaqur me pamjen e saj.' as string | null,

  // FOTOT: vetëm foto të sallonit, me lejen e pronarit. Shembull:
  //   fotoKryesore: require("../../assets/salloni/kryesore.jpg"),
  //   galeria: [require("../../assets/salloni/punim-1.jpg"), ...],
  // Pa foto, Kreu përdor një kompozim tipografik dhe galeria nuk shfaqet.
  fotoKryesore: null as number | null,
  galeria: [] as number[],

  // Orari i konfirmuar nga salloni (dhjetor 2026). Pushimi: 13:00–13:30.
  orari: 'E hënë – E premte · 09:00–18:00, E shtunë · 09:00–17:00',

  // Rezervë, vetëm kur serveri nuk i jep oraret. E shtuna dhe pushimi janë në databazë.
  // Ditët sipas JavaScript: 0 = e diel, 1 = e hënë, ... 6 = e shtunë.
  diteTePunes: [1, 2, 3, 4, 5, 6],
  hapetNe: 9, // 09:00
  mbylletNe: 18, // 18:00
  hapiMinuta: 30, // terminet fillojnë çdo 30 minuta
  diteParaprakisht: 14, // sa ditë përpara mund të rezervohet
} as const;
