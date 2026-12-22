import { afterEach, expect, jest, test } from '@jest/globals';

import { formatIFotos, hyrjaESherbimit, mimeNgaFoto } from '@/lib/salloni/katalogu';
import { lidhSinjalet } from '@/lib/sinjaliNjoftimeve';

afterEach(() => { jest.useRealTimers(); });

test('service validation accepts valid decimals and rejects invalid duration and prices', () => {
  expect(hyrjaESherbimit(' Prerje ', '', '24,50', '35')).toEqual({
    emri:'Prerje',pershkrimi:'',cmimi:24.5,minutat:35,
  });
  expect(hyrjaESherbimit('Prerje', '', '2.555', '35')).toBeNull();
  expect(hyrjaESherbimit('Prerje', '', '-1', '35')).toBeNull();
  expect(hyrjaESherbimit('Prerje', '', '25', '4')).toBeNull();
});

test('gallery accepts only approved image formats within the bucket size limit', () => {
  expect(formatIFotos('image/png',5*1024*1024)).toBe('png');
  expect(formatIFotos('image/png',5*1024*1024+1)).toBeUndefined();
  expect(formatIFotos('image/svg+xml',40)).toBeUndefined();
  expect(mimeNgaFoto(Uint8Array.from([255,216,255,224]))).toBe('image/jpeg');
  expect(mimeNgaFoto(Uint8Array.from([60,115,118,103,62]))).toBe('');
});

test('coalesces live events and clears both listeners and queued refreshes on disposal', () => {
  jest.useFakeTimers();
  const detach = jest.fn();
  const unwatch = jest.fn();
  const invalidate = jest.fn();
  let event = () => {};
  let foreground = (_active: boolean) => {};
  const dispose = lidhSinjalet(
    (signal) => { event = signal; return detach; },
    (onState) => { foreground = onState; return unwatch; },
    invalidate,
  );
  event();
  event();
  jest.advanceTimersByTime(250);
  expect(invalidate).toHaveBeenCalledTimes(1);
  event();
  dispose();
  dispose();
  foreground(true);
  jest.runOnlyPendingTimers();
  expect(invalidate).toHaveBeenCalledTimes(1);
  expect(detach).toHaveBeenCalledTimes(1);
  expect(unwatch).toHaveBeenCalledTimes(1);
});

test('foreground and terminal closure replace the channel once and ignore stale session callbacks', () => {
  jest.useFakeTimers();
  const subscriptions: { event: () => void; closed: () => void; detach: () => void }[] = [];
  const invalidate = jest.fn();
  let foreground = (_active: boolean) => {};
  const dispose = lidhSinjalet((event, closed) => {
    const detach = jest.fn();
    subscriptions.push({ event, closed, detach });
    return detach;
  }, (onState) => { foreground = onState; return () => {}; }, invalidate, false);

  expect(subscriptions).toHaveLength(0);
  foreground(true);
  foreground(true);
  expect(subscriptions).toHaveLength(1);
  subscriptions[0].event();
  jest.advanceTimersByTime(250);
  expect(invalidate).toHaveBeenCalledTimes(1);

  subscriptions[0].closed();
  subscriptions[0].closed();
  jest.advanceTimersByTime(2_000);
  expect(subscriptions).toHaveLength(2);
  expect(subscriptions[0].detach).toHaveBeenCalledTimes(1);
  subscriptions[0].event();
  subscriptions[1].event();
  jest.advanceTimersByTime(250);
  expect(invalidate).toHaveBeenCalledTimes(2);

  subscriptions[1].closed();
  foreground(false);
  expect(subscriptions[1].detach).toHaveBeenCalledTimes(1);
  jest.advanceTimersByTime(30_000);
  expect(subscriptions).toHaveLength(2);
  foreground(true);
  expect(subscriptions).toHaveLength(3);
  subscriptions[1].event();
  dispose();
  jest.runOnlyPendingTimers();
  expect(invalidate).toHaveBeenCalledTimes(2);
});
