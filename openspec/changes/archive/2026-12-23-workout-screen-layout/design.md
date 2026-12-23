# Design

## Context

Stan treningu żyje w `app/(tabs)/workout.tsx` (stan lokalny komponentu). `Tabs` w Expo Router nie odmontowuje ekranów po przełączeniu zakładki, więc stan przeżywa zmianę zakładki. Radar to lokalny komponent `BodyPartGraph` z `Svg`. Motywacja: patrz proposal.md - Why.

## Decisions

1. **Zwijanie bez podnoszenia stanu.** Zamiast przenosić cały stan do kontekstu, ekran treningu zostaje zamontowany, a lekki `ActiveWorkoutContext` trzyma tylko `{ active, title }` ustawiane z `workout.tsx`. Chevron wywołuje `router.navigate('/')`. Alternatywa: przenieść stan sesji do kontekstu - odrzucona jako przebudowa ~1000 linii.
2. **Pasek przez własny `tabBar` w `Tabs`.** `tabBar` renderuje `ActiveWorkoutBar` nad `BottomTabBar`; pasek widoczny, gdy `active` i bieżąca zakładka to nie `workout`. Alternatywa: pasek w każdym ekranie - odrzucona jako duplikacja.
3. **Jedna sylwetka, trzy zastosowania.** `BodySilhouette` rysuje front i tył z `react-native-svg` z regionami na `BodyPartId`; przyjmuje liczniki partii. Duża sylwetka zastępuje radar, mini-wersja z jednym podświetlonym regionem jest awatarem ćwiczenia, więc nie potrzeba zasobów graficznych. Klatka i brzuch tylko z przodu, plecy tylko z tyłu, barki, ramiona i nogi na obu widokach.
4. **Menu ćwiczenia przez `Alert.alert`.** Natywne okno z akcjami W górę / W dół / Usuń / Anuluj (akcje niedostępne na krańcach są pomijane); usunięcie ma drugie potwierdzenie. Alternatywa: własny modal - odrzucona jako zbędna.
5. **Przerwa globalna przez istniejący wybór przerwy.** `restPickerFor === 'all'` ustawia `restSeconds` wszystkim ćwiczeniom; przy `0` zatrzymuje trwający timer.

## Risks / Trade-offs

- [Schematyczna sylwetka nie jest anatomicznie dokładna] → wystarczy do wskazania partii; zastąpienie grafiką jest możliwe bez zmiany interfejsu komponentu.
- [Pasek w niestandardowym `tabBar` może zepsuć wysokość i bezpieczne obszary] → `BottomTabBar` renderowany bez zmian, pasek ma własną stałą wysokość; weryfikacja na urządzeniu.
- [Stan treningu ginie, jeśli system zabije aplikację] → poza zakresem (istniejące ograniczenie).

## Migration Plan

Brak migracji danych. Wycofanie: przywrócenie radaru i usunięcie kontekstu paska.
