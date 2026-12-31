// Klienti i Supabase, sipas udhëzimit të Expo:
// https://docs.expo.dev/guides/using-supabase/
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabasePublishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error(
    'Mungojnë EXPO_PUBLIC_SUPABASE_URL ose EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY. ' +
      'Kopjo .env.example në .env.local dhe plotësoji, pastaj rinis `npx expo start`.',
  );
}

// I njëjti emër që e përdor vetë Supabase: sb-<projekti>-auth-token. E shkruajmë qartë, sepse e lexon edhe hyrja.ts.
export const CELESI_I_SESIONIT = `sb-${supabaseUrl.replace(/^https?:\/\//, '').split(/[.:/]/)[0]}-auth-token`;

export const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  auth: {
    // Sesioni i login-it ruhet në telefon me AsyncStorage, që e ka edhe Expo Go.
    // (Me expo-sqlite Expo Go jepte: "Cannot find native module 'ExpoSQLite'".)
    storage: AsyncStorage,
    storageKey: CELESI_I_SESIONIT,
    autoRefreshToken: true,
    persistSession: true,
    // Në telefon nuk ka URL nga e cila lexohet sesioni.
    detectSessionInUrl: false,
  },
});

/** Klient pa sesion të ruajtur: rikuperimi i fjalëkalimit (lib/rikuperimi.ts) dhe Google (lib/hyrjaGoogle.ts). */
export function krijoKlientTePerkohshem() {
  return createClient(supabaseUrl!, supabasePublishableKey!, {
    auth: {
      storageKey: 'bellora-perkohshem',
      flowType: 'pkce',
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
}

// Rifreskimi i token-it vetëm kur aplikacioni është i hapur.
AppState.addEventListener('change', (state) => {
  if (state === 'active') {
    supabase.auth.startAutoRefresh();
  } else {
    supabase.auth.stopAutoRefresh();
  }
});
