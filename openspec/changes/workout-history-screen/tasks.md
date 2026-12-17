# Tasks

## 1. Ekran historii

- [x] 1.1 Dodać klucze i18n (tytuł, pusta lista, przycisk na Pulpicie, etykieta RPE) do `locales/pl.json` i `locales/en.json`; weryfikacja: `lib/__tests__/i18n.test.ts` przechodzi.
- [x] 1.2 Utworzyć `app/history.tsx` (lista wszystkich sesji, rozwijane szczegóły z seriami, RPE i notatkami, jednostka z ustawień) i zarejestrować trasę w `app/_layout.tsx`; weryfikacja: testy w `__tests__/historyScreen.test.tsx` dla pustej listy, kolejności, rozwinięcia i zwinięcia.
- [x] 1.3 Dodać przycisk „Historia” przy ostatnich sesjach na Pulpicie (`router.push('/history')`); weryfikacja: test Pulpitu sprawdza nawigację.

## 2. Weryfikacja

- [x] 2.1 Uruchomić `npx jest`, `npm run lint` i `npx tsc --noEmit`; weryfikacja: wszystkie bez błędów.
- [ ] 2.2 Zweryfikować ręcznie na iOS i Android: wejście z Pulpitu, wsuwanie, rozwijanie, czytelność w obu trybach, powrót gestem.
