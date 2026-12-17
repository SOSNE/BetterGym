# Proposal

## Why

Obecny kod BetterGym to minimalny szablon Expo (`app/(tabs)/index.tsx`, `app/(tabs)/settings.tsx`, `constants/Colors.ts`) z zakodowanymi na sztywno angielskimi napisami, prototypowym czerwonym tłem w ekranie ustawień oraz brakiem warstwy lokalnego zapisu i konfiguracji backendu. Etap 1 buduje fundamenty mobilne (iOS i Android) — stonowany, personalizowany system motywów, dwujęzyczność PL/EN, docelową nawigację oraz bazę offline-first z klientem Supabase — aby kolejne etapy (treningi i ciężary, postępy i powiadomienia, społeczność) mogły powstawać na spójnej architekturze.

## What Changes

- Wprowadzenie stonowanego systemu motywów (jasny, ciemny, zgodny z systemem) oraz wyboru predefiniowanego stonowanego koloru akcentu w Ustawieniach wraz z trwałym zapisem preferencji.
- Wprowadzenie warstwy internacjonalizacji (i18n) dla języka polskiego (PL) i angielskiego (EN) oraz zastąpienie wszystkich istniejących zakodowanych napisów prototypowych kluczami tłumaczeń.
- Przebudowa mobilnej nawigacji Expo Router wyłącznie dla platform iOS i Android (z wyłączeniem Web jako celu wdrożeniowego) na strukturę zakładek przygotowaną pod wszystkie moduły aplikacji: Pulpit, Trening, Postępy, Znajomi i Ustawienia.
- Dodanie lokalnego trwałego magazynu danych (offline-first) oraz bazowej konfiguracji klienta Supabase (sesja mobilna i gotowość pod synchronizację oraz polityki RLS w kolejnych etapach), z pełną dostępnością ekranów podstawowych bez dostępu do sieci.
- Usunięcie prototypowych stylów naruszających stonowaną paletę (np. `#ff0000` w `app/(tabs)/settings.tsx`) oraz dostosowanie istniejących komponentów motywowych (`ThemedText`, `ThemedView`, `useThemeColor`).

## Capabilities

### New Capabilities
- `theme-customization`: Stonowane motywy (jasny/ciemny/systemowy) i wybór stonowanego akcentu kolorystycznego z predefiniowanej palety przy zachowaniu czytelnego kontrastu oraz trwałym zapisie preferencji.
- `localization`: Obsługa języków PL i EN (wykrywanie języka urządzenia, ręczna zmiana w Ustawieniach, trwały zapis wyboru, brak hardkodowanych tekstów w UI).
- `mobile-navigation`: Mobilna architektura zakładek i tras Expo Router dla iOS i Android (Pulpit, Trening, Postępy, Znajomi, Ustawienia) z obsługą bezpiecznych obszarów ekranu (`SafeArea`).
- `offline-storage-and-supabase`: Lokalny trwały zapis stanu/preferencji (offline-first) oraz konfiguracja mobilnego klienta Supabase z bezpiecznym przechowywaniem sesji i obsługą braku sieci.

### Modified Capabilities
<!-- Brak istniejących specyfikacji do modyfikacji. -->

## Impact

- **Pliki aplikacji i nawigacji:** `app/_layout.tsx`, `app/(tabs)/_layout.tsx`, `app/(tabs)/index.tsx`, `app/(tabs)/settings.tsx`, `app/+not-found.tsx` oraz nowe ekrany zakładek dla Treningu, Postępów i Znajomych.
- **Motyw i komponenty bazowe:** `constants/Colors.ts`, `hooks/useThemeColor.ts`, `hooks/useColorScheme.ts`, `components/ThemedText.tsx`, `components/ThemedView.tsx`.
- **Nowe moduły i zależności:** warstwa i18n (np. `i18next` / `react-i18next` + `expo-localization`), trwałe przechowywanie lokalne (`@react-native-async-storage/async-storage`, `expo-secure-store` dla tokenów sesji), `@supabase/supabase-js` oraz testy jednostkowe (`jest` / `jest-expo`).
- **Platformy:** zakres obejmuje wyłącznie iOS i Android; konfiguracja i kod specyficzny dla Web pozostaje poza zakresem wsparcia.
