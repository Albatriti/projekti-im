import { krijoKlientTePerkohshem, supabase } from './supabase';

// Rikuperimi i fjalëkalimit me kod në email. Kodi verifikohet me një klient të përkohshëm, që llogaria
// të mos hapet në aplikacion (dhe ekrani të mos mbyllet) para se fjalëkalimi i ri të jetë ruajtur.

let iVerifikuari: { celesi: string; klienti: ReturnType<typeof krijoKlientTePerkohshem> } | null = null;

/** Dërgon kodin. Supabase nuk tregon nëse email-i ka llogari, prandaj as ne nuk e themi. */
export async function kerkoKodin(email: string): Promise<void> {
  iVerifikuari = null;
  const { error } = await supabase.auth.resetPasswordForEmail(email);
  if (error) throw new Error(error.message);
}

/** Verifikon kodin dhe ruan fjalëkalimin e ri. Pas kësaj hyhet normalisht me fjalëkalimin e ri. */
export async function ndryshoFjalekalimin(email: string, kodi: string, iRi: string): Promise<void> {
  // Kodi vlen vetëm një herë: nëse u pranua, por fjalëkalimi jo, prova tjetër vazhdon me të njëjtin verifikim.
  const celesi = `${email.toLowerCase()} ${kodi}`;
  if (iVerifikuari?.celesi !== celesi) {
    const klienti = krijoKlientTePerkohshem();
    const { error } = await klienti.auth.verifyOtp({ email, token: kodi, type: 'recovery' });
    if (error) throw new Error(error.message);
    iVerifikuari = { celesi, klienti };
  }
  const { klienti } = iVerifikuari;
  const { error } = await klienti.auth.updateUser({ password: iRi });
  if (error) throw new Error(error.message);
  iVerifikuari = null;
  // Mbyll hyrjet e vjetra në të gjithë telefonat. Nëse dështon, fjalëkalimi është ndryshuar gjithsesi.
  await klienti.auth.signOut({ scope: 'global' }).catch(() => {});
}
