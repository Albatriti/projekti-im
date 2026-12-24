import { afterEach, expect, jest, test } from '@jest/globals';
import { act, type ReactNode } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import { launchImageLibraryAsync, type ImagePickerResult } from 'expo-image-picker';
import { ngarkoFoton } from '@/lib/salloni/ngarkoFoton';
import SallonLayout from '@/app/salloni/_layout';
import { QasjaESallonit } from '@/lib/salloni/QasjaESallonit';
import { verifikoQasjenEPronarit, type GjendjaEQasjes } from '@/lib/salloni/qasja';
import { useSesioni } from '@/lib/sesioni';

jest.mock('expo-router', () => ({
  router: { replace: jest.fn() },
  useFocusEffect: (effect: () => void) => jest.requireActual<typeof import('react')>('react').useEffect(effect, [effect]),
}));
jest.mock('expo-image-picker', () => ({ launchImageLibraryAsync: jest.fn() }));
jest.mock('expo-image', () => ({ Image: () => null }));
jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('@/data/saloniPublik', () => ({ GALERIA: 'salon-gallery', merrFotot: jest.fn(), merrInfoSalloni: jest.fn(), merrOrarinPublik: jest.fn() }));
jest.mock('@/lib/salloni/ngarkoFoton', () => ({ ngarkoFoton: jest.fn() }));
jest.mock('@/lib/salloni/operacionet', () => ({
  rpcSalloni: jest.fn(), useLeximSalloni: () => ({ data: { foto: [], jetim: [] } }),
}));
jest.mock('@/components/salloni/Pjeset', () => ({ Bosh: () => null, Mesazhi: () => null }));
jest.mock('@/components/salloni/KornizaSallonit', () => {
  const container = ({ children }: { children: ReactNode }) => <section>{children}</section>;
  return { __esModule: true, default: container, GrupSalloni: container, KarteSalloni: container, TekstSalloni: container, ButonIkone: () => null };
});
jest.mock('react-native', () => {
  const react = jest.requireActual<typeof import('react')>('react');
  return {
    AppState: { currentState: 'active', addEventListener: jest.fn() },
    Keyboard: { dismiss: jest.fn() },
    BackHandler: { addEventListener: () => ({ remove() {} }) },
    View: ({children, accessibilityElementsHidden}: { children?: ReactNode; accessibilityElementsHidden?: boolean }) =>
      react.createElement('div', {'aria-hidden': accessibilityElementsHidden}, children),
    StyleSheet: { create: (x: unknown) => x, absoluteFill: {} },
  };
});
jest.mock('@/lib/sesioni', () => ({ useSesioni: jest.fn() }));
jest.mock('@/lib/salloni/qasja', () => ({ verifikoQasjenEPronarit: jest.fn() }));
jest.mock('@/components/salloni/EkraniIQasjes', () => ({
  __esModule: true, default: ({ pershkrimi, children }: { pershkrimi: string; children?: ReactNode }) => <aside>{pershkrimi}{children}</aside>,
}));
jest.mock('@/components/ui/Butoni', () => ({
  __esModule: true, default: ({ teksti, onPress }: { teksti: string; onPress: () => void }) => <button onClick={onPress}>{teksti}</button>,
}));
jest.mock('@/components/salloni/NavigimiISallonit', () => {
  const react = jest.requireActual<typeof import('react')>('react');
  function Manual() {
    const [route, setRoute] = react.useState('Përmbledhje');
    if (route === 'Galeria') {
      const Galeria = jest.requireActual<typeof import('@/app/salloni/galeria')>('@/app/salloni/galeria').default;
      return <Galeria />;
    }
    return <><button onClick={() => setRoute('Termin manual')}>{route}</button>
      {route === 'Termin manual' && <><input aria-label="Emri i klientit" /><button onClick={() => setRoute('Galeria')}>Galeria</button></>}</>;
  }
  return { __esModule: true, default: ({ qasja }: { qasja: string }) => qasja === 'pronari' ? <Manual /> : null };
});

type Root = { render: (node: ReactNode) => void; unmount: () => void };
const { createRoot } = jest.requireActual<{ createRoot: (node: HTMLElement) => Root }>('react-dom/client');
const { JSDOM } = jest.requireActual<{ JSDOM: new () => { window: Window } }>('jsdom');
const dom = new JSDOM();
Object.defineProperty(globalThis, 'window', { configurable: true, value: dom.window });
Object.defineProperty(globalThis, 'document', { configurable: true, value: dom.window.document });

const verify = jest.mocked(verifikoQasjenEPronarit);
let root: Root;
let host: HTMLElement;
let transition: (state: AppStateStatus) => void;

function doVerify() {
  let resolve!: (qasja: GjendjaEQasjes) => void;
  verify.mockReturnValueOnce(new Promise((r) => { resolve = r; }));
  return resolve;
}

async function renderAs(id?: string) {
  jest.mocked(useSesioni).mockReturnValue({ dukeLexuar: false, perdoruesi: id ? { id, email: '' } : null });
  await act(async () => root.render(<QasjaESallonit><SallonLayout /></QasjaESallonit>));
}

