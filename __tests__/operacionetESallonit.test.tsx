import { expect, jest, test } from '@jest/globals';
import { router } from 'expo-router';
import type { ReactElement } from 'react';

import PronariTabs from '@/app/salloni/(pronari)/_layout';
import { ditaESallonit, mesnataESallonit, oraESallonit, shtoDite } from '@/lib/oraSallonit';
import { useLeximSalloni } from '@/lib/salloni/operacionet';

jest.mock('expo-router', () => ({ router: { push: jest.fn() }, Tabs: Object.assign(() => null, { Screen: () => null }) }));
jest.mock('@/components/Ikona', () => ({ Ikona: () => null }));
jest.mock('expo-haptics', () => ({ selectionAsync: jest.fn(async () => {}) }));
jest.mock('@/components/ui/Gradienti', () => () => null);
jest.mock('@/theme/Tema', () => ({ krijoStilet: () => () => ({}), useTema: () => ({ tema: { ngjyrat: {} } }) }));
jest.mock('@/lib/salloni/operacionet', () => ({ useLeximSalloni: jest.fn(), rpcSalloni: jest.fn() }));

test('calendar uses the salon date and handles civil day boundaries across DST', () => {
  expect(ditaESallonit(new Date('2026-06-01T22:30:00Z'))).toBe('2026-06-02');
  expect(oraESallonit('2026-06-01T22:30:00Z')).toBe('00:30');
  const spring = '2026-03-29';
  const autumn = '2026-10-25';
  const length = (day: string) => (Date.parse(mesnataESallonit(shtoDite(day, 1))) -
    Date.parse(mesnataESallonit(day))) / 3_600_000;
  expect(length(spring)).toBe(23);
  expect(length(autumn)).toBe(25);
});

test('all five owner tabs use the database count only on Requests', () => {
  jest.mocked(useLeximSalloni).mockReturnValue({ data: 105, duke: false, gabim: false, rifresko: jest.fn(async () => {}) });
  const tabs = PronariTabs() as ReactElement<{
    children: ReactElement<{ name: string; options: { tabBarBadge?: number } }>[];
  }>;
  expect(tabs.props.children.map((t) => t.props.name)).toEqual([
    'permbledhje', 'kalendari', 'shto', 'kerkesat', 'me-shume',
  ]);
  expect(tabs.props.children.map((t) => t.props.options.tabBarBadge)).toEqual([
    undefined, undefined, undefined, 105, undefined,
  ]);
});

test('the raised centre button opens manual booking instead of switching tab', () => {
  jest.mocked(useLeximSalloni).mockReturnValue({ data: 0, duke: false, gabim: false, rifresko: jest.fn(async () => {}) });
  const tabs = PronariTabs() as ReactElement<{ children: ReactElement<{ name: string; options: {
    tabBarButton?: (p: object) => ReactElement<{ onPress: () => void }> } }>[] }>;
  const shto = tabs.props.children.find((t) => t.props.name === 'shto');
  shto?.props.options.tabBarButton?.({}).props.onPress();
  expect(router.push).toHaveBeenCalledWith('/salloni/manual');
});
