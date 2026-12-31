// Sistemi i dizajnit: të gjitha ngjyrat, fontet, hapësirat dhe rrezet e aplikacionit.
// Asnjë ekran nuk shkruan kod hex ose numër të rastësishëm: gjithçka merret nga këtu.

// #region ngjyrat
export type Ngjyrat = {
  sfondi: string; // sfondi i ekranit
  siperfaqja: string; // kartat, fushat, shiriti poshtë
  siperfaqjaENgritur: string; // bottom sheet, karta e zgjedhur
  kufiri: string; // vijat dhe kufijtë e hollë
  teksti: string; // teksti kryesor
  tekstiDyte: string; // përshkrime
  tekstiZbehte: string; // etiketa të vogla, placeholder
  kryesorja: string; // butoni kryesor, gjendja aktive
  mbiKryesoren: string; // teksti mbi butonin kryesor
  kryesorjaEButë: string; // sfond i lehtë për elementin aktiv
  theksi: string; // trëndafili: detaje të vogla, jo tekst i gjatë
  theksiEButë: string; // sfond i lehtë trëndafili
  /** Gradienti i markës (lavandë → trëndafil, si logoja): butoni kryesor, zgjedhjet aktive. */
  gradientiFillim: string;
  gradientiFund: string;
  // Statuset (kuptohen edhe pa ngjyrë: kanë gjithmonë tekst dhe ikonë)
  pritje: string;
  pritjeSfondi: string;
  sukses: string;
  suksesSfondi: string;
  gabim: string;
  gabimSfondi: string;
  neutral: string;
  neutralSfondi: string;
  hijeja: string;
  /** Teksti mbi një foto të errësuar (i njëjtë në të dyja temat). */
  mbiFoto: string;
  /** Shtresa e errët mbi foto, që teksti të lexohet. */
  erresimiIFotos: string;
};

// E errëta: vjollca mbetet, por më e butë dhe më elegante se më parë.
export const errët: Ngjyrat = {
  sfondi: '#100E14',
  siperfaqja: '#19161F',
  siperfaqjaENgritur: '#231E2B',
  kufiri: '#332C3D',
  teksti: '#FAF7FC',
  tekstiDyte: '#B7AFBF',
  tekstiZbehte: '#91889B', // kontrast mbi 4.5:1 në çdo sfond
  kryesorja: '#C3A6F4', // lavandë
  mbiKryesoren: '#1B1423', // tekst i errët mbi lavandë (kontrast 9:1)
  kryesorjaEButë: 'rgba(195,166,244,0.14)',
  theksi: '#E2B6BF',
  theksiEButë: 'rgba(226,182,191,0.14)',
  gradientiFillim: '#C3A6F4',
  gradientiFund: '#E2B6BF', // teksti mbi të mbetet mbiKryesoren (i errët)
  pritje: '#F2C76E',
  pritjeSfondi: 'rgba(242,199,110,0.14)',
  sukses: '#86D4B0',
  suksesSfondi: 'rgba(134,212,176,0.14)',
  gabim: '#F2A0A0',
  gabimSfondi: 'rgba(242,160,160,0.14)',
  neutral: '#A39BAD',
  neutralSfondi: 'rgba(163,155,173,0.14)',
  hijeja: '#000000',
  mbiFoto: '#FFFFFF',
  erresimiIFotos: 'rgba(16,14,20,0.55)',
};

// E çelëta: vjollca e thellë si ngjyrë kryesore, teksti i errët për lexim të lehtë.
export const çelët: Ngjyrat = {
  sfondi: '#FBF9FC',
  siperfaqja: '#FFFFFF',
  siperfaqjaENgritur: '#F3EEF7',
  kufiri: '#E7E0ED',
  teksti: '#241B2B',
  tekstiDyte: '#6E6177', // kontrast 5.9:1 mbi të bardhë
  tekstiZbehte: '#74697B', // kontrast mbi 4.5:1 në çdo sfond
  kryesorja: '#72459B',
  mbiKryesoren: '#FFFFFF', // kontrast 7.6:1
  kryesorjaEButë: 'rgba(114,69,155,0.09)',
  theksi: '#B87589', // vetëm dekor: si tekst nuk lexohet mjaftueshëm
  theksiEButë: 'rgba(184,117,137,0.10)',
  gradientiFillim: '#72459B',
  gradientiFund: '#A2566D', // trëndafil i thellë: teksti i bardhë lexohet (kontrast mbi 5:1)
  pritje: '#8A5A00',
  pritjeSfondi: 'rgba(214,150,20,0.13)',
  sukses: '#1A6B4A',
  suksesSfondi: 'rgba(31,122,85,0.10)',
  gabim: '#B23A48',
  gabimSfondi: 'rgba(178,58,72,0.09)',
  neutral: '#685B71',
  neutralSfondi: 'rgba(110,97,119,0.10)',
  hijeja: '#3A2350',
  mbiFoto: '#FFFFFF',
  erresimiIFotos: 'rgba(16,14,20,0.55)',
};
// #endregion

