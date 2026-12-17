# Proposal

## Why

Użytkownik może dziś dopisywać notatki tylko do pojedynczych ćwiczeń w treningu. Brakuje opisu całej sesji (samopoczucie, cel, krótki komentarz) wpisywanego przy zakończeniu treningu — jak w aplikacji Hevy. Taki opis to najbardziej naturalne miejsce na notatkę „o treningu", a historia treningów nie pokazuje dziś żadnego kontekstu sesji.

## What Changes

- Arkusz „Zakończ trening" dostaje wieloliniowe pole na opis sesji (opcjonalne, do 500 znaków, jak notatki ćwiczeń).
- Opis zapisuje się lokalnie w sesji (`WorkoutSession.note`), offline-first, i synchronizuje do Supabase (nowa kolumna `workouts.note`, push i pull).
- Historia pokazuje opis w rozwiniętej karcie sesji.
- Edycja zakończonej sesji odtwarza opis w arkuszu zakończenia, a zapis go nadpisuje.

## Capabilities

### New Capabilities

(brak)

### Modified Capabilities

- `workout-logging`: nowy requirement „Opis sesji przy zakończeniu treningu" — pole w arkuszu zakończenia, trwały zapis offline-first, synchronizacja do Supabase i prezentacja w historii.

## Impact

- `app/(tabs)/workout.tsx` — arkusz zakończenia: pole opisu; `confirmFinish` zapisuje `note`; edycja odtwarza `note`; reset czyści.
- `app/history.tsx` — prezentacja opisu w rozwiniętej karcie.
- `types/workout.ts`, `types/database.ts` — pole `note` w sesji i wierszu `workouts`.
- `lib/storage/workoutsStorage.ts` — walidacja `note` przy zapisie i odczycie.
- `lib/sync/workoutSync.ts` — mapowanie `note` w push i pull.
- `supabase/migrations/0004_workout_note.sql` — `alter table public.workouts add column if not exists note text;` + wypchnięcie migracji na zdalny projekt.
- `locales/pl.json`, `locales/en.json` — klucze etykiety i placeholdera.