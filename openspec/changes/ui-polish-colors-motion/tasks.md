# Tasks

## 1. Paleta i akcent

- [x] 1.1 Dodać `azure` do `AccentId` i `ACCENT_IDS` w `types/preferences.ts`, ustawić go jako domyślny w `contexts/ThemeContext.tsx` i `getThemeColors`; weryfikacja: `npx jest contexts` przechodzi, a nowa instalacja bez zapisanych preferencji dostaje `azure`, zapisany `sage` jest nadal odtwarzany.
- [x] 1.2 Zmienić `BaseColors.dark` (prawie czarne chłodne tło, karta o stopień jaśniejsza, subtelna ramka) oraz dodać preset `azure` dla trybu jasnego i ciemnego w `constants/Colors.ts`; weryfikacja: `npx jest constants` z kontrastami tekst/tło >= 7:1 (tekst podstawowy), >= 4.5:1 (drugorzędny, tekst na akcencie) i >= 3:1 (akcent na tle).
- [x] 1.3 Dostosować `constants/__tests__/Colors.test.ts`: limit nasycenia `<= 0.45` tylko dla presetów stonowanych (bez `azure`), kontrasty dla wszystkich; weryfikacja: `npx jest constants` przechodzi.
- [x] 1.4 Dodać nazwę akcentu `azure` do `locales/pl.json` i `locales/en.json` i wyświetlić go w wyborze akcentu w `app/(tabs)/settings.tsx`; weryfikacja: `lib/__tests__/i18n.test.ts` przechodzi, a akcent da się wybrać i zmienia kolory zakładek i przycisków na urządzeniu.

## 2. Ruch i dotyk

- [x] 2.1 Utworzyć `components/PressableScale.tsx` (skala `0.97`, 120 ms, `cubicBezier(0.23, 1, 0.32, 1)`, wariant z podświetleniem tła dla wierszy, przy `useReducedMotion` tylko zmiana `opacity`) wraz z testem w `components/__tests__/PressableScale.test.tsx`; weryfikacja: `npx jest components` przechodzi.
- [x] 2.2 Użyć `PressableScale` dla przycisków i checkboxa serii w `app/(tabs)/workout.tsx` i w pozostałych głównych ekranach; weryfikacja: `npm run lint` bez błędów, przyciski reagują skalą przy naciśnięciu na urządzeniu.
- [x] 2.3 Dodać `Haptics.impactAsync(ImpactFeedbackStyle.Light)` przy odhaczeniu serii (bez haptyki przy cofnięciu) w `app/(tabs)/workout.tsx`; weryfikacja: test z mockiem `expo-haptics` sprawdza jedno wywołanie przy zaznaczeniu i zero przy odznaczeniu.
- [x] 2.4 Ustawić `animation: 'fade' dla przełączania zakładek w `app/(tabs)/_layout.tsx`; weryfikacja: przełączenie zakładki na urządzeniu to krótki zanik bez przesuwania.
- [x] 2.5 Dodać animacje wejścia nowych elementów (np. nowy wiersz serii) przez `entering` Reanimated z `FadeIn` przy ograniczeniu ruchu, bez `entering` na wierszach wirtualizowanej listy; weryfikacja: `npm run lint` i ręczne sprawdzenie nowego wiersza serii.

## 3. Weryfikacja i konfiguracja

- [x] 3.1 Zaktualizować `context` i `rules` w `openspec/config.yaml` tak, by zamiast „strictly muted” opisywały czytelny kontrast i spójną paletę; weryfikacja: `openspec validate ui-polish-colors-motion` przechodzi, a `apply.guidance` nie zabrania już nasyconego akcentu.
- [ ] 3.2 Zweryfikować ręcznie na iOS i Android w buildzie release: wygląd obu trybów, kontrast kart, skala przycisków, haptyka przy odhaczeniu serii, natychmiastowe zakładki oraz zachowanie przy włączonym ograniczeniu ruchu.
- [x] 3.3 Uruchomić `npx jest` i `npm run lint` dla całego projektu; weryfikacja: oba polecenia kończą się bez błędów.
