# Design

## Context

Zobacz [proposal.md](./proposal.md) (sekcja *Why* i *What Changes*) po uzasadnienie biznesowe i zakres Etapu 1. Obecna aplikacja opiera się na Expo SDK 52, React Native `0.76.2`, `expo-router` (`~4.0.6`, `typedRoutes: true`) i `constants/Colors.ts`, ale zawiera wyłącznie szkielet `Home` (`app/(tabs)/index.tsx`) i prototypowy `Settings` (`app/(tabs)/settings.tsx`). Cały projekt docelowo działa wyłącznie na iOS i Androidzie w modelu offline-first z backendem Supabase.

## Goals / Non-Goals

**Goals:**
- Ustanowić scentralizowany system stonowanych motywów (`constants/Colors.ts` + kontekst motywu) z bezpiecznym kontrastem w trybach `light` i `dark` oraz wyborem predefiniowanego akcentu.
- Wdrożyć warstwę i18n (`pl` / `en`) opartą o klucze tłumaczeń i automatyczne wykrywanie języka urządzenia.
- Rozbudować nawigację `app/(tabs)/` pod pięć głównych obszarów aplikacji bez łamania `typedRoutes`.
- Przygotować lokalną warstwę trwałego zapisu (offline-first) oraz mobilnego klienta Supabase wraz z docelowym modelem tabeli preferencji/profilu i zasadami RLS.

**Non-Goals:**
- Implementacja ekranów logowania/rejestracji Supabase Auth UI, kreatora treningów, konwertera jednostek ciężaru (w tym własnych jednostek referencyjnych), timerów powiadomień ani feedu społecznościowego — te obszary należą do kolejnych etapów OpenSpec.
- Wsparcie i testowanie dla platformy Web (`app/+html.tsx`, `hooks/useColorScheme.web.ts` pozostają nieaktywnym dziedzictwem szablonu).

## Decisions

### 1. System stonowanych motywów i tokenów w `constants/Colors.ts`
- **Decyzja:** Rozdzielenie palety na bazowe tokeny powierzchni/tekstu dla trybu `light` i `dark` (neutralne szarości/grafit o niskiej saturacji, np. tło jasne `#F4F4F2` / karta `#E9E9E5` / tekst `#1C1E1F`, tło ciemne `#1A1B1C` / karta `#252728` / tekst `#E3E5E6`) oraz słownik predefiniowanych, stonowanych akcentów (`sage` `#4A7C6F`, `slate` `#536B82`, `clay` `#8E6352`, `ochre` `#8C734B`, `moss` `#5E7352`).
- **Kontrast:** Każdy wariant akcentu definiuje parę `{ primary, primaryMuted, onPrimary }` osobno dla `light` i `dark`, tak aby tekst na przyciskach i aktywnych elementach (`onPrimary`) utrzymywał kontrast co najmniej na poziomie WCAG AA (`>= 4.5:1`).
- **Wpływ na API wewnętrzne:** `useThemeColor` i komponenty `ThemedText`, `ThemedView` zostają rozszerzone o odczyt aktywnego trybu i wybranego akcentu z kontekstu motywu (`ThemeContext`) zamiast bezpośredniego polegania wyłącznie na systemowym `useColorScheme` z React Native. Prototypowe `#ff0000` w `app/(tabs)/settings.tsx` zostaje usunięte.
- **Alternatywa odrzucona:** Dowolny `color picker` RGB/HEX — odrzucony na rzecz kuratorowanych stonowanych presetów, ponieważ pełna dowolność łatwo psuje spójność wizualną i kontrast.

### 2. Warstwa i18n (PL/EN)
- **Decyzja:** Zastosowanie `i18next` + `react-i18next` z detekcją startową przez `expo-localization` (`getLocales()`), ograniczoną do `pl` i `en` (z `en` jako `fallbackLng`).
- **Organizacja:** Pliki słowników `locales/pl.json` oraz `locales/en.json` pogrupowane domenowo (`tabs.*`, `home.*`, `workout.*`, `progress.*`, `friends.*`, `settings.*`, `common.*`, `errors.*`). Wszystkie zakodowane napisy z `app/(tabs)/index.tsx`, `app/(tabs)/_layout.tsx`, `app/(tabs)/settings.tsx` i `app/+not-found.tsx` przechodzą na `useTranslation()`.
- **Alternatywa odrzucona:** Własny prosty obiekt słownika w React Context — odrzucony, bo `i18next` zapewnia gotową obsługę pluralizacji (istotnej później dla powtórzeń, serii i własnych jednostek typu „banan / banany / bananów”) oraz bezpieczny fallback.

