import { Alert, Linking } from 'react-native';

/** Hap telefonin me numrin gati. Pronarja e shtyp vetë thirrjen. */
export function telefono(numri: string) {
  Linking.openURL(`tel:${numri.replace(/[^\d+]/g, '')}`).catch(() => Alert.alert('Telefoni nuk u hap', numri));
}

export const telefoniOk = (numri: string) => /^\+?[0-9 ]{6,20}$/.test(numri.trim());
