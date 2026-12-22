type Signal = () => void;

export function lidhSinjalet(
  subscribe: (signal: Signal, closed: Signal) => () => void,
  watchForeground: (onState: (active: boolean) => void) => () => void,
  invalidate: Signal,
  initiallyActive = true,
) {
  let active = initiallyActive;
  let disposed = false;
  let generation = 0;
  let delay = 2_000;
  let pending: ReturnType<typeof setTimeout> | undefined;
  let retry: ReturnType<typeof setTimeout> | undefined;
  let detach: (() => void) | undefined;

  function signal() {
    if (disposed || !active || pending) return;
    pending = setTimeout(() => {
      pending = undefined;
      if (active && !disposed) invalidate();
    }, 250);
  }

  function disconnect() {
    generation++;
    if (pending) clearTimeout(pending);
    if (retry) clearTimeout(retry);
    pending = retry = undefined;
    const teardown = detach;
    detach = undefined;
    teardown?.();
  }

  function connect() {
    const current = ++generation;
    const isCurrent = () => !disposed && active && generation === current;
    detach = subscribe(() => {
      if (!isCurrent()) return;
      if (retry) clearTimeout(retry);
      retry = undefined;
      delay = 2_000;
      signal();
    }, () => {
      if (!isCurrent() || retry) return;
      // The SDK handles socket rejoin. A terminal channel closure needs a new channel.
      retry = setTimeout(() => {
        if (!isCurrent()) return;
        disconnect();
        connect();
      }, delay);
      delay = Math.min(delay * 2, 30_000);
    });
  }

  if (active) connect();
  const unwatch = watchForeground((foreground) => {
    if (disposed || active === foreground) return;
    active = foreground;
    if (active) {
      delay = 2_000;
      connect();
      signal();
    } else {
      disconnect();
    }
  });
  return () => {
    if (disposed) return;
    disposed = true;
    unwatch();
    disconnect();
  };
}
