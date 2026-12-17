# Design

## Context

Zob. `proposal.md` — Why. Dziś istnieje już nieużywany stan `finishNote` w `app/(tabs)/workout.tsx` (został po wcześniejszym prototypie) oraz notatki ćwiczeń (`WorkoutExercise.note`, 500 znaków, kolumna `workout_exercises.note`). Ta zmiana dodaje analogiczne pole na poziomie sesji.

## Goals / Non-Goals

- **Goals:** opcjonalny opis sesji w arkuszu zakończenia; trwały zapis offline-first; synchronizacja push/pull; prezentacja w Historii; edycja z odtworzeniem opisu.
- **Non-Goals:** formatowanie (markdown/emoji picker), zdjęcia, komentarze społecznościowe do sesji, osobny ekran opisu.

## Decisions

1. **Model danych:** `WorkoutSession.note?: string` + kolumna `public.workouts.note text` (nullable). Tekst, bez `numeric`/limitów poza przycięciem do 500 znaków — identycznie jak `workout_exercises.note`, więc nie wprowadzamy drugiego wzorca walidacji.
   - Alternatywa odrzucona: osobna tabela `workout_notes` — nieuzasadniona relacja 1:1.
2. **Sanitizacja** w `sanitizeSession` (`lib/storage/workoutsStorage.ts`): `note` tylko gdy niepusty, `slice(0, 500)` — jak notatki ćwiczeń.
3. **Sync:** `pushSession` wysyła `note` w upsert `workouts`; `remoteToSession` mapuje `note` w select/pull. Brak zmiany strategii merge — opis podróżuje z `updated_at` jak reszta sesji.
4. **UI:** wieloliniowy `TextInput` w istniejącym modalu `finishVisible` (bez nowego modala), maxLength 500. `resetWorkout` czyści `finishNote`, nawodnienie edycji ustawia `finishNote` z `session.note ?? ''`.
5. **Historia:** opis pokazywany w rozwiniętej karcie tylko gdy istnieje (`ThemedText`, styl jak `muted`).
6. **Migracja:** `supabase/migrations/0004_workout_note.sql` — `alter table public.workouts add column if not exists note text;` — z `dry-run` przed wypchnięciem, wzorem zadania 1.2 w `supabase-auth-sync`.

## Risks / Trade-offs

- [Nadmiarowy opis przy pullo'waniu starszych wersji] → nie istnieje ryzyko: `note` mapowane w `remoteToSession` tylko z nowszych wierszy, merge po `updated_at` bez zmian.
- [Zapomnienie czyszczenia `finishNote` przy resecie → stary opis w nowym treningu] → `resetWorkout` czyści stan; test ekranu sprawdza reset.

## Migration Plan

Migracja `0004` jest addytywna (`add column if not exists`), aplikacje bez pola `note` nad działają (`null`). Rollback niepotrzebny.

## Open Questions

(brak)