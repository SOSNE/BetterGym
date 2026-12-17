# Design

## Context

Zob. `proposal.md` — Why. Istnieją: `WorkoutSession.note` z syncem (zmiana `workout-session-note`), publiczny bucket `exercise-images` (obrazy ćwiczeń, kopiowane SQL-em), pattern `IMAGE_BASE` w `lib/exercises/exerciseLibrary.ts`.

## Goals / Non-Goals

- **Goals:** jedno zdjęcie na sesję (aparat/galeria, kadrowanie); lokalny zapis trwały; upload do publicznego bucketa + `photo_path` w bazie; pager w Historii: zdjęcie → rozpiska; rename etykiety opisu na „Opis"; własny komponent alertu (modal w motywie z animacjami) zastępujący systemowe `Alert.alert`.
- **Non-Goals:** wiele zdjęć/karuzela, miniatury/filmy, eksport, zdjęcia w podglądzie na Pulpicie, custom captions na zdjęciu, przełącznik „profil prywatny" (osobna zmiana — zdjęcia są publiczne od razu).

## Decisions

1. **Zależności:** `expo-image-picker` (aparat + galeria, uprawnienia systemowe, `allowsEditing` do kadrowania, `quality: 0.8`) i `expo-file-system` (kopiowanie z cache do katalogu trwałego + odczyt bajtów do uploadu). To jedyne sensowne, oficjalne moduły — nie dodajemy nic ponadto.
2. **Model:** `WorkoutSession.photoUrl?: string` — lokalnie `file://` URI pliku; po pullu podpisany URL `https`. W bazie `workouts.photo_path text` (nullable) = deterministyczna ścieżka Storage `'<user_id>/<session_id>.jpg'` — bez dodatkowych tabel i bez przechowywania pełnych URL-i.
   - Alternatywa odrzucona: kolumna z pełnym URL-em — URL-e podpisane wygasają, nie można ich trzymać w bazie.
3. **Bucket:** `workout-photos` **publiczny** (decyzja użytkownika: zdjęcie może widzieć każdy, „profil prywatny" przyjdzie jako osobna zmiana w profilu), tworzony w migracji SQL (wzorem `exercise-images`). Polityki Storage RLS: `insert`/`update`/`delete` tylko dla właściciela (`owner = auth.uid()`); publiczny odczyt nie wymaga polityki.
   - Alternatywa odrzucona: bucket prywatny + podpisane URL-e — wygasają, więcej zapytań; użytkownik wprost chce publicznych zdjęć.
4. **Upload w push:** jeśli `photoUrl` zaczyna się od `file://`, przeczytać bajty pliku (expo-file-system) i `storage.from('workout-photos').upload(path, bytes, { contentType: 'image/jpeg', upsert: true })`; `photo_path` w upsert `workouts` zawsze (null gdy brak zdjęcia). **Delete:** gdy sesja nie ma już zdjęcia, `remove()` po ścieżce zapisanej w bazie — pull nie może wskrzesić starego pliku.
5. **Pull:** wiersz z `photo_path` → `storage.from('workout-photos').getPublicUrl(path).data.publicUrl` do `photoUrl` — bez zapytania sieciowego i bez wygasania.
6. **Pager w Historii:** poziomy `ScrollView` z `snapToInterval` równym szerokości karty + `onScroll` do śledzenia strony + kropki („● ○") jak w Instagramie. Bez `pagingEnabled` (jego wsparcie Androida jest niewiarygodne) i bez `react-native-pager-view` — zero nowych zależności. Strony: `[zdjęcie?] + [rozpiska]`; bez zdjęcia karta renderuje rozpiskę bezpośrednio.
7. **Walidacja:** `sanitizeSession` zachowuje `photoUrl` tylko gdy niepusty string (lokalny `file://` lub `https`). Limit 500 znaków jak note — URI-i się mieszczą.
8. **Alert:** nowy `components/ThemedAlert.tsx` — modal (`transparent`, `animationType="fade"`) z przyciemnianym tłem, karta w `colors.card` (radius 14, border `colors.border` — jak reszta kart), tytuł (`defaultSemiBold`), opcjonalny opis, lista przycisków (`{ label, onPress?, style?: 'default' | 'destructive' }`, plus „anuluj" zamykające bez skutku). Animacja wejścia karty przez Reanimated (`SlideInDown`/`FadeInDown` na `Animated.View` — Reanimated już w zależnościach), przyciski przez istniejący `PressableScale`. API: `ThemedAlert.show(config)` lub deklaratywny komponent ze stanem — deklaratywny komponent + prosty hook `useThemedAlert()` w miejscach użycia (Deterministycznie testowalne w testach ekranów: onPress przycisków). Podmiana: `openExerciseMenu` i `handleDiscard` w `workout.tsx`, `handleDelete` w `history.tsx`, wybór źródła zdjęcia w arkuszu zakończenia.
9. **Etykieta:** `workout.finishNoteLabel` → PL „Opis", EN „Description". Pozostałe klucze dot. zdjęcia: `workout.addPhoto`, `workout.changePhoto`, `workout.removePhoto`, `workout.takePhoto`, `workout.chooseFromGallery`, `workout.photoPermissionDenied`.

## Risks / Trade-offs

- [Zdjęcia publiczne — każdy z URL-em widzi] → świadoma decyzja użytkownika; przełącznik „profil prywatny" przyjdzie osobną zmianą i wtedy podporządkuje widoczność zdjęć; ścieżki niezgadywalne (`<uuid user>/<uuid sesja>.jpg`).
- [Upload dużych plików z aparatu] → `quality: 0.8` przy pickerze i kadrowanie (`allowsEditing`) ograniczają rozmiar; nie robiśmy własnej kompresji.
- [Stare sesje bez `photo_path`] → kolumna nullable, brak zdjęcia = brak strony w pagerze; stare wersje aplikacji ignorują kolumnę.
- [Kasowanie pliku lokalnego przy usuwaniu sesji] → nie robimy teraz (pliki trzymają kilka KB–MB w documentDirectory); shortcut: sprzątać przy odinstalowaniu i tak nie trzeba, ręczne czyszczenie — gdy Storage w pełni podłączy zdjęcia drugiego urządzenia.

## Migration Plan

Migracja `0005_workout_photo.sql`: `alter table public.workouts add column if not exists photo_path text;` + `insert into storage.buckets (id, name, public) values ('workout-photos', 'workout-photos', true) ... on conflict do nothing` + polityki zapisu `storage.objects` dla `bucket_id = 'workout-photos' and owner = auth.uid()` (`insert`/`update`/`delete`; publiczny odczyt nie wymaga polityki). Addytywna; rollback zbędny. Stare aplikacje nie znają kolumny — działają.

## Open Questions

(brak)