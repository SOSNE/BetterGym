# Tasks

## 1. Sylwetka i awatar

- [x] 1.1 Utworzyć `components/BodySilhouette.tsx` (widok przód i tył, regiony dla każdego `BodyPartId`, intensywność z liczników, wariant mini jako awatar) z testem w `components/__tests__/BodySilhouette.test.tsx`; weryfikacja: test sprawdza podświetlenie partii i większą intensywność dla większej liczby ćwiczeń, `npx jest components` przechodzi.
- [x] 1.2 Zastąpić `BodyPartGraph` (radar) sylwetką w `app/(tabs)/workout.tsx`, dodać awatar przy nazwie ćwiczenia i poprawić test radaru w `__tests__/workoutScreen.test.tsx`; weryfikacja: `npx jest __tests__/workoutScreen` przechodzi.

## 2. Menu i przerwa globalna

- [x] 2.1 Dodać menu ⋮ ćwiczenia (W górę, W dół, Usuń z potwierdzeniem, zatrzymanie timera usuniętego ćwiczenia) w `app/(tabs)/workout.tsx` i klucze i18n w `locales/pl.json` i `locales/en.json`; weryfikacja: testy ekranu dla zamiany kolejności, usunięcia i anulowania.
- [x] 2.2 Dodać ikonę zegara przy „Zakończ” ustawiającą przerwę wszystkich ćwiczeń przez istniejący wybór przerwy; weryfikacja: test ekranu dla ustawienia 90 s dla wszystkich i wyłączenia z zatrzymaniem timera.

## 3. Zwijanie treningu

- [x] 3.1 Utworzyć `contexts/ActiveWorkoutContext.tsx` i `components/ActiveWorkoutBar.tsx`, podpiąć dostawcę w `app/_layout.tsx` oraz własny `tabBar` w `app/(tabs)/_layout.tsx`; weryfikacja: test komponentu paska (widoczny tylko gdy trening trwa i zakładka to nie Trening, dotknięcie nawiguje do `/workout`).
- [x] 3.2 Dodać chevron zwijania w nagłówku treningu (`router.navigate('/')`) i synchronizację stanu `active`/`title` w `workout.tsx`; weryfikacja: test ekranu sprawdza nawigację i zgaszenie stanu po zapisaniu oraz odrzuceniu treningu.

## 4. Weryfikacja

- [x] 4.1 Uruchomić `npx jest`, `npm run lint` i `npx tsc --noEmit`; weryfikacja: wszystkie bez błędów.
- [ ] 4.2 Zweryfikować ręcznie na iOS i Android: wygląd sylwetki i awatarów w obu trybach, menu, zegar, zwinięcie i powrót z paska oraz brak kolizji paska z dolnym paskiem zakładek i bezpiecznym obszarem.
