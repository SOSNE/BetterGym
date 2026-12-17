# Proposal

## Why

Opis treningu dodany w poprzedniej zmianie (`workout-session-note`) pozwala zapisać słowne wrażenia, ale po treningu użytkownik chce też wrzucić zdjęcie (np. screen z zegarka, mirror selfie, filmik z przerwy). Historia pokazuje dziś od razu rozpiskę ćwiczeń — pierwsze powinno być zdjęcie, a rozpiska dopiero po przesunięciu w bok, jak w postach na Instagramie.

## What Changes

- Arkusz „Zakończ trening" dostaje przycisk dodania **jednego** zdjęcia (aparat lub galeria, z kadrowaniem); etykieta pola opisu sesji zmienia się na po prostu „Opis".
- Zdjęcie zapisuje się lokalnie w trwałym katalogu aplikacji (`WorkoutSession.photoUrl` — URI pliku) i synchronizuje do **publicznego** bucketa Supabase Storage `workout-photos` (zapis tylko właściciel — RLS; odczyt publiczny, zdjęcie widzi każdy), ze ścieżką w nowej kolumnie `workouts.photo_path`.
- Historia w rozwiniętej karcie sesji pokazuje zdjęcie jako pierwszą stronę poziomego pagera (przewijanie w bok) z kropkami jak w Instagramie; po przesunięciu — rozpiska ćwiczeń. Bez zdjęcia karta pokazuje rozpiskę od razu (jak dziś).
- Pull odtwarza `photoUrl` jako publiczny URL bucketa — zdjęcie widać u każdego posiadającego URL (przełącznik „profil prywatny" w profilu przyjdzie osobną zmianą i wtedy podporządkuje zdjęcia).
- Systemowe `Alert.alert` (toporne, bez stylu aplikacji) zastępuje własny komponent alertu — modal w motywie aplikacji z animacją wejścia; podmiana w istniejących miejscach: menu ćwiczenia w Treningu, potwierdzenie odrzucenia treningu, potwierdzenie usunięcia sesji w Historii oraz wybór źródła zdjęcia (aparat/galeria).

## Capabilities

### New Capabilities

- `app-alerts`: potwierdzenia i menu akcji aplikacji renderowane jako modale w motywie aplikacji z animacjami (zamiast systemowych `Alert.alert`).

### Modified Capabilities

- `workout-logging`: nowy requirement „Zdjęcie sesji w arkuszu zakończenia i pager w Historii" — wybór/kadrowanie zdjęcia, publiczny Storage z zapisem tylko właściciela, publiczne URL-e i pager historia/rozpiska.

## Impact

- **Nowe zależności:** `expo-image-picker` (aparat + galeria), `expo-file-system` (kopiowanie pliku do trwałego katalogu i odczyt bajtów do uploadu).
- `app/(tabs)/workout.tsx` — arkusz zakończenia: przyciski zdjęcia, miniatura, czyszczenie przy resecie, odtworzenie przy edycji; `confirmFinish` zapisuje `photoUrl`.
- `app/history.tsx` — pager (poziomy ScrollView + snap + kropki): zdjęcie → rozpiska; bez zdjęcia sama rozpiska.
- `types/workout.ts`, `types/database.ts` — `photoUrl` w sesji, `photo_path` w `workouts`.
- `lib/sync/workoutSync.ts` — upload pliku do Storage w push, `photo_path` w push/pull, podpisany URL przy pull.
- `lib/storage/workoutsStorage.ts` — walidacja `photoUrl` przy zapisie/odczycie.
- `supabase/migrations/0005_workout_photo.sql` — kolumna `photo_path` + bucket `workout-photos` (public) + polityki RLS Storage zapisu dla właściciela.
- `components/` (nowy `ThemedAlert`) + `app/(tabs)/workout.tsx` (menu ćwiczenia, odrzucenie), `app/history.tsx` (usunięcie) — wyjście z systemowych `Alert.alert`.
- `locales/pl.json`, `locales/en.json` — klucze przycisków/zdjęcia; zmiana `finishNoteLabel` na „Opis" / „Description".