async function mount() {
  verify.mockReset();
  AppState.currentState = 'active';
  jest.mocked(AppState.addEventListener).mockImplementation((_event, handler) => {
    transition = handler as typeof transition;
    return { remove: jest.fn() };
  });
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  const finish = doVerify();
  await renderAs('owner');
  expect(host.querySelector('button')).toBeNull();
  await act(async () => finish('pronari'));
  await act(async () => host.querySelector('button')!.click());
  const draft = host.querySelector('input')!;
  draft.value = 'Emër prove';
  return draft;
}

async function state(next: AppStateStatus) {
  await act(async () => { AppState.currentState = next; transition(next); });
}

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
});

test.each<AppStateStatus>(['inactive','background'])('owner route and draft stay mounted through %s and foreground verification', async (paused) => {
  const draft = await mount();
  await state(paused);
  expect(draft.closest('[aria-hidden=true]')).not.toBeNull();
  const finish = doVerify();
  await state('active');
  expect(host.textContent).toContain('Po kontrollohet qasja');
  await act(async () => finish('pronari'));
  expect(host.querySelector('input')).toBe(draft);
  expect(draft.value).toBe('Emër prove');
  expect(draft.closest('[aria-hidden=true]')).toBeNull();
});

test('temporary failure preserves the hidden draft and retry restores it', async () => {
  const draft = await mount();
  await state('background');
  const fail = doVerify();
  await state('active');
  await act(async () => fail('gabim'));
  expect(draft.closest('[aria-hidden=true]')).not.toBeNull();
  const finish = doVerify();
  await act(async () => [...host.querySelectorAll('button')].find((b) => b.textContent === 'Provo përsëri')!.click());
  await act(async () => finish('pronari'));
  expect(host.querySelector('input')).toBe(draft);
});

test('confirmed revocation on return discards the mounted owner draft', async () => {
  await mount();
  await state('inactive');
  const deny = doVerify();
  await state('active');
  await act(async () => deny('paLeje'));
  expect(host.querySelector('input')).toBeNull();
});

test('public readers share the updated salon name and hours, with retry after a failed schedule read', async () => {
  const { InformacioniPublik, useInformacioninPublik } =
    jest.requireActual<typeof import('@/lib/InformacioniPublik')>('@/lib/InformacioniPublik');
  const { merrInfoSalloni, merrOrarinPublik } =
    jest.requireMock<typeof import('@/data/saloniPublik')>('@/data/saloniPublik');
  const getInfo = jest.mocked(merrInfoSalloni);
  const getHours = jest.mocked(merrOrarinPublik);
  const { ditaESallonit } = jest.requireActual<typeof import('@/lib/oraSallonit')>('@/lib/oraSallonit');
  const dita = ditaESallonit();

  function Shenja({ name }: { name: string }) {
    const info = useInformacioninPublik();
    return <article>{name}: {info.emri} · {info.pershkrimiOrarit}
      <button onClick={() => void info.rifresko(true)}>Rifresko {name}</button></article>;
  }

  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  getInfo.mockResolvedValue({ name: 'Salloni i ri', address: '', description: '' });
  getHours.mockRejectedValueOnce(new Error('Offline'));
  await act(async () => root.render(<InformacioniPublik><Shenja name="Kreu" /><Shenja name="Profili" /></InformacioniPublik>));
  expect(getHours).toHaveBeenCalledTimes(1);
  for (const section of host.querySelectorAll('article')) {
    expect(section.textContent).toContain('Salloni i ri · Orari i padisponueshëm');
  }
  getHours.mockResolvedValue({ dita, kategorite: [
    { emri: 'Flokë', java: Array.from({ length: 7 }, () => []), sot: [], orarIndryshem: true },
  ] });
  getInfo.mockResolvedValue({ name: 'Salloni i ndryshuar', address: '', description: '' });
  await act(async () => host.querySelector('button')!.click());
  expect(getHours).toHaveBeenCalledTimes(2);
  for (const section of host.querySelectorAll('article')) {
    expect(section.textContent).toContain('Salloni i ndryshuar');
    expect(section.textContent).toContain('Sot (orar i ndryshuar): Mbyllur');
  }
});


test.each([true, false])('gallery picker returns through revalidation without uploading (canceled=%s)', async (canceled) => {
  await mount();
  await act(async () => [...host.querySelectorAll('button')].find((b) => b.textContent === 'Galeria')!.click());
  let finishPicker!: (result: ImagePickerResult) => void;
  jest.mocked(launchImageLibraryAsync).mockReturnValueOnce(new Promise((r) => { finishPicker = r; }));
  await act(async () => [...host.querySelectorAll('button')].find((b) => b.textContent === 'Zgjidh foto')!.click());
  await state('inactive');
  await act(async () => finishPicker(canceled ? { canceled: true, assets: null } :
    { canceled: false, assets: [{ uri: 'file:///synthetic.jpg', width: 100, height: 100 }] }));
  const finish = doVerify();
  await state('active');
  await act(async () => finish('pronari'));
  expect(host.textContent).toContain('Zgjidh foto');
  expect(host.textContent?.includes('Publiko foton')).toBe(!canceled);
  expect(ngarkoFoton).not.toHaveBeenCalled();
});

test('logout and account switch discard the draft and ignore stale authorization', async () => {
  await mount();
  await state('background');
  const late = doVerify();
  await state('active');
  await renderAs();
  const deny = doVerify();
  await renderAs('customer');
  await act(async () => { late('pronari'); deny('paLeje'); });
  expect(host.querySelector('input')).toBeNull();
});
