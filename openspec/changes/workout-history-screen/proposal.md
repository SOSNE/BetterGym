# Proposal

## Why

Zapisane treningi widać tylko jako pięć ostatnich kart na Pulpicie, bez szczegółów. Użytkownik nie może sprawdzić, co dokładnie zrobił w danym treningu: jakie ćwiczenia, serie, ciężary, RPE i notatki.

## What Changes

- Nowy ekran „Historia” z listą wszystkich zapisanych treningów (najnowsze na górze): nazwa, data, liczba ćwiczeń i objętość w wybranej jednostce.
- Dotknięcie treningu rozwija jego szczegóły: ćwiczenia z notatkami oraz wykonane serie (ciężar × powtórzenia, RPE).
- Wejście z Pulpitu przyciskiem „Historia” przy ostatnich sesjach; ekran wsuwa się natywnie z prawej z przyciskiem powrotu.
- Platformy: iOS i Android (z wyłączeniem Web). Tylko odczyt danych lokalnych (offline-first); brak zmian modelu, Supabase i widoczności.
- Poza zakresem: usuwanie i edycja zapisanych treningów, filtrowanie, wyszukiwanie.

## Capabilities

### New Capabilities
- `workout-history`: Przeglądanie wszystkich zapisanych treningów ze szczegółami serii.

### Modified Capabilities

## Impact

- Kod: nowy `app/history.tsx`, `app/_layout.tsx` (trasa Stack), `app/(tabs)/index.tsx` (przycisk), `locales/pl.json` i `locales/en.json`.
- Testy: nowy `__tests__/historyScreen.test.tsx`. Zależności: brak.
