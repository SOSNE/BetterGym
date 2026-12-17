# Tasks

## 1. Typy domenowe, konwersja jednostek i magazyn lokalny (offline-first)

- [x] 1.1 Zdefiniować typy domenowe sesji treningowych, partii mięśniowych (`BodyPartId`), serii oraz jednostek ciężaru w `types/workout.ts` i zweryfikować kompilację przez `npx tsc --noEmit`.
- [x] 1.2 Zaimplementować czystą logikę konwersji i formatowania ciężarów (`kg`, `lbs`, presety i własne jednostki referencyjne o masie w `kg`, kalkulator objętości sesji) w `lib/units/weightUnits.ts` oraz napisać testy jednostkowe w `lib/units/__tests__/weightUnits.test.ts` weryfikujące przeliczanie i walidację przez `npx jest`.
- [x] 1.3 Zaimplementować lokalny magazyn jednostek ciężaru w `lib/storage/unitsStorage.ts` (`bettergym:weight_units:v1`) i sesji treningowych w `lib/storage/workoutsStorage.ts` (`bettergym:workouts:v1`) z bezpiecznym fallbackiem dla uszkodzonych danych oraz testami jednostkowymi w `lib/storage/__tests__/workoutsStorage.test.ts` uruchamianymi przez `npx jest`.

## 2. Schemat Supabase i typy bazy danych

- [x] 2.1 Utworzyć migrację `supabase/migrations/0002_workouts_and_units.sql` dla tabel `custom_weight_units`, `workouts`, `workout_exercises` i `workout_sets` wraz z politykami RLS (`auth.uid() = user_id` i domyślną prywatnością `'private'`) oraz zaktualizować `types/database.ts`, weryfikując poprawność przez `npx tsc --noEmit`.

## 3. Tłumaczenia i komponenty UI dla partii ciała i jednostek

- [x] 3.1 Dodać brakujące klucze i18n (partie ciała, kreator treningu, walidacje serii, jednostki ciężaru i presety referencyjne) do `locales/pl.json` oraz `locales/en.json` i potwierdzić spójność kluczy w `lib/__tests__/i18n.test.ts` przez `npx jest`.
- [x] 3.2 Utworzyć komponent wizualnego wyboru i podglądu trenowanych partii mięśniowych `components/BodyPartSelector.tsx` wykorzystujący stonowane tokeny z `ThemeContext` (bez jaskrawych barw) oraz napisać test komponentu w `components/__tests__/BodyPartSelector.test.tsx` uruchamiany przez `npx jest`.

## 4. Ekrany Treningu, Pulpitu i Ustawień

- [x] 4.1 Przebudować `app/(tabs)/workout.tsx` na rejestrator sesji treningowej (automatyczny wykres radarowy partii ciała z dodanych ćwiczeń, dodawanie ćwiczeń z czasem przerwy, dodawanie serii z konwersją do kanonicznych `kg`, podgląd objętości w wybranej jednostce i zapis offline-first) oraz dodać testy komponentu w `__tests__/workoutScreen.test.tsx` przez `npx jest`.
- [x] 4.2 Rozbudować `app/(tabs)/index.tsx` o listę ostatnich zapisanych sesji treningowych (z oznaczeniem partii ciała i objętością w wybranej jednostce) oraz `app/(tabs)/settings.tsx` o wybór domyślnej jednostki wyświetlania i formularz dodawania/usuwania własnych jednostek referencyjnych, aktualizując `__tests__/screens.test.tsx` i weryfikując przez `npx jest`.

## 5. Weryfikacja końcowa Etapu 2

- [x] 5.1 Uruchomić pełną weryfikację statyczną i testy (`npx tsc --noEmit`, `npx eslint .`, `npx jest --watchAll=false`) i potwierdzić brak błędów.
- [x] 5.2 Zweryfikować ręcznie na emulatorze/urządzeniu iOS i Android rejestrowanie treningu (okienko **+**, okienko ustawień pod zębatką), aktualizację wykresu radarowego partii przy dodawaniu ćwiczeń w trybie jasnym/ciemnym, przeliczanie jednostek referencyjnych oraz trwałość sesji po restarcie w trybie samolotowym.