### 3. Routing Expo Router (`app/`)
- **Decyzja:** Rozszerzenie `app/(tabs)/_layout.tsx` do pięciu zakładek z typowanymi trasami:
  - `index` (Pulpit — skrócony podgląd ostatnich sesji i aktywności znajomych, bez hardkodowanych tekstów),
  - `workout` (Trening — ekran startowy/szkielet pod Etap 2),
  - `progress` (Postępy — ekran startowy/szkielet pod Etap 3),
  - `friends` (Znajomi — ekran startowy/szkielet pod Etap 4),
  - `settings` (Ustawienia — aktywna obsługa wyboru trybu motywu, stonowanego akcentu, języka PL/EN oraz diagnostyki statusu połączenia/offline).
- **SafeArea:** Każdy ekran zakładkowy korzysta z `react-native-safe-area-context` (`SafeAreaView` lub `useSafeAreaInsets`), aby uniknąć kolizji z wcięciem ekranu i dolnym paskiem gestów na iOS/Androidzie.

### 4. Lokalny model danych (offline-first) i fundamenty Supabase + RLS
- **Lokalny magazyn:**
  - `AsyncStorage` (`@react-native-async-storage/async-storage`) przechowuje lokalne preferencje użytkownika pod wersjonowanym kluczem `bettergym:preferences:v1` (`{ themeMode: 'system' | 'light' | 'dark', accentId: AccentId, language: 'pl' | 'en', updatedAt: string }`) oraz przygotowaną przestrzeń pod kolejkę synchronizacji offline (`bettergym:sync_queue:v1`) dla kolejnych etapów.
  - `expo-secure-store` (przez adapter `Storage` dla klienta Supabase) przechowuje wyłącznie wrażliwe tokeny sesji Supabase Auth, unikając limitów rozmiaru `SecureStore` dla większych danych treningowych.
- **Konfiguracja klienta Supabase:**
  - Inicjalizacja w `lib/supabase.ts` na bazie `EXPO_PUBLIC_SUPABASE_URL` i `EXPO_PUBLIC_SUPABASE_ANON_KEY` z wyłączonym `detectSessionInUrl: false` (wymóg React Native) i wpiętym adapterem `SecureStore`.
  - Gdy zmienne środowiskowe nie są ustawione (np. lokalny tryb dev bez backendu) lub urządzenie jest offline, `lib/supabase.ts` udostępnia bezpieczny stan `isConfigured` / tryb zdegradowany bez rzucania wyjątków przy starcie aplikacji.
- **Schemat i reguły RLS po stronie Supabase (fundament pod Etap 1 i kolejne):**
  - Tabela `profiles`: `id (uuid PK -> auth.users.id)`, `username (text unique)`, `display_name (text)`, `preferred_language (text)`, `preferred_theme_mode (text)`, `preferred_accent (text)`, `updated_at (timestamptz)`.
  - Reguły RLS dla `profiles`:
    - `SELECT`: właściciel (`auth.uid() = id`) oraz zaakceptowani znajomi (wprowadzeni w Etapie 4) mogą odczytywać publiczne pola profilu.
    - `INSERT` / `UPDATE`: wyłącznie właściciel (`auth.uid() = id`).
  - W Etapie 1 preferencje działają w pełni lokalnie w `AsyncStorage`, a zapis do `profiles` w Supabase jest gotowy do synchronizacji po dodaniu ekranu logowania w Etapie 4.

## Risks / Trade-offs

- **Brak sieci lub brak zmiennych `.env` Supabase w środowisku deweloperskim** → Klient Supabase używa leniwej/bezpiecznej inicjalizacji i flagi konfiguracyjnej, dzięki czemu aplikacja i testy Jest nie wywołują błędów krytycznych przy braku konfiguracji.
- **Limit rozmiaru pojedynczego wpisu w `expo-secure-store` (~2 KB na Androidzie/iOS)** → W `SecureStore` trzymamy wyłącznie sesję auth (lub chunkowany adapter sesji), a preferencje i dane treningowe zapisujemy w `AsyncStorage` (a w Etapie 2 ewentualnie w `expo-sqlite` dla dużych historii treningowych).
- **Migotanie motywu/języka przy starcie aplikacji (FOUC)** → `SplashScreen.preventAutoHideAsync()` w `app/_layout.tsx` wstrzymuje ukrycie ekranu powitalnego do czasu równoległego załadowania fontów, preferencji motywu i języka z lokalnego magazynu (z bezpiecznym fallbackiem w razie błędu odczytu).

## Migration Plan

- Istniejące pliki prototypowe (`app/(tabs)/index.tsx`, `app/(tabs)/settings.tsx`, `constants/Colors.ts`) zostaną zrefaktoryzowane na miejscu; brak istniejących produkcyjnych danych użytkownika do migracji.
- Klucz lokalnego magazynu otrzymuje sufiks wersji (`:v1`), co ułatwi bezstratną migrację struktury danych w kolejnych etapach.
