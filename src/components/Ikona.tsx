import { SymbolView } from 'expo-symbols';
import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';

// Ikonat e aplikacionit me expo-symbols (është në Expo Go):
// në iOS SF Symbols, në Android Material Symbols. Emrat tanë → emrat e secilës platformë.
type Emri = ComponentProps<typeof SymbolView>['name'];

const IKONAT = {
  flokë: { ios: 'scissors', android: 'content_cut', web: 'content_cut' },
  grim: { ios: 'paintbrush', android: 'brush', web: 'brush' },
  thonj: { ios: 'hand.raised', android: 'back_hand', web: 'back_hand' },
  vetulla: { ios: 'eye', android: 'visibility', web: 'visibility' },
  shkendija: { ios: 'sparkles', android: 'auto_awesome', web: 'auto_awesome' },
  shtepia: { ios: 'house', android: 'home', web: 'home' },
  hyr: { ios: 'person.crop.circle', android: 'login', web: 'login' },
  salloni: { ios: 'storefront', android: 'storefront', web: 'storefront' },
  emaili: { ios: 'envelope', android: 'mail', web: 'mail' },
  telefoni: { ios: 'iphone', android: 'smartphone', web: 'smartphone' },
  dielli: { ios: 'sun.max', android: 'light_mode', web: 'light_mode' },
  hena: { ios: 'moon', android: 'dark_mode', web: 'dark_mode' },
  ora: { ios: 'clock', android: 'schedule', web: 'schedule' },
  vendi: { ios: 'mappin', android: 'location_on', web: 'location_on' },
  kerko: { ios: 'magnifyingglass', android: 'search', web: 'search' },
  djathtas: { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' },
  mbrapa: { ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' },
  perdoruesi: { ios: 'person', android: 'person', web: 'person' },
  kalendari: { ios: 'calendar', android: 'calendar_month', web: 'calendar_month' },
  dil: { ios: 'rectangle.portrait.and.arrow.right', android: 'logout', web: 'logout' },
  pritje: { ios: 'hourglass', android: 'hourglass_empty', web: 'hourglass_empty' },
  ok: { ios: 'checkmark.circle', android: 'check_circle', web: 'check_circle' },
  x: { ios: 'xmark.circle', android: 'cancel', web: 'cancel' },
} satisfies Record<string, Emri>;

export type EmriIkones = keyof typeof IKONAT;

export function Ikona({
  emri,
  madhesia = 20,
  ngjyra,
}: {
  emri: EmriIkones;
  madhesia?: number;
  ngjyra: ColorValue;
}) {
  return <SymbolView name={IKONAT[emri]} size={madhesia} tintColor={ngjyra} />;
}
