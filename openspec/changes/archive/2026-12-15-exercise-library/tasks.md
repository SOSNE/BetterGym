# Tasks

## 1. Dane biblioteki, typy i zależność wideo

- [x] 1.1 Dodać zależność `expo-video` (`npx expo install expo-video`) oraz katalog `assets/videos/` z pierwszym zestawem krótkich plików MP4 pokazowych dla ćwiczeń z listy biblioteki (dostarcza użytkownik; wdrożenie może startować z podzbiorem).
- [x] 1.2 Zdefiniować typ `LibraryExercise` w `types/exercise.ts` (`id`, `nameKey`, `descriptionKey`, `bodyPart: BodyPartId`, `defaultRestSeconds`, `video`) oraz statyczny moduł `lib/exercises/exerciseLibrary.ts` z ok. 24 najpopularniejszymi ćwiczeniami pogrupowanymi wg partii ciała (funkcje: pełna lista, lista wg partii), zweryfikować przez `npx tsc --noEmit`.
- [x] 1.3 Dodać klucze i18n (nazwy i opisy każdego ćwiczenia, etykiety zakładek `tabs.library` i `tabs.profile`, nagłówki partii ciała w bibliotece, UI selektora, profil: edycja nazwy, statystyki, sekcje Postępy/Znajomi) do `locales/pl.json` i `locales/en.json` oraz test spójności kluczy i kompletności wpisów biblioteki w `lib/__tests__/i18n.test.ts` (lub nowym `lib/exercises/__tests__/exerciseLibrary.test.ts`) przez `npx jest`.

## 2. Zakładka Biblioteka ćwiczeń

- [x] 2.1 Dodać zakładkę `library` w `app/(tabs)/_layout.tsx` (ikona `book`/`book-outline`, etykieta i18n `tabs.library`) między Trening a Profilem, aktualizując testy nawigacji w `__tests__/screens.test.tsx` przez `npx jest`.
- [x] 2.2 Utworzyć `app/(tabs)/library.tsx`: lista ćwiczeń pogrupowana wg partii ciała, filtr partii (kafelki w wzorcu `BodyPartSelector`, wybór pojedynczy + „wszystkie"), rozwijana karta szczegółów z opisem i odtwarzanym przez `expo-video` wideo (play/pause, powtórka), w stonowanych tokenach `ThemeContext`, z testem komponentu w `__tests__/libraryScreen.test.tsx` przez `npx jest`.

## 3. Zakładka Profil z sekcjami Postępy i Znajomi

- [x] 3.1 Utworzyć `app/(tabs)/profile.tsx`: nagłówek profilu (awatar z inicjałami nazwy wyświetlanej, edytowalna nazwa zapisywana lokalnie w `lib/storage/preferencesStorage.ts`, statystyki: liczba sesji z `loadWorkoutSessions()` i łączna objętość z `calculateSessionVolumeKg()` przeliczona przez `fromKg()` na wybraną jednostkę) oraz przełącznik segmentowy sekcji Postępy/Znajomi renderujący `StagePlaceholderScreen`, z testem komponentu w `__tests__/profileScreen.test.tsx` przez `npx jest`.
- [x] 3.2 Usunąć `app/(tabs)/progress.tsx` i `app/(tabs)/friends.tsx` oraz ich wpisy `Tabs.Screen` w `app/(tabs)/_layout.tsx` (zastąpione Profilem), dodać zakładkę `profile` (ikona `person`/`person-outline`, `tabs.profile`), zaktualizować `__tests__/screens.test.tsx` i zweryfikować przez `npx jest`.

## 4. Selektor ćwiczeń w rejestratorze treningu

- [x] 4.1 Rozszerzyć `app/(tabs)/workout.tsx` o przycisk „Wybierz z biblioteki" otwierający `Modal` z filtrowaną listą biblioteki; wybór uzupełnia nazwę, partię ciała i domyślny czas przerwy w draft ćwiczenia, zachowując ścieżkę ręcznego wpisywania; zaktualizować `__tests__/workoutScreen.test.tsx` (scenariusz: dodanie ćwiczenia z biblioteki) i zweryfikować przez `npx jest`.

## 5. Weryfikacja końcowa

- [x] 5.1 Uruchomić pełną weryfikację (`npx tsc --noEmit`, `npx eslint .`, `npx jest --watchAll=false`) i potwierdzić brak błędów.
- [x] 5.2 Zweryfikować ręcznie na emulatorze/urządzeniu iOS i Android: przeglądanie biblioteki offline, odtwarzanie wideo w trybie jasnym/ciemnym, wybór ćwiczenia z biblioteki w rejestratorze i poprawne wypełnienie pól, dodanie ćwiczenia ręcznego bez regresu, statystyki i edycja nazwy na Profilu, przełącznik sekcji Postępy/Znajomi.
