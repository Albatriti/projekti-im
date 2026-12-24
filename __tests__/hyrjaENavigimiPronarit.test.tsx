import { beforeEach, expect, jest, test } from '@jest/globals';
import { router, useNavigationContainerRef, usePathname } from 'expo-router';
import { isValidElement, useEffect, useRef, type ReactNode } from 'react';

import Profili from '@/app/(tabs)/profili';
import MeShume from '@/app/salloni/(pronari)/me-shume';
import HyrjaAutomatikeEPronarit from '@/components/salloni/HyrjaAutomatikeEPronarit';
import { Rreshti } from '@/components/salloni/Pjeset';
import Butoni from '@/components/ui/Butoni';
import { useQasjaESallonit } from '@/lib/salloni/QasjaESallonit';
import type { GjendjaEQasjes } from '@/lib/salloni/qasja';
import { useSesioni } from '@/lib/sesioni';

jest.mock('expo-router', () => ({
  router: { replace: jest.fn(), navigate: jest.fn(), push: jest.fn() },
  usePathname: jest.fn(),
  useNavigationContainerRef: jest.fn(),
}));
jest.mock('react', () => ({
  ...jest.requireActual<typeof import('react')>('react'),
  useEffect: jest.fn(),
  useRef: jest.fn(),
  useState: (initial: unknown) => [initial, jest.fn()],
}));
jest.mock('@/lib/InformacioniPublik', () => ({ useInformacioninPublik: () => ({ emri: 'Emri i përditësuar', pershkrimiOrarit: 'Orari i përditësuar' }) }));
jest.mock('@/lib/sesioni', () => ({ useSesioni: jest.fn() }));
jest.mock('@/lib/salloni/QasjaESallonit', () => ({ useQasjaESallonit: jest.fn() }));
jest.mock('@/components/salloni/KornizaSallonit', () => ({ __esModule: true, default: () => null }));
jest.mock('@/components/salloni/Pjeset', () => ({ ListaNeKarte: () => null, Rreshti: () => null, Seksioni: () => null }));
jest.mock('@/components/ui/Butoni', () => ({ __esModule: true, default: () => null }));
jest.mock('@/components/Ikona', () => ({ Ikona: () => null }));
jest.mock('@/components/KerkoHyrjen', () => () => null);
jest.mock('@/components/profili/CelesiIKujtesave', () => () => null);
jest.mock('@/components/profili/TeDhenatEMia', () => () => null);
jest.mock('@/components/ZgjedhesiITemes', () => () => null);
jest.mock('@/lib/kujtesat', () => ({ pastroKujtesat: jest.fn() }));
jest.mock('@/theme/Tema', () => ({
  krijoStilet: () => () => ({}),
  useTema: () => ({ tema: { ngjyrat: {} } }),
}));

let refs: { current: unknown }[];
let refIndex: number;

beforeEach(() => {
  jest.clearAllMocks();
  refs = [];
  jest.mocked(useRef).mockImplementation((initial) => (refs[refIndex++] ??= { current: initial }));
  jest.mocked(useEffect).mockImplementation((effect) => { effect(); });
});

function session(id: string | null, qasja: GjendjaEQasjes) {
  jest.mocked(useSesioni).mockReturnValue({
    perdoruesi: id ? { id, email: id + '@example.com' } : null,
    dukeLexuar: false,
  });
  jest.mocked(useQasjaESallonit).mockReturnValue({ qasja, ruajNavigimin: qasja === 'pronari', provoPerseri: jest.fn() });
}

function renderNavigation(id: string | null, qasja: GjendjaEQasjes, shtegu: string, gati = true) {
  session(id, qasja);
  jest.mocked(usePathname).mockReturnValue(shtegu);
  jest.mocked(useNavigationContainerRef).mockReturnValue({
    isReady: () => gati,
  } as ReturnType<typeof useNavigationContainerRef>);
  refIndex = 0;
  HyrjaAutomatikeEPronarit({ ePare: true });
}

