import { KTHIMI_NGA_GOOGLE } from '@/lib/hyrjaGoogle';

// Kthimi nga Google është për lib/hyrjaGoogle.ts, jo ekran më vete: klientja mbetet ku ishte
// (p.sh. te rezervimi i nisur). Nëse telefoni e mbylli aplikacionin ndërkohë, hapet hyrja.
export function redirectSystemPath({ path, initial }: { path: string; initial: boolean }): string | null {
  if (!path.includes(KTHIMI_NGA_GOOGLE)) return path;
  return initial ? '/hyrja' : null;
}
