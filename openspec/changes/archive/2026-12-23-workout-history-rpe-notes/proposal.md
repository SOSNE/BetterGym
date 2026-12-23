# Proposal

## Why

Rejestrator treningu nie pokazuje, co użytkownik zrobił poprzednio, więc ciężar i powtórzenia trzeba pamiętać albo szukać. Nie da się też zapisać subiektywnego wysiłku serii (RPE) ani uwagi do ćwiczenia (np. ustawienie maszyny, ból). To pierwsza część układu wzorowanego na Hevy, odłożona po zmianie `rest-timer`. Wszystkie trzy elementy opierają się na modelu danych serii i ćwiczenia, więc powstają razem.

## What Changes

- Wartości „Poprzednio” jako przygaszony tekst zastępczy w polach ciężaru i powtórzeń: dla każdej serii pokazują ciężar i powtórzenia z tej samej serii (ten sam numer) w ostatniej zapisanej sesji z ćwiczeniem o tej samej nazwie, w aktualnie wybranej jednostce ciężaru. Wpisana wartość je zastępuje, a zatwierdzenie pustej serii używa wartości z tekstu zastępczego.
- RPE przy serii: opcjonalna wartość od 1 do 10 (co 0,5), wpisywana w osobnej kolumnie. Pusta wartość jest poprawna.
- Notatka do ćwiczenia: opcjonalne pole tekstowe (do 500 znaków) pod nazwą ćwiczenia.
- Zapisane sesje mogą zawierać RPE i notatki; starsze sesje bez tych pól nadal wczytują się bez zmian.
- „Dodaj serię” nadal kopiuje ciężar i powtórzenia poprzedniej serii, ale nie kopiuje RPE.
- Platformy: iOS i Android (z wyłączeniem Web). Dane są lokalne (offline-first); brak zmian po stronie Supabase i brak elementów społecznościowych, więc zasady widoczności nie dotyczą tej zmiany.
- Poza zakresem (osobna zmiana B2): menu ⋮ ćwiczenia, miniatura ćwiczenia, ikona zegara przy „Zakończ”, minimalizacja treningu i sylwetka ciała zamiast radaru.

## Capabilities

### New Capabilities

### Modified Capabilities
- `workout-logging`: nowe wymagania dotyczące wartości „Poprzednio”, RPE serii i notatki do ćwiczenia oraz ich trwałego zapisu.

## Impact

- Kod: `types/workout.ts` (opcjonalne `rpe` i `note`), `lib/storage/workoutsStorage.ts` (walidacja przy wczytaniu), nowa czysta funkcja wyszukiwania poprzedniej serii w `lib/workouts/`, `app/(tabs)/workout.tsx` (kolumny i pole notatki), `locales/pl.json` i `locales/en.json`.
- Testy: `lib/workouts/__tests__/`, `lib/storage/__tests__/`, `__tests__/workoutScreen.test.tsx`.
- Zależności: brak nowych. Dane: pola opcjonalne, więc bez migracji.
