// Ngjyrat e dizajnit "Grafit + vjollcë elektrike" (shih dizajnet te artifakti).
// Çdo ekran i merr ngjyrat nga këtu, që të mos përsëriten kodet hex.
import type { EmriIkones } from '@/components/Ikona';

export const ngjyrat = {
  sfondi: '#0A0A0F', // sfondi i ekranit
  siperfaqja: '#16161F', // kartat, fushat, butonat dytësorë
  kufiri: '#26263A', // vijat rreth kartave dhe fushave
  teksti: '#F5F5FA', // teksti kryesor
  tekstiDyte: '#A1A1B5', // përshkrime, etiketa
  tekstiZbehte: '#6B6B80', // placeholder
  vjollce: '#7C3AED', // ngjyra kryesore: butonat dhe zgjedhja aktive
  vjollceEHapur: '#C4B5FD', // linqe dhe çmime mbi sfond të errët
  roze: '#F472B6', // thekse të vogla
  gabimi: '#F87171',
  suksesi: '#34D399',
  mbiVjollce: '#FFFFFF', // teksti mbi butonin vjollcë
} as const;

// Çdo kategori ka ikonën dhe ngjyrën e vet (sipas emrit në tabelën categories).
type PamjaEKategorise = { ikona: EmriIkones; ngjyra: string; sfondi: string };

const KATEGORITE: Record<string, PamjaEKategorise> = {
  Flokë: { ikona: 'flokë', ngjyra: '#F472B6', sfondi: 'rgba(244,114,182,0.14)' },
  Grim: { ikona: 'grim', ngjyra: '#FBBF24', sfondi: 'rgba(251,191,36,0.14)' },
  Thonj: { ikona: 'thonj', ngjyra: '#C4B5FD', sfondi: 'rgba(196,181,253,0.14)' },
  'Vetulla & qerpikë': { ikona: 'vetulla', ngjyra: '#5EEAD4', sfondi: 'rgba(94,234,212,0.14)' },
};

const PARAZGJEDHUR: PamjaEKategorise = {
  ikona: 'shkendija',
  ngjyra: ngjyrat.vjollceEHapur,
  sfondi: 'rgba(196,181,253,0.14)',
};

export function pamjaEKategorise(emri: string | undefined): PamjaEKategorise {
  return (emri && KATEGORITE[emri]) || PARAZGJEDHUR;
}
