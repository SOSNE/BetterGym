# Design

## Context

`loadWorkoutSessions()` zwraca wszystkie sesje (najnowsze pierwsze), a Pulpit pokazuje pięć. Jednostki przelicza `lib/units/weightUnits`. Natywny Stack z `app/_layout.tsx` obsługuje już ekrany `library` i `settings` (zmiana `three-tab-navigation`). Motywacja: patrz proposal.md - Why.

## Decisions

1. **Ekran jako trasa Stacka `app/history.tsx`**, tak jak Biblioteka i Ustawienia: natywne wsuwanie i gest powrotu, bez miejsca na pasku zakładek. Alternatywa: czwarta zakładka - odrzucona (zostają trzy).
2. **Szczegóły przez rozwijanie karty, bez osobnej trasy.** Jeden stan `expandedId`; mniej kodu niż ekran szczegółów, a dane są już w pamięci.
3. **Tylko odczyt.** Brak usuwania i edycji, bo to osobne decyzje (potwierdzenia, spójność z „Poprzednio”). `deleteWorkoutSession` już istnieje w magazynie na przyszłość.
4. **Serie niewykonane są pomijane**, spójnie z „Poprzednio” i objętością.

## Risks / Trade-offs

- [Długa lista bez wirtualizacji] → `ScrollView` wystarcza dla typowej liczby treningów; przy tysiącach przejść na `FlatList`.
