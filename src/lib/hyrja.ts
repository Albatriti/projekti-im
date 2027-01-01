import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Session } from "@supabase/supabase-js";

import { CELESI_I_SESIONIT, supabase } from "./supabase";

// Hyrja në llogari me Supabase Auth (email + fjalëkalim). Plotësoni TODO 1–4 (karta e studentit, hapi B).
// hyrja-offline.ts ka të njëjtat funksione pa internet; sesioni.tsx zgjedh njërin prej tyre.

export type Perdoruesi = { id: string; email: string };

function ngaSesioni(sesioni: Session | null): Perdoruesi | null {
  return sesioni ? { id: sesioni.user.id, email: sesioni.user.email ?? "" } : null;
}

// TODO 1: supabase.auth.signInWithPassword. Kur kthehet error: throw new Error(error.message).
export async function hyr(email: string, fjalekalimi: string): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({ email, password: fjalekalimi });
  if (error) throw new Error(error.message);
}

// TODO 2: supabase.auth.signUp. Ktheni "hyri" kur data.session ekziston; "konfirmo" kur është null
// (projekti kërkon konfirmimin e email-it).
export async function krijoLlogari(email: string, fjalekalimi: string): Promise<"hyri" | "konfirmo"> {
  const { data, error } = await supabase.auth.signUp({ email, password: fjalekalimi });
  if (error) throw new Error(error.message);
  // Me konfirmim të ndezur, për email-in që ka llogari Supabase s'kthen gabim dhe s'dërgon kod: vetëm listë bosh.
  if (data.user?.identities?.length === 0) throw new Error("User already registered");
  // Me "Confirm email" të fikur, Supabase e kthen sesionin menjëherë.
  return data.session ? "hyri" : "konfirmo";
}

/** Kodi nga email-i e konfirmon llogarinë e re dhe e hap sesionin. */
export async function konfirmoEmailin(email: string, kodi: string): Promise<void> {
  const { error } = await supabase.auth.verifyOtp({ email, token: kodi, type: "email" });
  if (error) throw new Error(error.message);
}

export async function dergoKodinEKonfirmimit(email: string): Promise<void> {
  const { error } = await supabase.auth.resend({ type: "signup", email });
  if (error) throw new Error(error.message);
}

// TODO 3: supabase.auth.signOut.
export async function dil(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error(error.message);
}

// Fshin llogarinë e përdoruesit të kyçur dhe terminet e tij, me funksionin fshij_llogarine
// në server (supabase/j8-fshij-llogarine.sql). Pastaj fshihet sesioni në telefon.
export async function fshijLlogarine(): Promise<void> {
  const { error } = await supabase.rpc("fshij_llogarine");
  if (error) throw new Error(error.message);
  // Llogaria s'ekziston më, prandaj vetëm sesioni lokal ("local"), pa e pyetur serverin.
  await supabase.auth.signOut({ scope: "local" });
}

/** Sa presim rinovimin e hyrjes para se ta hapim aplikacionin. */
const PRITJA_E_SESIONIT_MS = 2500;

// Kush ishte i kyçur së fundi, i lexuar vetëm nga telefoni. Të dhënat i mbron serveri, jo ky lexim.
async function perdoruesiIRuajtur(): Promise<Perdoruesi | null> {
  try {
    return ngaSesioni(JSON.parse((await AsyncStorage.getItem(CELESI_I_SESIONIT)) ?? "null"));
  } catch {
    return null;
  }
}

// TODO 4: supabase.auth.onAuthStateChange. Për çdo ngjarje thirreni ndryshoi(ngaSesioni(sesioni));
// ktheni funksionin që e ndal dëgjimin. Deri atëherë askush s'ka hyrë.
export function degjoSesionin(ndryshoi: (p: Perdoruesi | null) => void): () => void {
  // Pa internet, Supabase provon rreth 25 sekonda ta rinovojë hyrjen e skaduar dhe pastaj thotë "askush".
  // Prandaj pas pak hapemi me llogarinë e ruajtur në telefon. Kur kthehet interneti, vjen ngjarja e vërtetë.
  let radha = 0;
  const ngaTelefoni = async () => {
    const kjo = ++radha;
    const p = await perdoruesiIRuajtur();
    if (kjo === radha) ndryshoi(p);
  };
  const pritja = setTimeout(() => void ngaTelefoni(), PRITJA_E_SESIONIT_MS);

  // Ngjarja e parë (INITIAL_SESSION) vjen me sesionin e ruajtur në telefon,
  // pastaj SIGNED_IN, SIGNED_OUT, TOKEN_REFRESHED etj.
  const { data } = supabase.auth.onAuthStateChange((ngjarja, sesioni) => {
    clearTimeout(pritja);
    if (ngjarja === "INITIAL_SESSION" && !sesioni) {
      void ngaTelefoni();
      return;
    }
    radha++;
    ndryshoi(ngaSesioni(sesioni));
  });
  return () => {
    clearTimeout(pritja);
    radha++;
    data.subscription.unsubscribe();
  };
}
