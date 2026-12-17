# Design

## Context

Motywy mieszkają w `constants/Colors.ts` (`BaseColors`, `AccentPresets`, `getThemeColors`), a wybór akcentu i trybu w `contexts/ThemeContext.tsx` z domyślnym akcentem `sage` (`types/preferences.ts`, `ACCENT_IDS`). `constants/__tests__/Colors.test.ts` wymusza kontrast WCAG i nasycenie akcentu `<= 0.45`. Nawigacja używa `Tabs` z Expo Router, a `app/(tabs)/workout.tsx` ma trzy modale z `animationType="slide"`. Reanimated 4.7.1, gesture-handler i `expo-haptics` są już zainstalowane. Motywacja: patrz proposal.md - Why.

## Goals / Non-Goals

**Goals**
- Ciemna paleta w stylu Hevy z jednym wyraźnym akcentem, bez zmiany struktury tokenów.
- Jeden wspólny komponent dotyku, z którego korzystają przyciski i checkbox serii.
- Ruch oparty na regułach z umiejętności `expo-animation`: tylko `transform` i `opacity`, na wątku UI.

**Non-Goals**
- Zmiana układu ekranów, przebudowa nawigacji na `NativeTabs`, animacje gestów (przeciągnij, aby usunąć) i przejścia ekranów inne niż domyślne natywne.
- Nowe presety poza jednym nowym akcentem niebieskim; zmiana trybu jasnego poza akcentem.

## Decisions

1. **Nowy akcent `azure` jako domyślny, stare presety zostają.** Dodajemy `azure` do `AccentId` i `ACCENT_IDS`, a `ThemeContext` i `getThemeColors` używają go jako domyślnego. Alternatywa: zmienić wartości `sage` - odrzucona, bo zmieniłaby wygląd użytkownikom, którzy ten preset wybrali.
2. **Paleta ciemna przez wymianę tokenów w `BaseColors.dark`.** Tło prawie czarne z chłodnym odcieniem, `card` o jeden stopień jaśniejszy, `border` subtelny, `text` niemal biały. Dokładne wartości hex wybieramy w implementacji i weryfikujemy testem kontrastu (tekst/tło co najmniej 7:1, tekst drugorzędny co najmniej 4.5:1). Alternatywa: osobny wymiar „styl” obok jasny/ciemny - odrzucona jako zbędna złożoność.
3. **Test nasycenia zostaje, ale tylko dla presetów oznaczonych jako stonowane.** `azure` jest wyłączony z limitu `0.45`; wszystkie presety dalej muszą spełniać kontrasty (4.5:1 tekst na akcencie, 3:1 akcent na tle). Alternatywa: usunąć test całkiem - odrzucona, bo traci ochronę przed nieczytelnymi akcentami.
4. **Dotyk przez przejście CSS Reanimated, nie przez współdzielone wartości.** Komponent `PressableScale` (`components/PressableScale.tsx`) używa `Pressable` i stylu z `transitionProperty: 'transform'`, skala `0.97` w 120 ms z krzywą `cubicBezier(0.23, 1, 0.32, 1)`. Stan dwustanowy nie potrzebuje `useSharedValue`. Wiersze listy na całą szerokość używają wariantu z podświetleniem tła. Alternatywa: `useSharedValue` + `Gesture` - odrzucona jako przesada dla dwóch stanów.
5. **Haptyka tylko przy odhaczeniu serii.** `Haptics.impactAsync(ImpactFeedbackStyle.Light)` w handlerze checkboxa w `workout.tsx`, w tej samej klatce co zmiana stanu, bez haptyki przy cofnięciu. Wywołanie jest bezpieczne, gdy haptyka jest niedostępna (stan wizualny stoi sam).
6. **Zakładki bez animacji.** `Tabs` dostaje `animation: 'none'` w `screenOptions`; nie robimy przesuwania. Modale z `animationType="slide"` zostają, bo to standardowa animacja okazjonalnych elementów.
7. **Ograniczenie ruchu przez `useReducedMotion` z Reanimated.** `PressableScale` przy włączonym ograniczeniu pomija skalę i zmienia tylko `opacity`; ta sama zasada dotyczy animacji wejścia (`entering`) - przy ograniczeniu tylko `FadeIn`.

## Risks / Trade-offs

- [Nasycony akcent może być niewygodny w trybie jasnym] → w jasnym trybie wersja ściszona (ciemniejszy niebieski), weryfikowana testem kontrastu.
- [Sprzeczność z `openspec/config.yaml` („strictly muted”)] → aktualizacja `context` i `rules` jako osobny krok po zatwierdzeniu; do tego czasu `apply.guidance` mówi implementującemu coś odwrotnego.
- [Ocena „płynności” z kodu jest niemożliwa] → zadanie ręcznej weryfikacji na urządzeniu w buildzie release, w tym przy włączonym ograniczeniu ruchu.
- [Użytkownicy z zapisanym `sage` nie zobaczą nowej palety akcentu] → akceptowalne; paleta bazowa ciemna zmienia się dla wszystkich.

## Migration Plan

Brak migracji danych: zapisane preferencje (`accentId`) pozostają ważne, bo wszystkie dotychczasowe identyfikatory zostają. Nowy `azure` jest domyślny tylko dla nowych instalacji i dla użytkowników bez zapisanego akcentu. Wycofanie: przywrócenie wartości tokenów i domyślnego akcentu `sage`.

## Open Questions

- Dokładne wartości hex ciemnej palety i akcentu `azure` (do dobrania na urządzeniu, w granicach kontrastów ze specyfikacji).
