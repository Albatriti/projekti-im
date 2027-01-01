// Gradienti vizatohet nga e para kur prindi ndryshon madhësi ("Vazhdo" → "Hyr dhe konfirmo").
import { expect, jest, test } from '@jest/globals';
import { act, useEffect, type ReactNode } from 'react';

import Gradienti from '@/components/ui/Gradienti';

const mockMontime = jest.fn();
const mockLayout: { mat?: (e: unknown) => void } = {};

jest.mock('@/theme/Tema', () => ({ useTema: () => ({ tema: { ngjyrat: {} } }) }));
jest.mock('react-native', () => ({
  StyleSheet: { absoluteFill: {} },
  View: ({ children, onLayout }: { children?: ReactNode; onLayout: (e: unknown) => void }) => {
    mockLayout.mat = onLayout;
    return children;
  },
}));
jest.mock('react-native-svg', () => ({
  __esModule: true,
  default: function Svg() {
    jest.requireActual<{ useEffect: typeof useEffect }>('react').useEffect(() => { mockMontime(); }, []);
    return null;
  },
  Defs: () => null, LinearGradient: () => null, Rect: () => null, Stop: () => null,
}));

type Root = { render: (node: ReactNode) => void };
const { createRoot } = jest.requireActual<{ createRoot: (node: HTMLElement) => Root }>('react-dom/client');
const { JSDOM } = jest.requireActual<{ JSDOM: new () => { window: Window } }>('jsdom');
const dom = new JSDOM();
Object.defineProperty(globalThis, 'window', { configurable: true, value: dom.window });
Object.defineProperty(globalThis, 'document', { configurable: true, value: dom.window.document });

test('madhësia e parë vizatohet një herë; ndryshimi e rivizaton', async () => {
  const mat = (width: number) => act(async () => mockLayout.mat!({ nativeEvent: { layout: { width, height: 52 } } }));
  await act(async () => createRoot(document.createElement('div')).render(<Gradienti />));
  await mat(120);
  await mat(120);
  expect(mockMontime).toHaveBeenCalledTimes(1);
  await mat(210);
  expect(mockMontime).toHaveBeenCalledTimes(2);
});
