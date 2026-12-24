# Migrimet e sallonit në databazën e përbashkët

Databaza: projekti Supabase i Albatritit (`eausftxwlzscadpklvuj`). Migrimet i ka shkruar Leart Hyseni (PR #2).

**Gjendja (24.12.2026):** hapat 1–5 u kryen nga asistenti AI (Claude), me kërkesën e Albatritit. Mos i ekzekuto përsëri.

## Para se të fillosh
- [ ] Leart-i ka konfirmuar nëse policies RLS i ka shkruar me AI (rregulli i kursit).
- [ ] Leart-i e di që migrimet po ekzekutohen tani. Pas kësaj **nuk** përdor `supabase db push` te ky projekt: databaza nuk i ka të shënuara si migrime dhe do t'i provonte përsëri.
- [ ] Te Supabase je në projektin e duhur: adresa e faqes përmban `eausftxwlzscadpklvuj`.

## Hapat
Për çdo hap: SQL Editor → New query → ngjit **gjithë** skedarin → Run.

| Hapi | Skedari | Çfarë duhet të shohësh |
|---|---|---|
| 1 | `1-kontrolli.sql` | 8 rreshta, të gjithë `OK` |
| 2 | `2-kopja-rezerve.sql` | 5 rreshta, `origjinali` = `kopja` |
| 3 | `3-migrimet.sql` | "Success. No rows returned" |
| 4 | `4-verifikimi.sql` | 8 rreshta, të gjithë `OK` |
| 5 | `5-pronari.sql` | email-i i pronarit |

- Supabase mund të paralajmërojë për "destructive operations" te hapi 3. Është e pritshme: zëvendësohet policy-ja e vjetër e anulimit me një më të rreptë.
- Nëse hapi 3 jep gabim, nuk ndryshon asgjë. Mos provo pjesë-pjesë; ruaj tekstin e gabimit.
- Çdo hap ekzekutohet një herë. Pas hapit 3, hapi 1 del `NDAL`, sepse migrimet janë kryer.

## Prova në Samsung (dega e Leart-it)
```powershell
git switch leart/salon-management
```
```powershell
git pull
```
```powershell
npm ci
```
```powershell
npx expo start --go --clear
```
1. **Kliente:** Kreu tregon orarin; rezervo një termin.
2. **Pronar** (llogaria e hapit 5): Profili → "Menaxho sallonin" → pranoje terminin.
3. **Kliente:** statusi bëhet "I konfirmuar" dhe vjen njoftimi.
4. **Pronar:** "Termin manual", shkruaj një emër, dil nga aplikacioni dhe kthehu. Emri duhet të jetë aty.
5. Galeria: zgjidh një foto dhe anuloje pa e publikuar.

Klientja dhe pronari duhet të jenë dy llogari të ndryshme.

## Pas disa ditësh
Kopja rezervë ka emra dhe telefona. Kur gjithçka punon, fshije nga SQL Editor:
```sql
drop schema rezerve_2026_12 cascade;
```
