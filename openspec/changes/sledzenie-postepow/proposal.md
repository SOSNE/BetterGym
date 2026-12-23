## Why

Sekcja **Postępy** w zakładce Profil (`app/(tabs)/profile.tsx`) nadal wyświetla `StagePlaceholderScreen`. Użytkownik zapisuje już pełne sesje treningowe (ćwiczenia, serie, ciężar w `kg`, powtórzenia, RPE, notatki), ale nie widzi trendów objętości ani rekordów osobistych (PR) per ćwiczenie i partia mięśniowa.

## What Changes

- Dodanie czystego modułu obliczeń domenowych `lib/progress/progressStats.ts` wyliczającego z lokalnych sesji (`WorkoutSession[]`):
  - łączną objętość w czasie (np. ostatnie 8 tygodni lub po sesjach) w kanonicznych `kg`,
  - rozkład objętości / liczby serii na partie mięśniowe (`BodyPartId`),
  - rekordy osobiste (PR) per ćwiczenie (najwyższy ciężar, najlepsza szacowana 1RM wg Epley, największa objętość jednej serii) oraz PR objętości per partia.
- Zastąpienie placeholdera sekcji **Postępy** w `app/(tabs)/profile.tsx` widokiem:
  - prosty wykres słupkowy objętości tygodniowej (w `react-native-svg`, bez nowych zależności),
  - rozkład trenowanych partii mięśniowych (istniejący `BodySilhouette` + listy wartości),
  - lista rekordów osobistych (PR) per ćwiczenie z filtrem wyszukiwania lub rozwijaniem.
- Przeliczanie wszystkich wyświetlanych ciężarów z kanonicznych `kg` na aktywną jednostkę użytkownika (`kg`, `lbs` lub własną jednostkę referencyjną).
- Brak zmian backendowych: wszystko liczy się offline-first z lokalnego `loadWorkoutSessions()` (dane zsynchronizowane przez Supabase są już łączone w tym samym magazynie).
- Zakres platform: iOS i Android (Web poza zakresem).

## Capabilities

### New Capabilities
- `progress-tracking`: Obliczanie i prezentacja objętości treningowej, rozkładu partii mięśniowych i rekordów osobistych (PR) z danych offline-first w wybranych jednostkach ciężaru.

### Modified Capabilities
- (brak)

## Impact

- Nowe pliki: `lib/progress/progressStats.ts`, `lib/progress/__tests__/progressStats.test.ts`, `components/VolumeChart.tsx` (opcjonalnie, jeśli wykres jest wydzielony).
- Modyfikowane pliki: `app/(tabs)/profile.tsx`, `locales/pl.json`, `locales/en.json`, `__tests__/profileScreen.test.tsx`.
- Zależności: bez nowych paczek (`react-native-svg` jest już zainstalowane).