test('a newly signed-in owner waits for the role, navigator and login dismissal, then opens the dashboard once', () => {
  renderNavigation(null, 'paSesion', '/hyrja');
  renderNavigation('owner', 'dukeKontrolluar', '/profili');
  renderNavigation('owner', 'pronari', '/profili', false);
  renderNavigation('owner', 'pronari', '/hyrja');
  expect(router.replace).not.toHaveBeenCalled();

  renderNavigation('owner', 'pronari', '/profili');
  expect(router.replace).toHaveBeenCalledWith('/salloni/permbledhje');
  renderNavigation('owner', 'dukeKontrolluar', '/profili');
  renderNavigation('owner', 'pronari', '/profili');
  expect(router.replace).toHaveBeenCalledTimes(1);
});

test.each<GjendjaEQasjes>(['paLeje', 'gabim'])('customer or unverified login (%s) preserves the booking route', (qasja) => {
  renderNavigation(null, 'paSesion', '/hyrja');
  renderNavigation('client', 'dukeKontrolluar', '/rezervo/1');
  renderNavigation('client', qasja, '/rezervo/1');
  expect(router.replace).not.toHaveBeenCalled();
});

test('a restored session and an explicit owner destination are preserved', () => {
  renderNavigation('owner', 'pronari', '/salloni/sherbimet');
  renderNavigation(null, 'paSesion', '/salloni');
  renderNavigation('owner', 'pronari', '/salloni');
  expect(router.replace).not.toHaveBeenCalled();
});

test('a role result arriving after logout cannot open the owner dashboard', () => {
  renderNavigation(null, 'paSesion', '/profili');
  renderNavigation('owner', 'dukeKontrolluar', '/profili');
  renderNavigation(null, 'pronari', '/profili');
  renderNavigation('client', 'paLeje', '/profili');
  expect(router.replace).not.toHaveBeenCalled();
});

function butonat(node: ReactNode): { teksti?: string; onPress?: () => void }[] {
  if (Array.isArray(node)) return node.flatMap(butonat);
  if (!isValidElement<{ children?: ReactNode; teksti?: string; onPress?: () => void }>(node)) return [];
  return node.type === Butoni || node.type === Rreshti ? [node.props] : butonat(node.props.children);
}

test('a verified owner can reopen the dashboard from Profile', () => {
  session('owner', 'pronari');
  const manage = butonat(Profili()).find(({ teksti }) => teksti === 'Menaxho sallonin');
  expect(manage).toBeDefined();
  manage?.onPress?.();
  expect(router.navigate).toHaveBeenCalledWith('/salloni/permbledhje');
});

test.each<GjendjaEQasjes>(['paLeje', 'dukeKontrolluar', 'gabim'])(
  'profile has only personal actions without verified owner membership (%s)',
  (qasja) => {
    session('client', qasja);
    const labels = butonat(Profili()).map(({ teksti }) => teksti);
    expect(labels).toContain('Lista ime e pritjes');
    expect(labels).toContain('Hap njoftimet');
    expect(labels).not.toContain('Menaxho sallonin');
  },
);

test('owner More screen links to services, scheduling, gallery, salon info, customers, analytics, waitlist and inbox', () => {
  const links = butonat(MeShume());
  for (const [label, route] of [
    ['Shërbimet', '/salloni/sherbimet'],
    ['Orari i punës', '/salloni/orari'],
    ['Galeria', '/salloni/galeria'],
    ['Informacioni i sallonit', '/salloni/informacioni'],
    ['Klientet', '/salloni/klientet'],
    ['Statistikat', '/salloni/statistikat'],
    ['Lista e pritjes', '/salloni/pritja'],
    ['Njoftimet', '/salloni/njoftimet'],
  ] as const) {
    const link = links.find(({ teksti }) => teksti === label);
    expect(link).toBeDefined();
    link?.onPress?.();
    expect(router.push).toHaveBeenLastCalledWith(route);
  }
});
