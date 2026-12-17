# Proposal

## Why

Po zakończeniu Etapu 1 (`foundation-theme-i18n`) aplikacja BetterGym ma gotowe fundamenty motywu, i18n PL/EN, nawigacji i warstwy offline-first, ale zakładka Trening (`app/(tabs)/workout.tsx`) oraz Pulpit (`app/(tabs)/index.tsx`) prezentują jedynie ekrany zastępcze. Etap 2 wprowadza rdzeń domenowy aplikacji: rejestrowanie treningów (ćwiczenia, serie, powtórzenia, czasy przerw, partie ciała z wizualnym wskaźnikiem) oraz system jednostek ciężaru oparty na kanonicznych kilogramach (`kg`) z obsługą `lbs` i własnych jednostek referencyjnych (np. banan, samochód).

## What Changes

- Wprowadzenie lokalnego modelu i magazynu sesji treningowych oraz własnych definicji ćwiczeń/jednostek w trybie offline-first (z kolejkowaniem do przyszłej synchronizacji z Supabase oraz bazowym schematem tabel i politykami RLS).
- Przebudowa zakładki Trening (`app/(tabs)/workout.tsx`) na aktywny rejestrator sesji treningowej dla platform iOS i Android (z wyłączeniem Web): dodawanie ćwiczeń, serii (ciężar, powtórzenia, ukończenie serii), domyślnego czasu przerwy oraz automatyczny wykres radarowy trenowanych partii mięśniowych wyliczany z dodanych ćwiczeń.
- Dodanie czystego modułu konwersji ciężaru z kanonicznym zapisem w `kg`, obsługą `kg`, `lbs` oraz konfigurowalnych przez użytkownika jednostek referencyjnych definiowanych średnią masą w `kg` (np. `1 banan = 0.12 kg`, `1 samochód = 1400 kg`), wraz z widokiem przelicznika/objętości w wybranej jednostce.
- Rozszerzenie Pulpitu (`app/(tabs)/index.tsx`) o podgląd ostatnich zapisanych sesji treningowych z lokalnego magazynu (w wybranej jednostce ciężaru i z oznaczeniem partii ciała) oraz rozbudowa Ustawień (`app/(tabs)/settings.tsx`) o wybór domyślnej jednostki wyświetlania i zarządzanie własnymi jednostkami referencyjnymi.
- Zasady prywatności i synchronizacji: lokalnie zapisane treningi pozostają prywatne dla właściciela (`visibility: 'private'` domyślnie); w przygotowanym schemacie Supabase RLS wyłącznie właściciel (`auth.uid() = user_id`) może tworzyć, odczytywać i modyfikować swoje sesje przed wdrożeniem widoczności dla znajomych w Etapie 4.

## Capabilities

### New Capabilities
- `workout-logging`: Tworzenie, edycja i trwały zapis offline-first sesji treningowych (ćwiczenia, serie, powtórzenia, czas przerwy, trenowane partie ciała) wraz z wizualnym wskazaniem aktywnych partii mięśniowych i podglądem ostatnich sesji na Pulpicie.
- `weight-units`: Kanoniczne przechowywanie masy w kilogramach (`kg`), przeliczanie między `kg`, `lbs` i własnymi jednostkami referencyjnymi (definiowanymi przez średnią masę w `kg`) oraz wyświetlanie ciężaru serii i łącznej objętości w wybranej jednostce.

### Modified Capabilities
<!-- Brak zmian w wymaganiach istniejących specyfikacji z Etapu 1. -->

## Impact

- **Ekrany aplikacji:** `app/(tabs)/workout.tsx`, `app/(tabs)/index.tsx`, `app/(tabs)/settings.tsx` oraz nowe komponenty w `components/` (np. selektor i wizualny wskaźnik partii ciała, edytor serii, zarządzanie jednostkami ciężaru).
- **Logika domenowa i magazyn lokalny:** nowe moduły w `lib/` (np. `lib/units/weightUnits.ts`, `lib/storage/workoutsStorage.ts`, `lib/storage/unitsStorage.ts`) oraz typy w `types/`.
- **Backend / Supabase:** nowa migracja SQL (np. `supabase/migrations/0002_workouts_and_units.sql`) dla tabel sesji treningowych, serii i własnych jednostek referencyjnych z politykami RLS oraz aktualizacja `types/database.ts`.
- **i18n i motyw:** nowe klucze w `locales/pl.json` i `locales/en.json`; wszystkie nowe komponenty korzystają ze stonowanych tokenów z `constants/Colors.ts` i `ThemeContext`.
- **Platformy:** wyłącznie iOS i Android (bez wsparcia Web).
