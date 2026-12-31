import { Alert, Linking } from 'react-native';

/**
 * Hap një lidhje jashtë aplikacionit (telefoni, harta, Instagram, kalendari).
 * Provon adresat me radhë; kur asnjëra s'hapet, klientja e merr vesh dhe e sheh të dhënën vetë.
 */
export async function hapLidhjen(adresat: string[], titulli: string, ndihma: string): Promise<boolean> {
  for (const adresa of adresat) {
    try {
      await Linking.openURL(adresa);
      return true;
    } catch {
      // Ky telefon s'e hap dot këtë adresë: provohet tjetra.
    }
  }
  Alert.alert(titulli, ndihma);
  return false;
}

/** 2027-01-04T09:00:00Z → 20270104T090000Z, siç e kërkon Google Calendar. */
function kohaPerKalendar(iso: string): string {
  return new Date(iso).toISOString().replace(/[-:]|\.\d{3}/g, '');
}

/**
 * Lidhja që hap Google Calendar me terminin e plotësuar; ruajtjen e bën vetë klientja.
 * (expo-calendar nuk punon në Expo Go me SDK 58.)
 */
export function lidhjaEKalendarit(t: { titulli: string; vendi: string; fillimi: string; fundi: string }): string {
  const fushat = [
    ['action', 'TEMPLATE'],
    ['text', t.titulli],
    ['dates', `${kohaPerKalendar(t.fillimi)}/${kohaPerKalendar(t.fundi)}`],
    ['location', t.vendi],
  ];
  return `https://calendar.google.com/calendar/render?${fushat.map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&')}`;
}
