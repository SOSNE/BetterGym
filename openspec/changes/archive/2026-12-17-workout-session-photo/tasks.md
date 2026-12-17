# Tasks

## 1. Zależności i model

- [x] 1.1 Zainstalować `expo-image-picker` i `expo-file-system` (wersje ~58 zgodne z SDK); weryfikacja: `npx tsc --noEmit` bez błędów.
- [x] 1.2 Dodać `photoUrl?: string` do `WorkoutSession` (`types/workout.ts`) + walidację w `sanitizeSession` (`lib/storage/workoutsStorage.ts`); weryfikacja: test magazynu — zapis/odczyt sesji z `photoUrl` i czyszczenie pustego.
- [x] 1.3 Napisać `supabase/migrations/0005_workout_photo.sql`: kolumna `workouts.photo_path text`, bucket `workout-photos` (public) + polityki Storage RLS zapisu właściciela (`insert`/`update`/`delete`, `owner = auth.uid()`); `photo_path` w `types/database.ts` (Row/Insert/Update); weryfikacja: `npx tsc --noEmit`.

## 2. Sync

- [x] 2.1 `pushSession` (`lib/sync/workoutSync.ts`): upload bajtów pliku do `workout-photos/<user_id>/<session_id>.jpg` (`upsert: true`) gdy `photoUrl` to `file://`; `remove()` starej ścieżki gdy zdjęcie zniknęło; `photo_path` w upsert `workouts`; weryfikacja: testy push — plik → upload + `photo_path`, brak zdjęcia → `photo_path: null`, usunięcie → `remove`.
- [x] 2.2 `remoteToSession`/pull: `photo_path` w select; pull mapuje do `photoUrl` przez `getPublicUrl` (bez zapytania sieciowego); weryfikacja: test pull — publiczny URL ląduje w zapisanej sesji.

## 3. Alert aplikacji (ThemedAlert)

- [x] 3.1 Nowy `components/ThemedAlert.tsx`: modal `transparent` + fade, przyciemniane tło, karta w `colors.card` (radius/border jak karty aplikacji), tytuł + opcjonalny opis, przyciski `{ label, onPress?, style?: 'default' | 'destructive' }` + „anuluj", animacja wejścia karty (Reanimated, `SlideInDown`), przyciski przez `PressableScale`; weryfikacja: test komponentu — renderuje tytuł/przyciski, onPress działa, anuluj zamyka bez akcji, destruktywny w kolorze `danger`.
- [x] 3.2 Podmienić `Alert.alert` na `ThemedAlert` w: `openExerciseMenu` i `handleDiscard` (`app/(tabs)/workout.tsx`), `handleDelete` (`app/history.tsx`); weryfikacja: istniejące testy ekranów przechodzą (mock/interakcje z przyciskami alertu).

## 4. UI zdjęcia

- [x] 4.1 Arkusz zakończenia (`app/(tabs)/workout.tsx`): przycisk „Dodaj zdjęcie" → menu `ThemedAlert` (aparat / galeria / usuń), `expo-image-picker` z `allowsEditing` i `quality: 0.8`, kopiowanie pliku do trwałego katalogu (expo-file-system), zapis `photoUrl` w `confirmFinish`, czyszczenie w `resetWorkout`, odtworzenie przy edycji sesji; weryfikacja: test ekranu — wybór zdjęcia (mock pickera) ląduje w zapisanej sesji, reset czyści.
- [x] 4.2 Historia (`app/history.tsx`): pager — poziomy ScrollView (`snapToInterval` = szerokość karty) ze stronami `[zdjęcie?] + [rozpiska]`, kropki aktualizowane `onScroll`; bez zdjęcia sama rozpiska (bez pagera); weryfikacja: test ekranu — sesja ze zdjęciem: zdjęcie widoczne, rozpiska po „przesunięciu" (mock scroll), bez zdjęcia: rozpiska od razu.
- [x] 4.3 Klucze i18n: `finishNoteLabel` → „Opis" / „Description"; nowe: `workout.addPhoto`, `workout.changePhoto`, `workout.removePhoto`, `workout.takePhoto`, `workout.chooseFromGallery`, `workout.photoPermissionDenied`; weryfikacja: `lib/__tests__/i18n.test.ts`.

## 5. Migracja na produkcję

- [x] 5.1 `npx supabase db push --dry-run --remote` (tylko podgląd), po OK użytkownika: push + `npx supabase migration list --remote`. (dry-run pokazany, push wypchnięty ręcznie przez użytkownika 2026-12-17; potwierdzenie listy zablokował auto mode)

## 6. Weryfikacja całości

- [x] 6.1 `npx jest`, `npm run lint`, `npx tsc --noEmit` — wszystkie bez błędów; ręcznie: uprawnienia aparatu/galerii na iOS i Androidzie, animacje alertu, zdjęcie w Historii offline i po pullu z drugiego urządzenia.