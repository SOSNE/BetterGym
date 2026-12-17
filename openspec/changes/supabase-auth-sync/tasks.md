# Tasks

## 1. Baza i Storage (infrastruktura)

- [x] 1.1 Napisać migrację `supabase/migrations/0003_rpe_note.sql` (`workout_sets.rpe numeric(3,1)`, `workout_exercises.note text`, `add column if not exists`); weryfikacja: `openspec validate supabase-auth-sync` przechodzi, plik SQL spójny z modelem `WorkoutSet.rpe`/`WorkoutExercise.note`.
- [x] 1.2 Pokazać użytkownikowi podgląd `npx supabase db push --dry-run --remote`, po jego OK wypchnąć migrację i potwierdzić `npx supabase migration list --remote`; weryfikacja: migracja `0003` widoczna na produkcji. (push 2026-12-17, potwierdzone `local=remote=0003`)
- [x] 1.3 Utworzyć publiczny bucket `exercise-images` (CLI lub dashboard); weryfikacja: `curl` HEAD publicznego URL zwraca 200 dla pliku testowego. (bucket utworzony SQL-em 2026-12-17; HEAD 200 potwierdzony przy kopiowaniu obrazów w 4.2)
- [x] 1.4 Napisać `supabase/scripts/copy-exercise-images.mjs` (lista ścieżek z `assets/data/exercises.json`, download z raw.githubusercontent, upload idempotentny do bucketa z `SUPABASE_SERVICE_ROLE_KEY` z env, pomijanie istniejących); weryfikacja: skrypt z fakerem w teście jednostkowym mapuje ścieżki i pomija duplikaty (bez sieci).

## 2. Auth

- [x] 2.1 Utworzyć `lib/auth/authService.ts` (signUp/signIn/signOut/getSignedInEmail/onAuth, no-op gdy `getSupabaseClient()` zwraca null) z testami `lib/auth/__tests__/` na mockach klienta (rejestracja, błąd logowania, wylogowanie, brak konfiguracji).
- [x] 2.2 Dodać upsert profilu po zalogowaniu (insert z lokalnych preferencji, brak nadpisywania istniejącego) + test jednostkowy.
- [x] 2.3 Dodać panel konta w `app/settings.tsx` (formularz e-mail/hasło, przyciski, błędy po kluczach i18n, sekcja wylogowania z e-mailem) + klucze `settings.auth*` w `locales/pl.json` i `locales/en.json`; weryfikacja: `lib/__tests__/i18n.test.ts` przechodzi, test ekranu rejestruje/loguje/wylogowuje z mockami.
- [x] 2.4 Zmienić generator id sesji/ćwiczeń/serii w `lib/storage/workoutsStorage.ts` na UUID (crypto.randomUUID z fallbackiem) i zaktualizować testy magazynu; weryfikacja: `npx jest lib/storage`.

## 3. Sync treningów

- [x] 3.1 Utworzyć `lib/sync/workoutSync.ts` (mapowanie sesja → wiersze 3 tabel z kg canonical, upsert push, pull z merge po `updated_at`, znacznik `syncedAt` w lokalnym magazynie) z testami jednostkowymi na mockach (push online, push bez klienta, powtórzony push idempotentny, pull nowszych, konflikt `updated_at`).
- [x] 3.2 Podpiąć push w `app/(tabs)/workout.tsx` po zakończeniu treningu i pull w `app/_layout.tsx` po inicjalizacji (fire-and-forget, bez blokowania UI); weryfikacja: test ekranu treningu z mockami sprawdza wywołanie push po „Zakończ".
- [x] 3.3 Dodać `syncedAt` do sesji w `lib/storage/workoutsStorage.ts` (opcjonalne pole, walidacja przy wczytaniu) i w type `WorkoutSession` + test.

## 4. Obrazy z własnego Storage

- [x] 4.1 Zmienić `IMAGE_BASE` w `lib/exercises/exerciseLibrary.ts` na URL z `EXPO_PUBLIC_SUPABASE_URL` (fallback raw.githubusercontent bez env) i zaktualizować testy adaptera; weryfikacja: `npx jest lib/exercises`.
- [x] 4.2 Uruchomić skrypt kopiowania obrazów (po podaniu przez użytkownika klucza w swoim env) i sprawdzić kilka URL-i publicznych; weryfikacja: obrazy ćwiczeń ładują się w bibliotece.

## 5. Weryfikacja całości

- [x] 5.1 Uruchomić `npx jest`, `npm run lint` i `npx tsc --noEmit`; weryfikacja: wszystkie bez błędów.
- [x] 5.2 Zweryfikować ręcznie na iOS i Android: rejestracja i logowanie (w tym błędne hasło), wylogowanie z zachowaniem lokalnej historii, zapis treningu online (dane w Supabase), zapis offline i push po powrocie sieci, pull na świeżym urządzeniu, obrazy z bucketu i placeholder offline, oba języki UI.

## 6. Edycja i usuwanie zakończonych treningów (zakres dodany 2026-12-17)

- [x] 6.1 Przekazanie sesji z Historii do zakładki Trening (`lib/workouts/pendingEdit.ts` + przyciski „Edytuj"/„Usuń" w `app/history.tsx`, `router.push('/workout')`); weryfikacja: test ekranu Historii sprawdza `pendingEdit` i nawigację.
- [x] 6.2 Nawodnienie ekranu treningu sesją do edycji (te same ćwiczenia/serie/ID, szkice wejść w aktywnej jednostce, miniaturka obrazu przypisana ćwiczeniu, zapis nadpisuje po `id`); weryfikacja: test ekranu treningu otwiera sesję ponownie i zapis nie duplikuje.
- [x] 6.3 Usuwanie sesji lokalnie (`deleteWorkoutSession`) + zdalnie (`deleteRemoteSession` w `lib/sync/workoutSync.ts`, kaskada po FK) po potwierdzeniu; weryfikacja: test ekranu Historii sprawdza usunięcie lokalne i wywołanie zdalnego.
- [x] 6.4 Poprawka: deterministyczne ładowanie edycji (consume też gdy `logging` wraca na false), nie tylko na powiadomienie z Historii (zgłoszone 2026-12-17).
- [x] 6.5 Porządek w modalu „Dodaj ćwiczenie": mniejsza lupa (`SearchInput compact`), hamburger otwiera szufladę filtrów partii ciała, własne ćwiczenie jako plus — dane w osobnym oknie (nowe modale + klucze i18n).
