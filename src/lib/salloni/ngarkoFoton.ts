import { GALERIA } from '@/data/saloniPublik';
import { supabase } from '@/lib/supabase';

export async function ngarkoFoton(
  path: string, bytes: ArrayBuffer, mime: string, signal: AbortSignal, progress: (value: number) => void,
) {
  const { data: { session }, error } = await supabase.auth.getSession();
  if (error) throw error;
  if (!session || signal.aborted) throw new Error('Upload unavailable');
  const endpoint = new URL('/storage/v1/object/' + GALERIA + '/' + encodeURIComponent(path),
    process.env.EXPO_PUBLIC_SUPABASE_URL);
  const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!key || endpoint.protocol !== 'https:') throw new Error('Storage configuration unavailable');

  await new Promise<void>((resolve, reject) => {
    const request = new XMLHttpRequest();
    const abort = () => request.abort();
    const finish = (error?: Error) => {
      signal.removeEventListener('abort', abort);
      if (error) reject(error); else resolve();
    };
    request.open('POST', endpoint.toString());
    request.timeout = 45_000;
    request.setRequestHeader('apikey', key);
    request.setRequestHeader('Authorization', 'Bearer ' + session.access_token);
    request.setRequestHeader('Content-Type', mime);
    request.setRequestHeader('x-upsert', 'false');
    request.upload.onprogress = (event) => progress(Math.min(100, Math.round(100 * event.loaded / bytes.byteLength)));
    request.onload = () => finish(request.status >= 200 && request.status < 300 ? undefined : new Error('Storage upload failed'));
    request.onerror = request.ontimeout = request.onabort = () => finish(new Error('Storage upload interrupted'));
    signal.addEventListener('abort', abort, { once: true });
    if (signal.aborted) { finish(new Error('Storage upload interrupted')); return; }
    try { request.send(bytes); } catch { finish(new Error('Storage upload failed')); }
  });
}
