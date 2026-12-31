// Kujtesat lokale para terminit (expo-notifications, njoftime LOKALE).
// Punojnë në Expo Go: vetëm njoftimet "push" nga serveri kërkojnë development build.
// Asgjë nuk dërgohet në server: telefoni e planifikon vetë njoftimin.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import { salloni } from '@/constants/salloni';
import type { Termini } from '@/data/api';
import { kohaEKujteses, ora } from '@/lib/koha';
import { tjeratNeVizite } from '@/lib/vizita';

const CELESI = 'fixit.kujtesat'; // 'po' / 'jo'
const KANALI = 'terminet';
const PARASHTESA = 'termini-'; // identifikuesi i njoftimit: termini-<id>

// Si shfaqet njoftimi kur aplikacioni është i hapur.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// A u krijua kanali ynë në Android. Në Expo Go krijimi i kanalit mund të dështojë
// (gabim brenda Expo Go-së); atëherë njoftimi shkon te kanali bazë i telefonit.
let kanaliGati = false;

async function krijoKanalin() {
  if (Platform.OS !== 'android' || kanaliGati) return;
  try {
    await Notifications.setNotificationChannelAsync(KANALI, {
      name: 'Kujtesat e termineve',
      importance: AndroidImportance.HIGH,
    });
    kanaliGati = true;
  } catch (e) {
    console.warn('Kanali i njoftimeve nuk u krijua, përdoret ai bazë:', e);
  }
}

export async function kujtesatJaneNdezur(): Promise<boolean> {
  return (await AsyncStorage.getItem(CELESI)) === 'po';
}

/**
 * Ndez kujtesat: kërkon lejen e telefonit. Kthen false kur klientja nuk e jep lejen.
 * Në Android 13+ kanali duhet të ekzistojë para se të kërkohet leja.
 */
export async function ndizKujtesat(): Promise<boolean> {
  await krijoKanalin();
  const ekzistuese = await Notifications.getPermissionsAsync();
  const leja = ekzistuese.granted ? ekzistuese : await Notifications.requestPermissionsAsync();
  if (!leja.granted) return false;
  await AsyncStorage.setItem(CELESI, 'po');
  return true;
}

export async function fikKujtesat(): Promise<void> {
  await AsyncStorage.setItem(CELESI, 'jo');
  await anuloTeGjitha();
}

async function anuloTeGjitha() {
  const planifikuara = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    planifikuara
      .filter((n) => n.identifier.startsWith(PARASHTESA))
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );
}

/**
 * Sinkronizon kujtesat me terminet aktuale: i fshin të vjetrat dhe planifikon
 * nga një për çdo termin aktiv në të ardhmen. Thirret sa herë lexohen terminet,
 * prandaj një termin i anuluar humb kujtesën vetë.
 */
export async function sinkronizoKujtesat(terminet: Termini[], emriSallonit: string = salloni.emri): Promise<void> {
  try {
    if (!(await kujtesatJaneNdezur())) return;
    await anuloTeGjitha();
    await krijoKanalin();
    const tani = new Date();
    for (const t of terminet) {
      if (t.status !== 'ne_pritje' && t.status !== 'konfirmuar') continue;
      // Disa shërbime në një vizitë: kujton vetëm i pari.
      if (tjeratNeVizite(t, terminet).some((x) => x.starts_at < t.starts_at)) continue;
      const fillimi = new Date(t.starts_at);
      const koha = kohaEKujteses(fillimi, tani);
      if (!koha) continue;
      await Notifications.scheduleNotificationAsync({
        identifier: `${PARASHTESA}${t.id}`,
        content: {
          title: koha.neser ? 'Nesër ke termin' : 'Termini yt është pas pak',
          body: `${t.services?.name ?? 'Termini'} në ${ora(fillimi)} te ${emriSallonit}.`,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: koha.kur,
          ...(kanaliGati ? { channelId: KANALI } : {}),
        },
      });
    }
  } catch (e) {
    // Kujtesa s'është e domosdoshme: një gabim këtu s'duhet ta prishë ekranin.
    console.warn('Kujtesat nuk u planifikuan:', e);
  }
}

/** Kur klientja del nga llogaria: s'duhet t'i dalin kujtesat e saj. */
export async function pastroKujtesat(): Promise<void> {
  await anuloTeGjitha().catch(() => {});
}