// #region hapesirat
// Vetëm këto vlera: 4, 8, 12, 16, 20, 24, 32, 40.
export const hapesira = {
  xxs: 4,
  xs: 8,
  s: 12,
  m: 16,
  l: 20,
  xl: 24,
  xxl: 32,
  xxxl: 40,
} as const;

export const rrezja = {
  e_vogel: 8, // etiketa të vogla
  mesatare: 14, // butona, fusha, orare, kutitë e ikonave
  e_madhe: 16, // karta
  shume_e_madhe: 24, // bottom sheet, foto
  plote: 999, // pill, rreth
} as const;

export const ikona = {
  e_vogel: 14,
  mesatare: 18,
  e_madhe: 22,
  shume_e_madhe: 28,
} as const;

/** Prekja minimale (Apple 44, Android 48). */
export const prekjaMin = 48;
// #endregion

// #region tipografia
// Dy familje: Cormorant Garamond (titujt, editorial) dhe Manrope (gjithçka tjetër).
// Me fonte të personalizuara nuk vendosim fontWeight: çdo peshë është skedar i vetin.
export const fontet = {
  serif: 'CormorantGaramond_600SemiBold',
  serifMesatar: 'CormorantGaramond_500Medium',
  serifKursiv: 'CormorantGaramond_500Medium_Italic',
  normal: 'Manrope_400Regular',
  mesatar: 'Manrope_500Medium',
  gjysmeITrashe: 'Manrope_600SemiBold',
  iTrashe: 'Manrope_700Bold',
} as const;

export const tipografia = {
  hero: { fontFamily: fontet.serif, fontSize: 40, lineHeight: 44, letterSpacing: -0.4 },
  titulliEkranit: { fontFamily: fontet.serif, fontSize: 32, lineHeight: 36, letterSpacing: -0.3 },
  titulliSeksionit: { fontFamily: fontet.serif, fontSize: 24, lineHeight: 28 },
  titulliIVogel: { fontFamily: fontet.serif, fontSize: 20, lineHeight: 24 },
  // Numrat (data, totali) në serif, si titujt: zgjedhje e ekipit
  numri: { fontFamily: fontet.serif, fontSize: 26, lineHeight: 30 },
  numriIMadh: { fontFamily: fontet.serif, fontSize: 28, lineHeight: 32 },
  emriSherbimit: { fontFamily: fontet.gjysmeITrashe, fontSize: 16, lineHeight: 22 },
  cmimi: { fontFamily: fontet.iTrashe, fontSize: 16, lineHeight: 22 },
  teksti: { fontFamily: fontet.normal, fontSize: 15, lineHeight: 22 },
  pershkrimi: { fontFamily: fontet.normal, fontSize: 14, lineHeight: 20 },
  ndihmes: { fontFamily: fontet.normal, fontSize: 13, lineHeight: 18 },
  etiketa: { fontFamily: fontet.mesatar, fontSize: 12, lineHeight: 16, letterSpacing: 0.2 },
  mbititull: { fontFamily: fontet.gjysmeITrashe, fontSize: 11, lineHeight: 14, letterSpacing: 1.4 },
  butoni: { fontFamily: fontet.gjysmeITrashe, fontSize: 16, lineHeight: 20 },
  statusi: { fontFamily: fontet.gjysmeITrashe, fontSize: 12, lineHeight: 16 },
  gabimi: { fontFamily: fontet.mesatar, fontSize: 14, lineHeight: 20 },
} as const;
// #endregion

// #region hijet
// Hije shumë të lehta, vetëm për elementet që "notojnë" (bottom sheet, butoni Rezervo).
export function hija(ngjyrat: Ngjyrat, niveli: 1 | 2 = 1) {
  return {
    shadowColor: ngjyrat.hijeja,
    shadowOffset: { width: 0, height: niveli === 1 ? 4 : 10 },
    shadowOpacity: niveli === 1 ? 0.12 : 0.2,
    shadowRadius: niveli === 1 ? 12 : 24,
    elevation: niveli === 1 ? 3 : 8,
  };
}
// #endregion

/** Ngjyrat zyrtare të logos së Google; nuk ndryshojnë me temën. */
export const ngjyratGoogle = { kuqe: '#EA4335', kaltër: '#4285F4', verdhë: '#FBBC05', gjelbër: '#34A853' } as const;

export type Tema = {
  emri: 'errët' | 'çelët';
  ngjyrat: Ngjyrat;
};
