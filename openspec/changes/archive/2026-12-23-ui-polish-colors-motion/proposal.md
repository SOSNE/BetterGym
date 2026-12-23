# Proposal

## Why

Ciemny motyw wygląda brudno: tło `#181A1B` jest ciepło-szare, karty niewiele się od niego różnią, a przygaszony akcent nie daje wyraźnego punktu odniesienia. Wymóg „stonowanych (niskonasyconych) akcentów” w `theme-customization` blokuje wyraźniejszą, nowoczesną paletę w stylu Hevy. Interfejs nie ma też spójnych reguł ruchu: przyciski nie reagują na dotyk, a odhaczenie serii nie daje żadnej odpowiedzi poza zmianą stanu.

## What Changes

- Nowa paleta ciemna w stylu Hevy: prawie czarne, chłodne tło, karty jaśniejsze o jeden stopień, jeden wyraźny nasycony akcent niebieski i wysoki kontrast tekstu.
- Tryb jasny dostaje spójną z nim, lekko ściszoną wersję tego samego akcentu; układ jasnych tokenów bazowych pozostaje.
- Nowy akcent jest domyślny. Obecne presety (`sage`, `slate`, `clay`, `ochre`, `moss`) zostają jako wybieralne warianty.
- **BREAKING**: wymóg stonowanych, niskonasyconych akcentów zostaje zastąpiony wymogiem czytelnego kontrastu i spójnej palety. Test nasycenia w `constants/__tests__/` przestaje wymuszać niskie nasycenie.
- Reguły ruchu: zakładki przełączają się bez animacji, przyciski i wiersze dają natychmiastową odpowiedź na dotyk (skala `0.97`, 100–150 ms), odhaczenie serii daje lekki haptic, a wejścia i wyjścia elementów używają animacji układu Reanimated.
- Wszystkie animacje respektują systemowe ograniczenie ruchu (reduced motion).
- Platformy: iOS i Android (z wyłączeniem Web). Zmiana jest czysto wizualna: brak zmian danych, Supabase i zasad widoczności; preferencje motywu nadal zapisują się lokalnie (offline-first).

## Capabilities

### New Capabilities
- `ui-motion`: Reguły ruchu interfejsu: brak animacji przełączania zakładek, odpowiedź na dotyk, haptyka i obsługa ograniczenia ruchu.

### Modified Capabilities
- `theme-customization`: Wymóg stonowanych akcentów zmienia się na wymóg czytelnego kontrastu i spójnej palety; zmienia się domyślny akcent i paleta ciemna.

## Impact

- Kod: `constants/Colors.ts` (tokeny bazowe i akcenty), `types/preferences.ts` (nowy `AccentId` i domyślny akcent), `contexts/ThemeContext.tsx`, `app/(tabs)/_layout.tsx`, `app/(tabs)/workout.tsx` (przyciski, checkbox serii), nowy wspólny komponent `Pressable` z odpowiedzią na dotyk.
- Testy: `constants/__tests__/` (reguła nasycenia), `contexts/__tests__/`.
- Zależności: bez nowych, `react-native-reanimated`, `react-native-gesture-handler` i `expo-haptics` są już zainstalowane.
- Konfiguracja: `openspec/config.yaml` (`context` i `rules` wymagają dziś „strictly muted” palety) wymaga osobnej aktualizacji po zatwierdzeniu zmiany.
