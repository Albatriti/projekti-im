// Dy kujtesa për çdo termin: 24 orë dhe 2 orë para.
import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';

import type { Termini } from '@/data/api';
import { pastroKujtesat, sinkronizoKujtesat } from '@/lib/kujtesat';

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: { getItem: jest.fn(async () => 'po'), setItem: jest.fn(async () => undefined) },
}));
jest.mock('expo-notifications', () => {
  const plani = new Map<string, unknown>();
  return {
    AndroidImportance: { HIGH: 4 },
    SchedulableTriggerInputTypes: { DATE: 'date' },
    setNotificationHandler: jest.fn(),
    setNotificationChannelAsync: jest.fn(async () => null),
    getAllScheduledNotificationsAsync: jest.fn(async () => [...plani.values()]),
    cancelScheduledNotificationAsync: jest.fn(async (id: string) => { plani.delete(id); }),
    scheduleNotificationAsync: jest.fn(async (k: { identifier: string }) => { plani.set(k.identifier, k); return k.identifier; }),
  };
});

const ORE = 60 * 60_000;
type Kujtesa = { identifier: string; content: { title: string; body: string }; trigger: { date: Date } };
const plani = async () => (await Notifications.getAllScheduledNotificationsAsync()) as unknown as Kujtesa[];
const termini = (id: number, oreNgaTani: number, status = 'konfirmuar', visit_id: string | null = null) => ({
  id, status, visit_id, services: { name: 'Pedikyr' },
  starts_at: new Date(Date.now() + oreNgaTani * ORE).toISOString(),
  ends_at: new Date(Date.now() + (oreNgaTani + 1) * ORE).toISOString(),
}) as unknown as Termini;

beforeEach(async () => {
  // Orë fikse: afër mesnatës dy shërbimet e një vizite do të binin në dy ditë.
  jest.useFakeTimers({ now: new Date(2027, 0, 4, 9) });
  jest.mocked(AsyncStorage.getItem).mockResolvedValue('po');
  await pastroKujtesat();
});
afterEach(() => { jest.useRealTimers(); });

test('termin pas disa ditësh: një kujtesë 24 orë dhe një 2 orë para', async () => {
  const t = termini(1, 72);
  await sinkronizoKujtesat([t], 'Salloni');
  const k = await plani();
  expect(k.map((x) => (Date.parse(t.starts_at) - x.trigger.date.getTime()) / ORE)).toEqual([24, 2]);
  expect(k.map((x) => x.content.title)).toEqual(['Nesër ke termin', 'Termini yt është pas 2 orësh']);
});

test('termin brenda 24 orësh: vetëm kujtesa 2 orë para', async () => {
  await sinkronizoKujtesat([termini(1, 10)]);
  expect(await plani()).toHaveLength(1);
});

test('termini i anuluar i humb të dyja, edhe kur leximet vijnë njëkohësisht', async () => {
  await Promise.all([sinkronizoKujtesat([termini(1, 72)]), sinkronizoKujtesat([termini(1, 72, 'anuluar')])]);
  expect(await plani()).toHaveLength(0);
});

test('ndryshimi i orës i zhvendos kujtesat, pa lënë të vjetrat', async () => {
  await sinkronizoKujtesat([termini(1, 72)]);
  const iRi = termini(1, 96, 'ne_pritje');
  await sinkronizoKujtesat([iRi]);
  const k = await plani();
  expect(k).toHaveLength(2);
  expect(k[0].trigger.date.getTime()).toBe(Date.parse(iRi.starts_at) - 24 * ORE);
});

test('disa shërbime në një vizitë: kujton vetëm i pari', async () => {
  await sinkronizoKujtesat([termini(1, 72, 'konfirmuar', 'v'), termini(2, 73, 'konfirmuar', 'v')]);
  expect((await plani()).every((x) => x.identifier.startsWith('termini-1-'))).toBe(true);
  expect(await plani()).toHaveLength(2);
});

test('me kujtesat e fikura nuk planifikohet asgjë', async () => {
  jest.mocked(AsyncStorage.getItem).mockResolvedValue('jo');
  await sinkronizoKujtesat([termini(1, 72)]);
  expect(await plani()).toHaveLength(0);
});
