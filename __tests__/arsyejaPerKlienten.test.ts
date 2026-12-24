import { expect, it } from '@jest/globals';

import { arsyejaPerKlienten, shpjegimiIMbylljes } from '@/components/terminet/mbyllja';

it('ia tregon klientes arsyen me fjalë që i drejtohen asaj', () => {
  expect(arsyejaPerKlienten('Salloni është i mbyllur.')).toBe('Salloni është i mbyllur.');
  expect(arsyejaPerKlienten('Klientja nuk erdhi.')).toBe('Nuk erdhe në termin.');
  expect(arsyejaPerKlienten('Punonjësja mungon. — Provo të martën — pasdite')).toBe('Punonjësja mungon. Provo të martën — pasdite');
  expect(arsyejaPerKlienten('Arsye tjetër. — Kemi një festë')).toBe('Kemi një festë');
  expect(arsyejaPerKlienten('Arsye tjetër.')).toBeNull();
  expect(arsyejaPerKlienten(null)).toBeNull();
});

it('tregon kush e mbylli terminin', () => {
  const m = (actor: 'klientja' | 'salloni' | 'skadoi') => ({ appointment_id: 1, actor, reason: null });
  expect(shpjegimiIMbylljes(m('klientja'), 'anuluar')).toBe('E anulove ti.');
  expect(shpjegimiIMbylljes(m('salloni'), 'anuluar')).toContain('Salloni e anuloi');
  expect(shpjegimiIMbylljes(m('skadoi'), 'anuluar')).toContain('nuk u përgjigj');
  expect(shpjegimiIMbylljes(m('salloni'), 'refuzuar')).toBeNull();
  expect(shpjegimiIMbylljes(undefined, 'anuluar')).toBeNull();
});
