// Gabimet që vijnë nga Supabase (dhe nga rrjeti) janë në anglisht.
// Këtu i kthejmë në shqip, që klientja të kuptojë çfarë ndodhi.
// Krahasimi bëhet me shkronja të vogla dhe me një pjesë të mesazhit, sepse disa mesazhe ndryshojnë pak
// (p.sh. "Password should be at least 6 characters." ose me tekst shtesë në fund).

const PERKTHIMET: [pjesa: string, shqip: string][] = [
  // Hyrja
  ['invalid login credentials', 'Email-i ose fjalëkalimi është gabim.'],
  ['email not confirmed', 'Email-i nuk është konfirmuar ende. Shkruaj kodin që të erdhi në email.'],
  // Kodet nga email-i (para "is invalid", që është për email-in)
  ['token has expired', 'Kodi është i gabuar ose ka skaduar. Kontrolloje, ose kërko një kod të ri.'],
  ['link is invalid', 'Kodi është i gabuar ose ka skaduar. Kontrolloje, ose kërko një kod të ri.'],
  ['should be different from the old', 'Ky është fjalëkalimi i vjetër. Shkruaj një tjetër.'],
  ['not authorized', 'Kodi nuk u dërgua dot te ky email. Na shkruaj te salloni.'],
  ['error sending', 'Email-i nuk u dërgua dot. Provo sërish pas pak.'],
  // Regjistrimi
  ['user already registered', 'Ky email ka tashmë llogari. Provo të hysh.'],
  ['already been registered', 'Ky email ka tashmë llogari. Provo të hysh.'],
  ['password should be at least', 'Fjalëkalimi duhet të ketë të paktën 6 shkronja.'],
  ['password is known to be weak', 'Ky fjalëkalim është shumë i thjeshtë. Zgjidh një më të fortë.'],
  ['unable to validate email address', 'Email-i nuk është i saktë. Kontrollo si e ke shkruar.'],
  ['is invalid', 'Email-i nuk është i saktë. Kontrollo si e ke shkruar.'],
  ['signups not allowed', 'Krijimi i llogarive është i mbyllur për momentin.'],
  ['anonymous sign-ins are disabled', 'Shkruaj email-in dhe fjalëkalimin.'],
  // Shumë përpjekje
  ['rate limit', 'Shumë përpjekje njëra pas tjetrës. Prit pak minuta dhe provo sërish.'],
  ['for security purposes', 'Shumë përpjekje njëra pas tjetrës. Prit pak dhe provo sërish.'],
  // Rrjeti
  ['network request failed', 'Nuk ka lidhje me internetin. Kontrollo internetin dhe provo sërish.'],
  ['failed to fetch', 'Nuk ka lidhje me internetin. Kontrollo internetin dhe provo sërish.'],
  ['fetch failed', 'Nuk ka lidhje me internetin. Kontrollo internetin dhe provo sërish.'],
  // Sesioni ka skaduar
  ['jwt expired', 'Sesioni ka skaduar. Dil dhe hyr sërish.'],
];

/** Mesazhi i gabimit në shqip. Nëse s'e njohim, një mesazh i përgjithshëm (origjinali shkon në konsolë). */
export function neShqip(gabimi: unknown, rezerve = 'Diçka shkoi keq. Provo sërish.'): string {
  // Supabase (databaza) ndonjëherë e kthen gabimin si objekt të thjeshtë { message, details },
  // jo si Error. Prandaj e lexojmë "message" nga çdo objekt, dhe "details" për më shumë informacion.
  const mesazhi = mesazhiIGabimit(gabimi);
  const iVogel = mesazhi.toLowerCase();

  const gjetur = PERKTHIMET.find(([pjesa]) => iVogel.includes(pjesa));
  if (gjetur) return gjetur[1];

  // Mesazhet që i shkruajmë vetë janë tashmë në shqip (p.sh. "Kjo orë sapo u zu.").
  if (/[ëç]/i.test(mesazhi)) return mesazhi;

  console.warn('Gabim i papërkthyer:', mesazhi);
  return rezerve;
}

function mesazhiIGabimit(gabimi: unknown): string {
  if (typeof gabimi === 'string') return gabimi;
  if (gabimi && typeof gabimi === 'object') {
    const { message, details } = gabimi as { message?: unknown; details?: unknown };
    return [message, details].filter((x) => typeof x === 'string' && x).join(' ');
  }
  return '';
}
