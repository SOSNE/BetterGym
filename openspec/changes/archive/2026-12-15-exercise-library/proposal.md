# Proposal

## Why

Rejestrator treningu wymaga ręcznego wpisywania nazwy ćwiczenia, a użytkownik nie ma dostępu do opisów techniki ani pokazu wykonania. Wbudowana biblioteka najpopularniejszych ćwiczeń z krótkim opisem i wideo (pliki lokalne, działające offline) skraca logowanie do jednego dotknięcia i podnosi jakość treningu.

## What Changes

- Nowa zakładka **Biblioteka ćwiczeń** z listą wbudowanych, najpopularniejszych ćwiczeń pogrupowanych według partii mięśniowych (`BodyPartId`), opisem techniki i wideo z pokazem wykonania odtwarzanym z plików lokalnych dołączonych do aplikacji.
- Nowy statyczny moduł danych wbudowanych ćwiczeń (nazwa, opis, partia ciała, wymagany sprzęt, powiązany plik wideo) — bez bazy danych, bez modyfikacji przez użytkownika, dostępny offline.
- Rozszerzenie rejestratora treningu (`app/(tabs)/workout.tsx`) o wybór ćwiczenia z biblioteki, który uzupełnia nazwę, partię ciała i domyślny czas przerwy; ręczne wpisywanie nazwy pozostaje dostępne.
- Nowa zakładka **Profil** w miejsce zakładek Postępy i Znajomi — ekran w wzorcu profilu społecznościowego (na wzór Instagrama): awatar, nazwa wyświetlana, statystyki (liczba treningów, łączna objętość, znajomi) oraz przełącznik sekcji **Postępy** i **Znajomi** (do wdrożenia docelowych funkcji w Etapach 3–4 wyświetlają zlokalizowane ekrany startowe).
- **BREAKING**: zmiana nawigacji — zakładki Postępy i Znajomi znikają z dolnego paska jako niezależne zakładki i stają się sekcjami Profilu (trasa `(tabs)/progress` i `(tabs)/friends` przestaje istnieć).

## Capabilities

### New Capabilities
- `exercise-library`: Wbudowana, offline'owa biblioteka najpopularniejszych ćwiczeń z opisem techniki i lokalnym wideo pokazowym, przeglądana w dedykowanej zakładce, wykorzystywana do szybkiego wyboru ćwiczenia podczas rejestrowania treningu.
- `user-profile`: Zakładka Profil w wzorcu profilu społecznościowego: awatar, edytowalna nazwa wyświetlana, statystyki treningowe z lokalnych danych offline oraz sekcje Postępy i Znajomi.

### Modified Capabilities
- `mobile-navigation`: Skład pięciu głównych obszarów dolnej nawigacji zmienia się na Pulpit, Trening, Biblioteka ćwiczeń, Profil i Ustawienia; Postępy i Znajomi przestają być niezależnymi zakładkami (iOS i Android, bez Web).

## Impact

- **Nawigacja:** `app/(tabs)/_layout.tsx` — nowa zakładka `library` i `profile`, usunięcie zakładek `progress` i `friends`; delta spec `mobile-navigation`.
- **Ekrany:** nowy `app/(tabs)/library.tsx` (lista wg partii ciała + widok szczegółów z opisem i wideo) i nowy `app/(tabs)/profile.tsx` (nagłówek profilu + przełącznik sekcji Postępy/Znajomi); usunięcie `app/(tabs)/progress.tsx` i `app/(tabs)/friends.tsx`; modyfikacja `app/(tabs)/workout.tsx` (selektor ćwiczeń z biblioteki).
- **Dane i typy:** nowy moduł `lib/exercises/exerciseLibrary.ts` + typ `LibraryExercise` w `types/exercise.ts`; nazwa wyświetlana profilu zapisana lokalnie w istniejącym magazynie preferencji (offline-first).
- **Zależności:** nowa zależność `expo-video` (odtwarzanie lokalnych plików MP4) oraz pliki wideo w `assets/videos/`.
- **i18n i motyw:** nowe klucze w `locales/pl.json` i `locales/en.json` (nazwy i opisy ćwiczeń, etykiety zakładki i UI biblioteki); stonowane tokeny z `ThemeContext`.
- **Platformy:** iOS i Android (bez Web); wideo lokalne = pełne wsparcie offline-first, brak synchronizacji sieciowej.
