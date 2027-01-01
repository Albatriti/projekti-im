// Të gjitha thirrjet drejt Supabase për kategoritë dhe shërbimet e sallonit.
import { supabase } from '../lib/supabase';

export type Kategoria = {
  id: number;
  name: string;
};

export type Sherbimi = {
  id: number;
  category_id: number;
  name: string;
  duration_min: number;
  price: number;
  description?: string | null;
};

export async function merrKategorite(): Promise<Kategoria[]> {
  const { data, error } = await supabase
    .from('categories')
    .select('id, name')
    .order('sort_order');

  if (error) throw error;
  return data;
}

export async function merrSherbimet(): Promise<Sherbimi[]> {
  const aktiv = await supabase.rpc('katalogu_aktiv');
  if (!aktiv.error) return aktiv.data as Sherbimi[];
  if (aktiv.error.code !== 'PGRST202') throw aktiv.error;
  const { data, error } = await supabase
    .from('services')
    .select('id, category_id, name, duration_min, price')
    .order('category_id')
    .order('sort_order');

  if (error) throw error;
  return data;
}

export type SherbimiMeKategori = Sherbimi & { categories: { name: string } | null };

/** Një shërbim, bashkë me emrin e kategorisë (për ikonën dhe ngjyrën). */
export async function merrSherbimin(id: number): Promise<SherbimiMeKategori> {
  const aktiv = await supabase.rpc('katalogu_aktiv', { sherbimi: id });
  if (!aktiv.error) {
    const sherbimi = (aktiv.data as SherbimiMeKategori[])[0];
    if (!sherbimi) throw new Error('Ky shërbim nuk është më në dispozicion.');
    return sherbimi;
  }
  if (aktiv.error.code !== 'PGRST202') throw aktiv.error;
  const { data, error } = await supabase
    .from('services')
    .select('id, category_id, name, duration_min, price, categories(name)')
    .eq('id', id)
    .single();

  if (error) throw error;
  return data as unknown as SherbimiMeKategori;
}

// #region terminet
export type Statusi = 'ne_pritje' | 'konfirmuar' | 'refuzuar' | 'anuluar';

export type Termini = {
  id: number;
  service_id: number;
  starts_at: string;
  ends_at: string;
  status: Statusi;
  booked_price?: number | null;
  /** I njëjtë te terminet që u kërkuan bashkë; bosh kur ka vetëm një shërbim. */
  visit_id?: string | null;
  /** Kur salloni e shënoi terminin si të kryer. */
  completed_at?: string | null;
  services: { name: string; price?: number | null; categories: { name: string } | null } | null;
};

/**
 * Oraret e zëna në një kategori (vetëm koha, pa emra), përmes funksionit oraret_e_zena.
 * Çdo kategori ka orarin e vet: thonjtë nuk i zënë orët e flokëve.
 */
export async function merrOraretEZena(
  kategoriaId: number,
  nga: Date,
  deri: Date,
): Promise<{ starts_at: string; ends_at: string }[]> {
  const { data, error } = await supabase.rpc('oraret_e_zena', {
    kategoria: kategoriaId,
    nga: nga.toISOString(),
    deri: deri.toISOString(),
  });

  if (error) throw error;
  return data ?? [];
}

/** klienti_id nuk dërgohet: databaza e plotëson vetë me auth.uid(). */
export async function rezervo(sherbimi: Sherbimi, fillimi: Date): Promise<void> {
  const fundi = new Date(fillimi.getTime() + sherbimi.duration_min * 60_000);
  const { error } = await supabase.from('appointments').insert({
    service_id: sherbimi.id,
    starts_at: fillimi.toISOString(),
    ends_at: fundi.toISOString(),
  });

  if (error) hidhGabiminERezervimit(error);
}

/** Disa shërbime njëri pas tjetrit. Databaza i ruan të gjitha ose asnjërin. */
export async function rezervoViziten(sherbimet: number[], fillimi: Date, shenimi = ''): Promise<void> {
  const { error } = await supabase.rpc('rezervo_viziten', {
    sherbimet, fillimi: fillimi.toISOString(), ...(shenimi ? { shenimi } : {}),
  });
  if (error?.code === 'PGRST202' && shenimi) throw new Error('Shënimi për sallonin nuk është ende aktiv. Provo pa shënim.');
  if (error) hidhGabiminERezervimit(error);
}

