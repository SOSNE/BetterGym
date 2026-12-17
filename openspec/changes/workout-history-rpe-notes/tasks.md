# Tasks

## 1. Model i logika

- [x] 1.1 Dodać opcjonalne `rpe` do `WorkoutSet` i `note` do `WorkoutExercise` w `types/workout.ts` oraz walidację przy wczytaniu w `lib/storage/workoutsStorage.ts` (RPE spoza 1–10 lub kroku 0,5 jest pomijane, notatka obcięta do 500 znaków); weryfikacja: testy w `lib/storage/__tests__/` dla starej sesji bez pól, poprawnego RPE, RPE `11` i notatki dłuższej niż 500 znaków, `npx jest lib/storage` przechodzi.
- [x] 1.2 Utworzyć czystą funkcję `getPreviousSet` w `lib/workouts/previousSets.ts` (najnowsza ukończona sesja, dopasowanie nazwy bez wielkości liter i spacji na brzegach, tylko wykonane serie, `null` bez danych) oraz funkcję parsującą RPE (puste = brak, 1–10 co 0,5, przecinek jako separator); weryfikacja: testy w `lib/workouts/__tests__/` dla każdego scenariusza ze specyfikacji, `npx jest lib/workouts` przechodzi.

## 2. Tłumaczenia i UI

- [x] 2.1 Dodać klucze i18n (kolumny „Poprzednio” i RPE, etykieta i placeholder notatki, `workout.validation.invalidRpe`) do `locales/pl.json` i `locales/en.json`; weryfikacja: `lib/__tests__/i18n.test.ts` przechodzi.
- [x] 2.2 Pokazać wartości z poprzedniej sesji jako `placeholder` pól ciężaru i powtórzeń w `app/(tabs)/workout.tsx` (wybrana jednostka, brak tekstu bez danych), z użyciem tych wartości przy zatwierdzeniu pustej serii; weryfikacja: testy w `__tests__/workoutScreen.test.tsx` sprawdzają tekst zastępczy `60`/`8`, nadpisanie wpisem i zatwierdzenie pustej serii.
- [x] 2.3 Dodać kolumnę RPE z walidacją przy zaznaczaniu serii i zapisem `rpe` (bez kopiowania przez „Dodaj serię”); weryfikacja: testy ekranu dla `8,5` (zapis), pustego (bez błędu) i `11` (błąd, seria niewykonana).
- [x] 2.4 Dodać pole notatki pod nazwą ćwiczenia z limitem 500 znaków i zapisem w sesji; weryfikacja: test ekranu zapisuje trening i `loadWorkoutSessions()` zwraca notatkę.

## 3. Weryfikacja

- [x] 3.1 Uruchomić `npx jest`, `npm run lint` i `npx tsc --noEmit`; weryfikacja: wszystkie bez błędów.
- [x] 3.2 Zweryfikować ręcznie na iOS i Android: czytelność pięciu kolumn na wąskim ekranie w obu trybach, „Poprzednio” po zapisaniu treningu i dodaniu tego samego ćwiczenia w następnym, RPE, notatka i odtworzenie po restarcie aplikacji.
