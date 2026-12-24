export const MADHESIA_FOTOS = 5 * 1024 * 1024;
export const formatet: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

export function hyrjaESherbimit(emri: string, pershkrimi: string, cmimi: string, minutat: string) {
  const price = cmimi.trim().replace(',', '.');
  const duration = Number(minutat);
  if (emri.trim().length < 2 || emri.trim().length > 80 || pershkrimi.trim().length > 500 ||
      !/^\d{1,6}(?:\.\d{1,2})?$/.test(price) || !/^\d+$/.test(minutat) || duration < 5 || duration > 480) return null;
  return { emri: emri.trim(), pershkrimi: pershkrimi.trim(), cmimi: Number(price), minutat: duration };
}

export function formatIFotos(mime: string, size: number) {
  return size > 0 && size <= MADHESIA_FOTOS && Object.hasOwn(formatet, mime) ? formatet[mime] : undefined;
}

export function mimeNgaFoto(bytes: Uint8Array): string {
  const shenja = (pozicioni: number, vlera: number[]) => vlera.every((b,i) => bytes[pozicioni+i] === b);
  if (shenja(0,[255,216,255])) return 'image/jpeg';
  if (shenja(0,[137,80,78,71,13,10,26,10])) return 'image/png';
  if (shenja(0,[82,73,70,70]) && shenja(8,[87,69,66,80])) return 'image/webp';
  return '';
}
