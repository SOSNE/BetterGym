# Tasks

## 1. Model danych i magazyn lokalny

- [x] 1.1 Dodać `note?: string` do `WorkoutSession` w `types/workout.ts` i walidację `note` (niepusty, `slice(0, 500)`) w `sanitizeSession` (`lib/storage/workoutsStorage.ts`); weryfikacja: test magazynu zapisuje i odczytuje sesję z opisem oraz przycina >500 znaków.
- [x] 1.2 Napisać `supabase/migrations/0004_workout_note.sql` (`add column if not exists note text`) i dodać `note` do `types/database.ts` (`workouts` Row/Insert/Update); weryfikacja: `npx tsc --noEmit`.

## 2. Sync

- [x] 2.1 Wysyłać `note` w upsert `workouts` w `pushSession` i mapować `note` w `remoteToSession` (`lib/sync/workoutSync.ts`); weryfikacja: test push zapisuje `note`, test pull odtwarza `note`.

## 3. UI

- [x] 3.1 Dodać wieloliniowe pole opisu (maxLength 500) do arkusza „Zakończ trening" (`app/(tabs)/workout.tsx`, stan `finishNote`), zapis w `confirmFinish`, czyszczenie w `resetWorkout`, nawodnienie w edycji; weryfikacja: test ekranu treningu wpisuje opis i zapisuje sesję z `note`.
- [x] 3.2 Pokazywać opis w rozwiniętej karcie sesji w `app/history.tsx` (tylko gdy istnieje); weryfikacja: test ekranu Historii.
- [x] 3.3 Dodać klucze i18n (etykieta, placeholder) do `locales/pl.json` i `locales/en.json`; weryfikacja: `lib/__tests__/i18n.test.ts`.

## 4. Migracja na produkcję

- [x] 4.1 Pokazać `npx supabase db push --dry-run --remote`, po OK wypchnąć migrację `0004` i potwierdzić `npx supabase migration list --remote`. (dry-run pokazany 2026-12-17; `0004` wypchnięty ręcznie przez użytkownika razem z `0005`; potwierdzenie listy zablokował auto mode)

## 5. Weryfikacja całości

- [x] 5.1 `npx jest`, `npm run lint`, `npx tsc --noEmit` — wszystkie bez błędów.