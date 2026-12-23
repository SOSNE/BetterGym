## Context

- `app/(tabs)/profile.tsx` już wczytuje `loadWorkoutSessions()` oraz `loadWeightUnitsState()` w `useFocusEffect` i na pull-to-refresh (`usePullToRefresh`).
- `lib/units/weightUnits.ts` ma już `calculateSessionVolumeKg`, `findWeightUnit`, `formatWeightValue`, `fromKg`.
- `components/BodySilhouette.tsx` już przyjmuje `counts: Partial<Record<BodyPartId, number>>` i koloruje partie zgodnie z motywem.
- `react-native-svg` (`15.16.0`) jest zainstalowane — nie ma potrzeby dodawać żadnej zewnętrznej biblioteki wykresów.

## Goals / Non-Goals

**Goals:**
- Czysta, testowalna logika domenowa w `lib/progress/progressStats.ts` (zero importów React Native).
- Szybki, czytelny widok w sekcji Postępy w `app/(tabs)/profile.tsx` bez zagnieżdżonych `ScrollView`.
- Pełna zgodność z tokenami `constants/Colors.ts` (WCAG AA w dark/light) i i18n (`pl.json` / `en.json`).

**Non-Goals:**
- Brak nowych tabel w Supabase i brak zmian RLS (dane `workouts` już się synchronizują i trafiają do `loadWorkoutSessions()`).
- Brak edycji historycznych rekordów z poziomu sekcji Postępy (edycja sesji pozostaje w Historii).
- Brak eksportu CSV/PDF w tej zmianie.

## Decisions

1. **Obliczenia w pamięci z `WorkoutSession[]`**: zamiast utrzymywać osobną kopię statystyk w `AsyncStorage`, wyliczamy je przez `useMemo` w czystych funkcjach `lib/progress/progressStats.ts`. To eliminuje rozjazd stanu po edycji lub usunięciu sesji w Historii i synchronizacji z Supabase.
2. **Grupowanie tygodniowe (ISO week / poniedziałek–niedziela)**: stałe okno ostatnich 8 tygodni (`getWeeklyVolume(sessions, weeks = 8, now)`), łatwe do narysowania jako 8 słupków w `react-native-svg`.
3. **Dopasowanie nazw ćwiczeń**: `name.trim().toLowerCase()` — spójne z istniejącym `lib/workouts/previousSets.ts`.
4. **Formuła szacowanego 1RM**: Epley `weightKg * (1 + reps / 30)` dla `reps > 1` (dla `reps === 1` dokładnie `weightKg`).
5. **Wyświetlanie jednostek**: wartości w `kg` konwertowane dopiero w warstwie UI przez `fromKg(valueKg, activeUnit)` i `formatWeightValue(...)`.

## Risks / Trade-offs

- [Zmiana języka aplikacji zmienia zlokalizowane nazwy ćwiczeń z biblioteki] → Na razie spójne z `previousSets.ts` (dopasowanie po zapisanej nazwie); przy przyszłym dodaniu `exerciseId` w `WorkoutExercise` oba moduły skorzystają z niego naraz.
- [Duża liczba sesji] → `useMemo` przelicza tylko przy zmianie `sessions`; dla setek sesji nadal <5 ms.
