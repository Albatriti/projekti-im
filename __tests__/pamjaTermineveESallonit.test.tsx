import { afterEach, expect, jest, test } from '@jest/globals';
import type { ReactElement } from 'react';

import MenaxhimiISallonit from '@/app/salloni/menaxhimi';
import GjendjaEGabimit from '@/components/ui/GjendjaEGabimit';
import { useTerminetESallonit } from '@/lib/salloni/useTerminetESallonit';

jest.mock('react', () => ({
  ...jest.requireActual<typeof import('react')>('react'),
  useState: (e: unknown) => [e, jest.fn()],
}));
jest.mock('expo-router', () => ({ router: {} }));
jest.mock('@/components/salloni/KartaMeVeprime', () => () => null);
jest.mock('@/components/salloni/KornizaSallonit', () => ({ ButonIkone: () => null }));
jest.mock('@/components/salloni/PaneliSallonit', () => () => null);
jest.mock('@/components/salloni/Pjeset', () => ({ Bosh: () => null, Kerkimi: () => null }));
jest.mock('@/components/salloni/ZgjedhesitEKohes', () => ({ FushaDates: () => null }));
jest.mock('@/components/salloni/Zgjedhja', () => ({ __esModule: true, default: () => null, RreshtZgjedhjesh: () => null }));
jest.mock('@/components/ui/Skeleton', () => ({ SkeletonKarta: () => null }));
jest.mock('@/components/ui/Butoni', () => () => null);
jest.mock('@/components/ui/GjendjaEGabimit', () => () => null);
jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('@/theme/Tema', () => ({
  krijoStilet: () => () => ({}),
  useTema: () => ({ tema: { ngjyrat: {} } }),
}));
jest.mock('@/lib/salloni/useTerminetESallonit', () => ({ useTerminetESallonit: jest.fn() }));
jest.mock('@/lib/salloni/useKategoriteESallonit', () => ({ useKategoriteESallonit: () => [] }));
jest.mock('@/lib/salloni/useTani', () => ({ useTani: () => 0 }));

afterEach(() => { jest.resetAllMocks(); });

function lista(duke: 'fillimi' | null, gabim: boolean) {
  const ngarko = jest.fn(async (_menyra: Parameters<ReturnType<typeof useTerminetESallonit>["ngarko"]>[0]) => {});
  jest.mocked(useTerminetESallonit).mockReturnValue({ terminet: [], duke, gabim, ngarko });
  const pamja = MenaxhimiISallonit() as ReactElement<{
    children: ReactElement<{ ListEmptyComponent: ReactElement<{ titulli?: string; accessibilityLabel?: string }> | false;
    ListFooterComponent: ReactElement<{ onProvo: () => void }> | false }>[];
  }>;
  return { ...pamja.props.children[0].props, ngarko };
}

test('loading announces progress and does not display the empty state', () => {
  const { ListEmptyComponent } = lista('fillimi', false);
  expect(ListEmptyComponent && ListEmptyComponent.props.accessibilityLabel).toBe('Po ngarkohen terminet');
});

test('the tab opens on the requests that wait for an answer', () => {
  lista(null, false);
  expect(jest.mocked(useTerminetESallonit).mock.calls[0][1]?.statusi).toBe('ne_pritje');
});

test('a successful empty result displays the empty message', () => {
  const { ListEmptyComponent } = lista(null, false);
  expect(ListEmptyComponent && ListEmptyComponent.props.titulli).toBe('Asnjë kërkesë në pritje');
});

test('a failed list read displays a retry action', () => {
  const { ListFooterComponent, ngarko } = lista(null, true);
  expect(ListFooterComponent && ListFooterComponent.type).toBe(GjendjaEGabimit);
  if (ListFooterComponent) ListFooterComponent.props.onProvo();
  expect(ngarko).toHaveBeenCalledWith('rifreskim');
});