function hidhGabiminERezervimit(error: { code?: string }): never {
  // 23P01 = kufizimi "pa mbivendosje": dikush tjetër e zuri këtë orë ndërkohë.
  if (error.code === '23P01') throw new Error('Kjo orë sapo u zu. Zgjidh një orë tjetër.');
  throw error;
}

/** RLS-i kujdeset që klientja të marrë vetëm terminet e veta. */
export async function merrTerminetEMia(signal?: AbortSignal): Promise<Termini[]> {
  const { data: { session }, error: gabimiISesionit } = await supabase.auth.getSession();
  if (gabimiISesionit) throw gabimiISesionit;
  if (!session) throw new Error('Hyr përsëri për t’i parë terminet.');


  const projection = 'id, service_id, starts_at, ends_at, status, services(name, price, categories(name))';
  const lexo = (kolonat: string) => {
    const query = supabase.from('appointments').select(kolonat)
      .eq('klienti_id', session.user.id)
      .order('starts_at', { ascending: false });
    return signal ? query.abortSignal(signal) : query;
  };

  // 42703 = kolona nuk ekziston ende në këtë databazë: provohet pa të.
  let { data, error } = await lexo(projection + ', booked_price, visit_id, completed_at');
  if (error?.code === '42703') ({ data, error } = await lexo(projection + ', booked_price'));
  if (error?.code === '42703') ({ data, error } = await lexo(projection));
  if (error) throw error;
  return data as unknown as Termini[];
}

export type MbylljaETerminit = {
  appointment_id: number;
  actor: 'klientja' | 'salloni' | 'skadoi';
  reason: string | null;
};

/** Kush i mbylli terminet e klientes dhe pse. Është plotësim: po dështoi, lista e termineve shfaqet pa të. */
export async function merrArsyet(signal: AbortSignal): Promise<MbylljaETerminit[]> {
  const { data, error } = await supabase.rpc('arsyet_e_mia').abortSignal(signal);
  return error ? [] : data as MbylljaETerminit[];
}

export async function anuloTerminin(id: number): Promise<void> {
  const { error } = await supabase.from('appointments').update({ status: 'anuluar' }).eq('id', id);
  if (error) throw error;
}
// #endregion

// #region profili
// Tabelat profiles dhe favorites: supabase/j9-profili-preferuarit.sql.
// RLS-i kujdeset që secila klientja të lexojë dhe ndryshojë vetëm të vetat.
export type Profili = { emri: string; telefoni: string | null };

/** Profili i klientes së kyçur, ose null kur ende s'e ka plotësuar. */
export async function merrProfilin(): Promise<Profili | null> {
  const { data, error } = await supabase.from('profiles').select('emri, telefoni').maybeSingle();
  if (error) throw error;
  return data;
}

/** Krijon ose përditëson profilin (upsert sipas id-së së llogarisë). */
export async function ruajProfilin(id: string, profili: Profili): Promise<void> {
  const { error } = await supabase
    .from('profiles')
    .upsert({ id, emri: profili.emri, telefoni: profili.telefoni, updated_at: new Date().toISOString() });
  if (error) throw error;
}
// #endregion

// #region preferuarit
/** Id-të e shërbimeve të preferuara të klientes. */
export async function merrTePreferuarit(): Promise<number[]> {
  const { data, error } = await supabase.from('favorites').select('service_id');
  if (error) throw error;
  return data.map((r) => r.service_id as number);
}

/** klienti_id nuk dërgohet: databaza e plotëson vetë me auth.uid(). */
export async function shtoTePreferuar(serviceId: number): Promise<void> {
  const { error } = await supabase.from('favorites').insert({ service_id: serviceId });
  // 23505 = ekziston tashmë (p.sh. dy prekje shpejt): s'është gabim për klienten
  if (error && error.code !== '23505') throw error;
}

export async function hiqTePreferuar(serviceId: number): Promise<void> {
  const { error } = await supabase.from('favorites').delete().eq('service_id', serviceId);
  if (error) throw error;
}
// #endregion
