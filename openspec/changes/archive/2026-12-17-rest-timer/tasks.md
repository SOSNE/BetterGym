# Tasks

## 1. Logika timera i serii

- [x] 1.1 Utworzyć czysty moduł `lib/timer/restTimer.ts` (start z `endsAt`, zastąpienie poprzedniego, korekta o ±15 s, pominięcie, pozostały czas, brak timera dla `restSeconds <= 0`, zatrzymanie tylko przez serię, która go uruchomiła) wraz z testami w `lib/timer/__tests__/restTimer.test.ts` uruchamianymi przez `npx jest`.
- [x] 1.2 Zmienić model operacji na seriach w `app/(tabs)/workout.tsx`: seria zaczyna jako `completed: false`, „Dodaj serię” kopiuje wartości poprzedniej serii, przełączanie `completed` z walidacją (ciężar >= 0, powtórzenia >= 1); pokryć czystą funkcją i testem.

## 2. Powiadomienia i sygnał

- [x] 2.1 Zainstalować `expo-notifications` i `expo-haptics` (`npx expo install`) oraz skonfigurować plugin w `app.json`.
- [x] 2.2 Utworzyć `lib/timer/restNotifications.ts`: prośba o zgodę, kanał Androida z dźwiękiem i wibracją, planowanie i anulowanie powiadomienia na `endsAt`, handler pierwszego planu; pokryć testami z mockami modułów w `lib/timer/__tests__/`.

## 3. Tłumaczenia i UI

- [x] 3.1 Dodać klucze i18n (pasek timera, ±15 s, pomiń, przycisk przerwy i jej opcje, nagłówek statystyk, przyciski „Zakończ”, „Ustawienia”, „Odrzuć trening”, potwierdzenie odrzucenia, treść powiadomienia, kanał, etykieta checkboxa) do `locales/pl.json` i `locales/en.json` i potwierdzić spójność w `lib/__tests__/i18n.test.ts`.
- [x] 3.2 Utworzyć komponent `components/RestTimerBar.tsx` (pozostały czas liczony z `endsAt`, akcje ±15 s i pomiń, tokeny z `useTheme()`) z testem w `components/__tests__/RestTimerBar.test.tsx`.
- [x] 3.3 Przebudować kartę ćwiczenia w `app/(tabs)/workout.tsx`: tabela serii (numer, kg, powtórzenia, checkbox), przycisk „Dodaj serię”, przycisk „Odpoczynek: --” z okienkiem wyboru czasu (domyślnie wyłączona); usunąć pole przerwy z okienka dodawania ćwiczenia i ustawić `restSeconds: 0` przy dodaniu z biblioteki i ręcznym.
- [x] 3.4 Dodać nagłówek statystyk (czas trwania liczony od startu treningu, objętość, liczba serii, radar partii) oraz przyciski „Zakończ”, „Ustawienia” i „Odrzuć trening” z potwierdzeniem, zastępujące „Zapisz sesję” i ikonę zębatki.
- [x] 3.5 Podpiąć timer i pasek w `app/(tabs)/workout.tsx` (stały pasek na dole, dopełnienie przewijania, start po odznaczeniu, restart przy kolejnym odznaczeniu, zatrzymanie przy cofnięciu odznaczenia, wyłączeniu przerwy, „Zakończ” i „Odrzuć trening”).
- [x] 3.6 Przepisać `__tests__/workoutScreen.test.tsx` pod nowy układ (wiersze serii, checkbox, przycisk przerwy, „Zakończ”, „Odrzuć trening”) i zaktualizować powiązane testy w `__tests__/screens.test.tsx`.

## 4. Weryfikacja

- [x] 4.1 Uruchomić `npx jest`, `npm run lint` i `npx tsc --noEmit` bez błędów.
- [x] 4.2 Zweryfikować ręcznie na urządzeniu iOS i Android: układ jak na zrzucie referencyjnym, włączanie i wyłączanie przerwy, start timera po odznaczeniu, restart przy kolejnym odznaczeniu, zatrzymanie przy cofnięciu, pasek podczas przewijania w trybie jasnym/ciemnym, powiadomienie z dźwiękiem i wibracją przy zablokowanym ekranie oraz zachowanie po odmowie zgody.
