import { expect, jest, test } from '@jest/globals';

import { shenoNjoftimet } from '@/data/njoftimet';
import { supabase } from '@/lib/supabase';

jest.mock('@/lib/supabase', () => ({ supabase: { from: jest.fn() } }));

test('mark one read scopes the write to the recipient, inbox and unread notification', async () => {
  const result = Promise.resolve({ error: null });
  const eq = jest.fn<(column: string, value: string | number) => unknown>();
  const is = jest.fn<(column: string, value: null) => unknown>(() => ({ eq }));
  eq.mockReturnValueOnce({ eq }).mockReturnValueOnce({ is }).mockReturnValueOnce(result);
  const update = jest.fn<(_values: { read_at: string }) => unknown>(() => ({ eq }));
  jest.mocked(supabase.from).mockReturnValue({ update } as unknown as ReturnType<typeof supabase.from>);

  await shenoNjoftimet({ id: 'customer-test', audience: 'customer' }, 23);
  expect(update).toHaveBeenCalledWith({ read_at: expect.any(String) });
  expect(eq.mock.calls).toEqual([['recipient', 'customer-test'], ['audience', 'customer'], ['id', 23]]);
  expect(is).toHaveBeenCalledWith('read_at', null);
});

test('mark all read still scopes the write to the current inbox and propagates permission failure', async () => {
  const permission = { code: '42501' };
  const eq = jest.fn<(column: string, value: string) => unknown>();
  const is = jest.fn<(_column: string, _value: null) => unknown>(() => Promise.resolve({ error: permission }));
  eq.mockReturnValueOnce({ eq }).mockReturnValueOnce({ is });
  jest.mocked(supabase.from).mockReturnValue({ update: () => ({ eq }) } as unknown as ReturnType<typeof supabase.from>);

  await expect(shenoNjoftimet({ id: 'owner-test', audience: 'owner' })).rejects.toBe(permission);
  expect(eq.mock.calls).toEqual([['recipient', 'owner-test'], ['audience', 'owner']]);
  expect(is).toHaveBeenCalledWith('read_at', null);
});
