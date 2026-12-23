# Design

## Context

`app/(tabs)/_layout.tsx` ma pięć `Tabs.Screen`, a `app/_layout.tsx` Stack z `(tabs)` i `+not-found`. Trening już otwiera `/library` przez `router.push`. Motywacja: patrz proposal.md - Why.

## Decisions

1. **Biblioteka i Ustawienia jako trasy główne Stacka (`app/library.tsx`, `app/settings.tsx`).** Natywny Stack daje wsuwanie z prawej i gest powrotu za darmo, a ścieżki `/library` i `/settings` pozostają bez zmian. Alternatywa: `href: null` w `Tabs` - odrzucona, bo ekran zostałby w grupie zakładek i przejmował jej animację zaniku zamiast wsuwania.
2. **Natywny nagłówek z samą strzałką powrotu.** Ekrany mają własne tytuły, więc `headerTitle` jest pusty, a nagłówek przejmuje górne wcięcie; `SafeAreaView` na tych ekranach przestaje dodawać górny margines (`edges={[]}`).
3. **Zakładki z `animation: 'fade'`.** Zakładki są równorzędne, więc bez przesuwania; krótki zanik tylko łagodzi zmianę. Alternatywa: przesuwanie poziome - odrzucona, sugeruje hierarchię.
4. **Ustawienia w Profilu przez ikonę zębatki** w karcie nagłówka (`PressableScale`, cel dotyku co najmniej 44 pt).

## Risks / Trade-offs

- [Użytkownik traci szybki dostęp do Ustawień z paska] → ikona w Profilu, jedno dotknięcie więcej.
- [Pasek zakładek znika na Bibliotece i Ustawieniach] → akceptowane, to ekrany podrzędne z powrotem.
- [Testy importują ekrany ze starej ścieżki] → aktualizacja importów w ramach zadania.

## Migration Plan

Brak migracji danych. Wycofanie: przywrócenie plików i dwóch `Tabs.Screen`.
