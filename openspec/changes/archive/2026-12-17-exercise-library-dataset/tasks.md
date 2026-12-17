# Tasks

## 1. Dane i adapter

- [x] 1.1 Pobrać `dist/exercises.json` do `assets/data/exercises.json` i zdefiniować typ zbioru w `types/exercise.ts` (`FreeExerciseDbEntry`); weryfikacja: test sprawdza, że zbióry wczytują się przez `require()` i mają co najmniej 800 pozycji z wymaganymi polami.
- [x] 1.2 Przebudować `lib/exercises/exerciseLibrary.ts` na adapter: mapowanie `primaryMuscles`→`BodyPartId` (tabela z design.md), `defaultRestSeconds` wg `category`, dopasowanie lokalnych filmików po nazwie pliku, `imageUrls` z publicznego hostingu; weryfikacja: testy jednostkowe mapowania (każda partia, `neck`→core, pominięcie nieprzypisanych) i pełnego katalogu (`npx jest lib/exercises`).
- [x] 1.3 Dodać wyszukiwanie po nazwie w okienku wyboru ćwiczeń i filtrach biblioteki (do 887 pozycji); weryfikacja: test ekranu wpisuje fragment nazwy i sprawdza zawężenie listy.

## 2. UI obrazów

- [x] 2.1 Zainstalować `expo-image` (`npx expo install expo-image`) i pokazać obraz ćwiczenia w `app/library.tsx` (filmik, jeśli ćwiczenie go ma; obraz z placeholderem, jeśli nie), z cache expo-image; weryfikacja: test ekranu sprawdza presence obrazu dla ćwiczenia bez filmu i filmu dla ćwiczenia z nim.
- [x] 2.2 Zaktualizować `locales/pl.json` i `locales/en.json` (usunięte nameKey/descriptionKey 24 wpisów, nowe etykiety wyszukiwania); weryfikacja: `lib/__tests__/i18n.test.ts` przechodzi.

## 3. Weryfikacja

- [x] 3.1 Uruchomić `npx jest`, `npm run lint` i `npx tsc --noEmit`; weryfikacja: wszystkie bez błędów (w tym istniejące testy ekranu treningu i biblioteki po zmianie źródła nazw).
- [x] 3.2 Zweryfikować ręcznie na iOS i Android: katalog offline (tryb samolotowy — lista działa, obrazy placeholder), obrazy z sieci, filmiki dla pasujących ćwiczeń, wyszukiwanie, wybór ćwiczenia do treningu w obu trybach motywu.
