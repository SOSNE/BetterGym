# Proposal

## Why

Backend Supabase jest już podłączony (migracje `0001_profiles` i `0002_workouts_and_units` wypchnięte na projekt `qpzqzntiwuuxrirpdaua`), ale aplikacja go nie używa: treningi żyją tylko lokalnie (AsyncStorage), brak kont, a obrazy ćwiczeń lecą z raw.githubusercontent.com (niepewne prawa, issue #13 upstream, brak gwarancji trwałości). Użytkownik wybrał (2026-12-16) zakres: Auth, sync treningów, Storage na obrazy. Dodatkowo baza nie ma kolumn `rpe`/`note`, które aplikacja zapisuje od zmiany `workout-history-rpe-notes` — sync wymaga migracji uzupełniającej.

## What Changes

- **Auth**: rejestracja i logowanie e-mailem z hasłem (Supabase Auth), wylogowanie; panel konta w Ustawieniach (obecny tam jest już status konfiguracji Supabase). Przy pierwszym logowaniu tworzony/uzupełniany jest profil (`profiles`) z lokalnych preferencji (język, motyw, akcent). Offline-first: bez konta i bez sieci aplikacja działa jak dotychczas.
- **Sync treningów**: zakończona sesja treningowa zapisywana lokalnie (jak teraz) i w tle wypychana do Supabase (`workouts` + `workout_exercises` + `workout_sets`); przy uruchomieniu aplikacji zalogowany użytkownik dostaje pull sesji istniejących tylko zdalnie. Konflikt po `id` (UUID) rozstrzyga `updated_at` — wygrywa nowszy zapis. Niezalogowany/nieonline: nic się nie dzieje, sesja czeka.
- **Migracja 0003**: `workout_sets.rpe numeric(3,1)`, `workout_exercises.note text` — dopasowanie bazy do modelu aplikacji.
- **Storage**: publiczny bucket `exercise-images`; obrazy ćwiczeń kopiowane jednorazowo z repo free-exercise-db do bucketu skryptem uruchamianym lokalnie przez użytkownika; adapter biblioteki buduje URL-e z własnego Storage zamiast raw.githubusercontent. Brak sieci/offline = placeholder jak dotychczas.
- Platformy: iOS i Android (web poza zakresem). Widoczność treningów: bez zmian — pole `visibility` pozostaje `private` (funkcje społecznościowe to przyszły etap, tu tylko własne dane).

## Capabilities

### New Capabilities

### Modified Capabilities
- `user-profile`: logowanie/wylogowanie konta e-mail + hasło, panel konta w Ustawieniach, zasilanie profilu z lokalnych preferencji.
- `offline-storage-and-supabase`: dwukierunkowa synchronizacja zakończonych sesji treningowych (push po zapisie, pull przy starcie) z rozstrzyganiem konfliktów po `updated_at`; migracja `rpe`/`note`.
- `exercise-library`: źródło obrazów ćwiczeń — własny publiczny bucket Supabase Storage zamiast raw.githubusercontent.com.
- `workout-history`: pełna edycja zakończonej sesji (ponowne otwarcie w Treningu, nadpisanie po `id`) oraz usuwanie sesji lokalnie i z Supabase (dodane 2026-12-17).

## Impact

- Kod: `lib/auth/authService.ts` (nowy wrapper nad `lib/supabase.ts`), `app/settings.tsx` (panel konta), `lib/sync/workoutSync.ts` (nowy), `lib/storage/workoutsStorage.ts` (flaga `syncedAt`/merge), `app/(tabs)/workout.tsx` i `app/_layout.tsx` (punkty zaczepienia push/pull), `lib/exercises/exerciseLibrary.ts` (baza URL obrazów), `supabase/migrations/0003_*.sql` (nowa), `supabase/scripts/copy-exercise-images.mjs` (nowy), `locales/pl.json` + `locales/en.json`, testy jednostkowe i ekranowe.
- Zależności: brak nowych (supabase-js już jest).
- Baza produkcyjna: push migracji 0003 i utworzenie bucketa — **po akceptacji podglądu przez użytkownika** (`db push --dry-run` najpierw).
- Prywatność: RLS bez zmian (tylko właściciel); Storage bucket publiczny tylko do odczytu obrazów (bez danych użytkowników).
