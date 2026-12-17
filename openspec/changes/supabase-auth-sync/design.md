# Design

## Context

Backend jest podłączony: `lib/supabase.ts` tworzy klienta z adapterem SecureStore (chunking dla JWT), `getSupabaseConfigStatus()` steruje statusem w Ustawieniach, migracje `0001`/`0002` (profiles, workouts, workout_exercises, workout_sets, custom_weight_units + RLS właścicielskie) są już na produkcji. Aplikacja zapisuje sesje w AsyncStorage przez `lib/storage/workoutsStorage.ts` (model `WorkoutSession` z `rpe`/`note`). Baza NIE ma kolumn `rpe`/`note` — migracja `0002` powstała przed zmianą `workout-history-rpe-notes`. Obrazy ćwiczeń: URL-e z raw.githubusercontent.com budowane w `lib/exercises/exerciseLibrary.ts`.

## Decisions

1. **Auth jako cienki wrapper, UI w Ustawieniach.** `lib/auth/authService.ts` opakowuje `getSupabaseClient()` (null = Supabase nieskonfigurowany → funkcje no-op): `signUp`, `signIn`, `signOut`, `getSignedInEmail` + subskrypcja `onAuthStateChange` w `app/settings.tsx`. Nowy ekran/panel konta to sekcja Ustawień, nie osobna trasa — tam już jest status Supabase. Alternatywa (osobny stack auth przed aplikacją) odrzucona: aplikacja ma działać bez konta, forcing logowania psuje offline-first.
2. **Profil upsertem z klienta, nie triggerem.** Przy zmianie stanu auth na `SIGNED_IN` robimy `upsert profiles` z `onConflict: 'id'` i `ignoreDuplicates: false`, ale pola preferencji wpisujemy tylko `insert`-em; przy konflikcie nic nie nadpisujemy (kolumny istniejące wygrywają). Prościej: `insert().select()` przy błędzie duplikatu → `select` istniejącego. Trigger w bazie byłby „na później" — social (Stage 4) może go dodać.
3. **Sync = push po zapisie + pull przy starcie, bez kolejki.** `lib/sync/workoutSync.ts`: `pushSession(session)` (mapuje sesję → 3 tabele, upserty po `id` w kolejności workouts → exercises → sets; sukces zapisuje `syncedAt` w lokalnym magazynie), `pullRemoteSessions()` (select `workouts` z `updated_at` lokalnych odpowiedników; nowsze/brakujące → zapis lokalny). Zaczepienia: `handleFinish` w `app/(tabs)/workout.tsx` po `saveWorkoutSession` oraz start w `app/_layout.tsx` (po `initI18n`, fire-and-forget). Konflikt po `updated_at`: wygrywa nowszy. Bez sesji/klienta null → natychmiastowy return. Brak pełnej dwukierunkowej repliki w czasie rzeczywistym — to świadomy uproszczony model „zapisz i zapomnij" z pull przy starcie.
4. **Lokalne `id` sesji stają się UUID.** `makeId` generuje krótkie stringi; baza wymaga uuid. Przy push generujemy UUID v4 i zapisujemy go lokalnie (nadpisujemy `id` sesji w magazynie), dziecko (exercises/sets) też potrzebuje uuid — mapowanie id w trakcie push: lokalny id → nowy uuid dla każdego poziomu, lokalna sesja dostaje ostateczne uuid-y. Prościej: przy `handleFinish` sesja i tak jest świeżo tworzona przy zapisie — zmieniamy generator id sesji/ćwiczenia/serii w magazynie na `crypto.randomUUID()` z fallbackiem, więc push mapuje 1:1. To najmniejszy kod.
5. **Migracja `0003_rpe_note.sql`:** `alter table workout_sets add column if not exists rpe numeric(3,1)`; `alter table workout_exercises add column if not exists note text`. RLS bez zmian. Push wyłącznie po pokazaniu `--dry-run` użytkownikowi.
6. **Storage: publiczny bucket, URL z env.** Bucket `exercise-images` publiczny (odczyt anon, upload tylko przez skrypt z service key). Skrypt `supabase/scripts/copy-exercise-images.mjs` pobiera listę ścieżek z `assets/data/exercises.json`, ściąga obrazy z raw.githubusercontent i wrzuca do bucketa przez `@supabase/storage-js` z `SUPABASE_SERVICE_ROLE_KEY` (sekret — tylko env użytkownika, nigdy w czacie/kodzie). Adapter zmienia `IMAGE_BASE` na `${EXPO_PUBLIC_SUPABASE_URL}/storage/v1/object/public/exercise-images/` z fallbackiem do raw.githubusercontent, gdy env nie jest ustawione (dzieje się w teście/budach bez env). Offline: expo-image placeholder, jak teraz.
7. **i18n**: klucze `settings.auth*` (email, hasło, przyciski, błędy, wylogowanie) w `locales/pl.json`/`en.json`.

## Risks / Trade-offs

- [Push bez transakcji] → przerwany push może zostawić sesję częściowo zapisaną; idempotentne upserty po `id` czynią ponowny push bezpiecznym. Akceptowane.
- [Pull tylko przy starcie] → zmiany z innego urządzenia widoczne po restarcie; świadome uproszczenie (Realtime poza zakresem).
- [Publiczny bucket] → obrazy ćwiczeń są publiczne tak jak dotychczas na GitHubie; bez danych użytkowników. Upload chroniony service key.
- [Skrypt kopiuje ~1800 plików (~100 MB?)] → uruchamiany raz; przy limitach Storage sprawdzić plan projektu.

## Migration Plan

1. `0003_rpe_note.sql` → `supabase migration list --remote` po pushu potwierdza.
2. Bucket `exercise-images` przez `supabase storage create`/dashboard + skrypt kopiowania.
3. Brak migracji danych użytkownika — sync zaczyna od pustej bazy.

## Open Questions

- Czy hasła wymagają e-maila potwierdzającego (Supabase Auth domyślnie włącza confirmations)? Jeśli tak — pasuje pokazać podpowiedź w UI; decyzja przy wdrożeniu (dashboard Auth settings).
