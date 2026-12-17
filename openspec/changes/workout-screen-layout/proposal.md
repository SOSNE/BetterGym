# Proposal

## Why

Po zmianach `rest-timer` i `workout-history-rpe-notes` ekranowi treningu brakuje reszty układu wzorowanego na Hevy, odłożonej świadomie: zarządzania ćwiczeniami, wizualnej identyfikacji ćwiczenia, ustawienia przerwy dla całego treningu, możliwości zwinięcia trwającego treningu oraz sylwetki zamiast radaru.

## What Changes

- Menu ⋮ przy ćwiczeniu: przesuń w górę, przesuń w dół, usuń (z potwierdzeniem).
- Awatar ćwiczenia: kółko z mini-sylwetką, w której podświetlona jest partia ćwiczenia (bez nowych zasobów graficznych).
- Sylwetka ciała (widok z przodu i z tyłu) zastępuje radar; trenowane partie są podświetlone akcentem, intensywność zależy od liczby ćwiczeń.
- Ikona zegara przy „Zakończ”: ustawia czas przerwy dla wszystkich ćwiczeń w treningu naraz.
- Chevron zwijania: chowa ekran treningu (przejście na Pulpit), a trwający trening pokazuje pasek „Trening w toku” nad dolnymi zakładkami; dotknięcie wraca do treningu.
- **BREAKING**: wykres radarowy znika, jego wymóg w `workout-logging` zostaje zastąpiony sylwetką.
- Platformy: iOS i Android (z wyłączeniem Web). Dane lokalne, brak zmian modelu danych sesji, Supabase ani widoczności.

## Capabilities

### New Capabilities
- `active-workout-bar`: Pasek trwającego treningu i zwijanie ekranu treningu.

### Modified Capabilities
- `workout-logging`: sylwetka zamiast radaru, menu ćwiczenia, awatar ćwiczenia i przerwa dla całego treningu.

## Impact

- Kod: `app/(tabs)/workout.tsx`, nowe `components/BodySilhouette.tsx`, `contexts/ActiveWorkoutContext.tsx`, `components/ActiveWorkoutBar.tsx`, `app/(tabs)/_layout.tsx` (własny pasek zakładek), `app/_layout.tsx`, `locales/*.json`.
- Testy: komponenty i `__tests__/workoutScreen.test.tsx` (test radaru zostaje zastąpiony).
- Zależności: brak nowych (`react-native-svg` już jest).
