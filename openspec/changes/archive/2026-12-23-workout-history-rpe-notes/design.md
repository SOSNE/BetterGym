# Design

## Context

Model sesji w `types/workout.ts` (`WorkoutSet`: `weightKg`, `reps`, `completed`; `WorkoutExercise`: `name`, `bodyPart`, `restSeconds`, `sets`). Wczytywanie i walidację sesji robi `lib/storage/workoutsStorage.ts` (`sanitizeSet`, `sanitizeExercise`). Ekran `app/(tabs)/workout.tsx` renderuje tabelę serii (numer, ciężar, powtórzenia, checkbox) i ma stan roboczych pól tekstowych (`setDrafts`). Motywacja: patrz proposal.md - Why.

## Goals / Non-Goals

**Goals**
- Pokazać wartości z poprzedniej sesji bez nowego magazynu danych.
- Dodać RPE i notatkę jako pola opcjonalne, bez migracji.

**Non-Goals**
- Wykres lub statystyki RPE, rekordy osobiste, szablony treningów.
- Dopasowanie ćwiczeń po identyfikatorze zamiast po nazwie.
- Wszystko z B2 (menu ⋮, miniatura, minimalizacja, sylwetka).

## Decisions

1. **„Poprzednio” jest liczone, nie zapisywane.** Czysta funkcja `getPreviousSet(sessions, exerciseName, setIndex)` w `lib/workouts/previousSets.ts` szuka najnowszej ukończonej sesji (`completedAt` ustawione) z ćwiczeniem o tej nazwie (po `trim` i bez rozróżniania wielkości liter), bierze jej wykonane serie i zwraca serię o danym indeksie albo `null`. Sesje wczytuje raz przy wejściu na ekran treningu z `loadWorkoutSessions()`. Alternatywa: kopiować wartości do nowej serii przy jej tworzeniu - odrzucona, bo dublowałaby dane i nie obsługiwałaby ćwiczeń dodanych w trakcie.
2. **Dopasowanie po nazwie.** Ćwiczenia ręczne nie mają stabilnego identyfikatora z biblioteki, więc nazwa jest jedynym wspólnym kluczem. Ograniczenie: zmiana nazwy zrywa historię (świadomie przyjęte).
3. **RPE i notatka jako pola opcjonalne.** `rpe?: number` w `WorkoutSet`, `note?: string` w `WorkoutExercise`. Brak migracji; `sanitizeSet` odrzuca `rpe` spoza 1–10 lub poza krokiem 0,5 (zostawia serię), `sanitizeExercise` obcina `note` do 500 znaków. Alternatywa: osobna tabela - odrzucona, to dane jednej sesji.
4. **Walidacja RPE razem z walidacją serii.** `handleToggleSet` sprawdza RPE tym samym przepływem co ciężar i powtórzenia, z nowym kluczem komunikatu `workout.validation.invalidRpe`. Pusty ciąg oznacza brak RPE. Przecinek jest akceptowany jak przy ciężarze.
5. **Układ: tekst zastępczy zamiast kolumny.** „Poprzednio” trafia do `placeholder` pól ciężaru i powtórzeń (przygaszony, znika po wpisaniu), więc tabela ma tylko pięć kolumn z nową kolumną RPE przed checkboxem. Zatwierdzenie pustej serii używa wartości z tekstu zastępczego. RPE nie jest kopiowane przez „Dodaj serię”.
6. **Notatka jako `TextInput` pod nazwą ćwiczenia** z `maxLength={500}`, zapisywana w stanie ćwiczenia przy każdej zmianie (tak jak reszta sesji).

## Risks / Trade-offs

- [Zmiana nazwy ćwiczenia zrywa „Poprzednio”] → akceptowane; wyjście: dopasowanie po identyfikatorze biblioteki w przyszłej zmianie.
- [Tabela z pięcioma kolumnami jest ciasna na wąskich telefonach] → weryfikacja ręczna na wąskim ekranie.
- [Długa historia spowalnia wyszukiwanie] → jedno przejście po posortowanych sesjach na ćwiczenie; przy typowej liczbie sesji pomijalne.

## Migration Plan

Brak migracji: nowe pola są opcjonalne, a stare sesje wczytują się bez nich. Wycofanie: pola `rpe` i `note` w zapisanych danych są ignorowane przez starszy kod.

## Open Questions

- Czy „Poprzednio” ma później pokazywać też RPE poprzedniej serii (obecnie nie).
