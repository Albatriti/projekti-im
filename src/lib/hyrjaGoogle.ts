import { getExpoGoProjectConfig, isRunningInExpoGo } from 'expo';
import Constants from 'expo-constants';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';

import { gabimIEmrit } from './kontrolli';
import { krijoKlientTePerkohshem, supabase } from './supabase';

/** Adresa ku kthehet telefoni nga Google. E njeh edhe app/+native-intent.ts, që të mos ndërrojë ekranin. */
export const KTHIMI_NGA_GOOGLE = 'hyrja-google';

// Në Expo Go adresa ndërtohet këtu: Linking.createURL dha "projektiim://", që hap APK-në e instaluar.
// Supabase refuzon çdo adresë me IP (192.168…), prandaj Expo Go punon vetëm me "expo start --tunnel".
function adresaEKthimit(): string {
  if (!isRunningInExpoGo()) return Linking.createURL(KTHIMI_NGA_GOOGLE);
  const serveri = Constants.expoConfig?.hostUri ?? getExpoGoProjectConfig()?.debuggerHost;
  const emri = serveri?.split(/[:/]/)[0];
  if (!emri || emri === 'localhost' || /^[\d.]+$/.test(emri)) {
    throw new Error('Hyrja me Google punon te aplikacioni i instaluar, jo në këtë version prove. Hyr me email.');
  }
  // Tuneli i Expo-s është me HTTPS, dhe Expo Go e njeh atë vetëm si "exps".
  const skema = emri.endsWith('.on.expo.app') ? 'exps' : 'exp';
  return `${skema}://${serveri}/--/${KTHIMI_NGA_GOOGLE}`;
}

/**
 * Hyrja me Google në shfletuesin e telefonit .
 * Kthen false kur klientja e mbyll dritaren. Kodi që kthehet vlen vetëm me këtë klient (PKCE).
 */
export async function hyrMeGoogle(): Promise<boolean> {
  const redirectTo = adresaEKthimit();
  const klienti = krijoKlientTePerkohshem();
  const { data, error } = await klienti.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo, skipBrowserRedirect: true, queryParams: { prompt: 'select_account' } },
  });
  if (error) throw new Error(error.message);

  const adresa = await hapDhePrit(data.url, redirectTo);
  if (!adresa) return false;

  const parametrat = lexoParametrat(adresa);
  if (parametrat.get('error') === 'access_denied') return false;
  const kodi = parametrat.get('code');
  if (!kodi) throw new Error('Hyrja me Google nuk u krye. Provo sërish.');

  const { data: hyrja, error: gabimi } = await klienti.auth.exchangeCodeForSession(kodi);
  if (gabimi) throw new Error(gabimi.message);
  await plotesoEmrin(klienti, hyrja.user.id, hyrja.user.user_metadata?.full_name);

  const { access_token, refresh_token } = hyrja.session;
  const { error: gabimiISesionit } = await supabase.auth.setSession({ access_token, refresh_token });
  if (gabimiISesionit) throw new Error(gabimiISesionit.message);
  return true;
}

async function hapDhePrit(url: string, redirectTo: string): Promise<string | null> {
  if (Platform.OS !== 'android') {
    const rezultati = await WebBrowser.openAuthSessionAsync(url, redirectTo);
    return rezultati.type === 'success' ? rezultati.url : null;
  }
  // Në Android "aplikacioni u hap" mund të vijë pak para adresës; atëherë rezultati duket si mbyllje.
  let ardhur: string | null = null;
  const degjuesi = Linking.addEventListener('url', (e) => {
    if (e.url.startsWith(redirectTo)) ardhur = e.url;
  });
  try {
    const rezultati = await WebBrowser.openAuthSessionAsync(url, redirectTo);
    if (rezultati.type === 'success') return rezultati.url;
    if (!ardhur) await new Promise((r) => setTimeout(r, 800));
    return ardhur;
  } finally {
    degjuesi.remove();
  }
}

/** Kodi vjen pas "?", gabimet ndonjëherë pas "#". */
function lexoParametrat(adresa: string): Map<string, string> {
  const ciftet = adresa.split(/[?#]/).slice(1).join('&').split('&').filter(Boolean);
  return new Map(ciftet.map((c) => {
    const [emri, ...vlera] = c.split('=');
    return [emri, decodeURIComponent(vlera.join('=').replace(/\+/g, ' '))];
  }));
}

// Emri nga Google shkruhet vetëm kur s'ka profil ende; emri që ka zgjedhur vetë klientja nuk preket.
async function plotesoEmrin(klienti: ReturnType<typeof krijoKlientTePerkohshem>, id: string, emri: unknown) {
  if (typeof emri !== 'string' || gabimIEmrit(emri)) return;
  try {
    await klienti.from('profiles').upsert({ id, emri: emri.trim() }, { onConflict: 'id', ignoreDuplicates: true });
  } catch {
    // Pa emër hyrja vazhdon; klientja mund ta shkruajë te Profili.
  }
}
