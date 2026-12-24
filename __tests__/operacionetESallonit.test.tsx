import { expect, jest, test } from '@jest/globals';
import type { ReactElement } from 'react';

import PronariTabs from '@/app/salloni/(pronari)/_layout';
import { ditaESallonit, mesnataESallonit, oraESallonit, shtoDite } from '@/lib/oraSallonit';
import { useLeximSalloni } from '@/lib/salloni/operacionet';

jest.mock('expo-router', () => ({ Tabs: Object.assign(() => null, { Screen: () => null }) }));
jest.mock('@/components/Ikona', () => ({ Ikona: () => null }));
jest.mock('@/theme/Tema', () => ({ useTema: () => ({ tema: { ngjyrat: {} } }) }));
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
    'permbledhje', 'kalendari', 'kerkesat', 'sherbimet', 'me-shume',
  ]);
  expect(tabs.props.children.map((t) => t.props.options.tabBarBadge)).toEqual([
    undefined, undefined, 105, undefined, undefined,
  ]);
});
