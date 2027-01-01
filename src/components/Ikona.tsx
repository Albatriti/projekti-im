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
  zemra: { ios: 'heart', android: 'favorite_border', web: 'favorite_border' },
  zemraPlote: { ios: 'heart.fill', android: 'favorite', web: 'favorite' },
  ylli: { ios: 'star', android: 'star_border', web: 'star_border' },
  zilja: { ios: 'bell', android: 'notifications', web: 'notifications' },
  syri: { ios: 'eye', android: 'visibility', web: 'visibility' },
  syriMbyllur: { ios: 'eye.slash', android: 'visibility_off', web: 'visibility_off' },
  dryni: { ios: 'lock', android: 'lock', web: 'lock' },
  emailiRi: { ios: 'envelope.badge', android: 'mark_email_unread', web: 'mark_email_unread' },
  plus: { ios: 'plus', android: 'add', web: 'add' },
  mbyll: { ios: 'xmark', android: 'close', web: 'close' },
  telefono: { ios: 'phone', android: 'call', web: 'call' },
  harta: { ios: 'map', android: 'map', web: 'map' },
  kamera: { ios: 'camera', android: 'photo_camera', web: 'photo_camera' },
  shigjeta: { ios: 'arrow.right', android: 'arrow_forward', web: 'arrow_forward' },
  rendit: { ios: 'arrow.up.arrow.down', android: 'swap_vert', web: 'swap_vert' },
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
  majtas: { ios: 'chevron.left', android: 'chevron_left', web: 'chevron_left' },
  poshte: { ios: 'chevron.down', android: 'expand_more', web: 'expand_more' },
  lart: { ios: 'chevron.up', android: 'expand_less', web: 'expand_less' },
  statistika: { ios: 'chart.bar', android: 'bar_chart', web: 'bar_chart' },
  njerez: { ios: 'person.2', android: 'group', web: 'group' },
  foto: { ios: 'photo.on.rectangle', android: 'photo_library', web: 'photo_library' },
  meShume: { ios: 'ellipsis', android: 'more_horiz', web: 'more_horiz' },
  filtri: { ios: 'line.3.horizontal.decrease', android: 'tune', web: 'tune' },
  info: { ios: 'info.circle', android: 'info', web: 'info' },
  bllokuar: { ios: 'nosign', android: 'block', web: 'block' },
  koshi: { ios: 'trash', android: 'delete', web: 'delete' },
  etiketa: { ios: 'tag', android: 'sell', web: 'sell' },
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
