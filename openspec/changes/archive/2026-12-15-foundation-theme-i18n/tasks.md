# Tasks

## 1. Zależności i konfiguracja środowiska mobilnego

- [x] 1.1 Zainstalować wymagane pakiety Expo/React Native (`@react-native-async-storage/async-storage`, `expo-secure-store`, `expo-localization`, `i18next`, `react-i18next`, `@supabase/supabase-js`) przez `npx expo install` / `npm install` i zweryfikować spójność `package.json` oraz uruchomienie `npx jest --watchAll=false`.
- [x] 1.2 Dodać szablon zmiennych środowiskowych `.env.example` dla `EXPO_PUBLIC_SUPABASE_URL` i `EXPO_PUBLIC_SUPABASE_ANON_KEY` (bez sekretów w repozytorium) oraz zweryfikować `.gitignore`, aby `.env` nie było śledzone przez Git.

## 2. Lokalna warstwa offline-first i klient Supabase

- [x] 2.1 Zaimplementować moduł trwałego zapisu preferencji w `lib/storage/preferencesStorage.ts` (klucz `bettergym:preferences:v1` w `AsyncStorage`, walidacja/fallback do wartości domyślnych) oraz napisać testy jednostkowe w `lib/storage/__tests__/preferencesStorage.test.ts` weryfikujące odczyt, zapis i obsługę uszkodzonych danych przez `npx jest`.
- [x] 2.2 Zaimplementować mobilny adapter `SecureStore` oraz bezpieczną inicjalizację klienta Supabase w `lib/supabase.ts` (`detectSessionInUrl: false`, obsługa braku zmiennych `.env` i stanu offline) wraz z testami jednostkowymi w `lib/__tests__/supabase.test.ts` uruchamianymi przez `npx jest`.
- [x] 2.3 Utworzyć bazową migrację SQL dla tabeli `profiles` i polityk RLS w `supabase/migrations/0001_profiles.sql` (zgodnie z `design.md`) i zweryfikować poprawność składni SQL oraz zgodność kolumn z typami TypeScript w `types/database.ts` przez `npx tsc --noEmit`.

## 3. Stonowany system motywów i kontrola kontrastu

- [x] 3.1 Przebudować `constants/Colors.ts`, definiując neutralne stonowane palety `light` i `dark` oraz predefiniowane stonowane akcenty (`sage`, `slate`, `clay`, `ochre`, `moss` z tokenami `primary`, `primaryMuted`, `onPrimary`) i dodać test jednostkowy w `constants/__tests__/Colors.test.ts` weryfikujący kompletność kluczy i kontrast WCAG AA (`>= 4.5:1`) przez `npx jest`.
- [x] 3.2 Utworzyć `ThemeContext` (`contexts/ThemeContext.tsx`) zarządzający trybem (`system` | `light` | `dark`) i wybranym akcentem z trwałą synchronizacją do `preferencesStorage`, a następnie zaktualizować `hooks/useThemeColor.ts`, `components/ThemedText.tsx` i `components/ThemedView.tsx` oraz zweryfikować istniejące i nowe testy komponentów (`components/__tests__/ThemedText-test.tsx`, `contexts/__tests__/ThemeContext.test.tsx`) przez `npx jest`.

## 4. Internacjonalizacja (i18n PL/EN)

- [x] 4.1 Utworzyć słowniki `locales/pl.json` i `locales/en.json` oraz inicjalizację i18n (`lib/i18n.ts`) z wykrywaniem języka urządzenia przez `expo-localization`, fallbackiem na `en` i trwałym zapisem wybranego języka w `preferencesStorage`; dodać testy w `lib/__tests__/i18n.test.ts` sprawdzające zgodność kluczy PL/EN i przełączanie języka przez `npx jest`.

## 5. Nawigacja mobilna Expo Router i ekrany Etapu 1

- [x] 5.1 Zaktualizować `app/_layout.tsx` (wstrzymanie `SplashScreen` do wczytania fontów, motywu i i18n, spięcie `ThemeProvider` z `ThemeContext`) oraz zaktualizować `app/(tabs)/_layout.tsx` do pięciu zlokalizowanych zakładek (`index`, `workout`, `progress`, `friends`, `settings`) z kolorem aktywnym z wybranego akcentu i obsługą `SafeArea`.
- [x] 5.2 Zrefaktoryzować `app/(tabs)/index.tsx` oraz `app/+not-found.tsx`, usuwając wszystkie zakodowane angielskie napisy prototypowe na rzecz kluczy i18n i stonowanych tokenów motywu, a następnie dodać ekrany startowe `app/(tabs)/workout.tsx`, `app/(tabs)/progress.tsx` i `app/(tabs)/friends.tsx` i zweryfikować renderowanie w testach komponentowych (`npx jest`).
- [x] 5.3 Zrefaktoryzować `app/(tabs)/settings.tsx` (usunięcie prototypowego `#ff0000`), wdrażając przełącznik trybu motywu, selektor stonowanego koloru akcentu, przełącznik języka PL/EN oraz czytelny wskaźnik stanu konfiguracji/offline backendu, i zweryfikować zmianę motywu oraz języka w testach komponentu przez `npx jest`.

## 6. Weryfikacja końcowa Etapu 1

- [x] 6.1 Uruchomić pełny zestaw weryfikacji statycznej i testów: `npx tsc --noEmit`, `npm run lint` oraz `npx jest --watchAll=false` i potwierdzić brak błędów.
- [ ] 6.2 Zweryfikować ręcznie na emulatorze/urządzeniu iOS i Android zachowanie `SafeArea`, brak migotania motywu przy starcie, przełączanie języka PL/EN, zmianę akcentów kolorystycznych oraz trwałość zapisu po restarcie w trybie samolotowym.
