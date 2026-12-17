# Proposal

## Why

Każde ćwiczenie ma już zapisany czas przerwy (`restSeconds`), ale żadna część aplikacji go nie używa: seria jest od razu uznawana za wykonaną, a użytkownik musi sam mierzyć przerwę między seriami. Odliczanie przerwy z sygnałem na końcu to podstawowa funkcja rejestratora treningu, a domena projektu wymaga powiadomień lokalnych działających w tle. Timer wymaga też układu rejestratora z wierszami serii i checkboxem, więc ta zmiana przebudowuje ekran treningu.

## What Changes

- Układ rejestratora wzorowany na referencyjnym zrzucie ekranu: nagłówek ze statystykami (czas trwania, objętość, liczba serii) i radarem partii, karta ćwiczenia z przyciskiem „Odpoczynek”, tabela serii (numer, kg, powtórzenia, checkbox), przyciski „Dodaj serię” i „Dodaj ćwiczenie” oraz „Ustawienia” i „Odrzuć trening” na dole, a u góry „Zakończ”.
- Seria jest edytowalnym wierszem tabeli. „Dodaj serię” dodaje wiersz wstępnie wypełniony wartościami poprzedniej serii. Nowa seria jest niewykonana (`completed: false`), a odznaczenie checkboxa oznacza ją jako wykonaną i uruchamia odliczanie przerwy.
- Przerwa jest domyślnie wyłączona („Odpoczynek: --”). Użytkownik włącza ją przyciskiem przy ćwiczeniu, wybierając czas, i może ją wyłączyć. Dla ćwiczenia z wyłączoną przerwą checkbox tylko odhacza serię.
- Stały pasek timera na dole ekranu (nad zawartością), widoczny podczas przewijania, z pozostałym czasem oraz akcjami zmiany czasu o 15 s i pominięcia.
- Każde kolejne odznaczenie serii zaczyna odliczanie od początku i zastępuje poprzedni timer. Cofnięcie odznaczenia serii, która uruchomiła timer, zatrzymuje go.
- Po zakończeniu przerwy system pokazuje powiadomienie lokalne z dźwiękiem i wibracją jak budzik, także w tle lub przy zablokowanym ekranie. Zgoda na powiadomienia jest wymagana przy pierwszym uruchomieniu timera; odmowa zostawia sam pasek w aplikacji.
- Ćwiczenia dodawane z biblioteki nie włączają przerwy same. Okienko dodawania ćwiczenia traci pole przerwy.
- Platformy: iOS i Android (z wyłączeniem Web). Dane timera są lokalne (offline-first); brak zmian po stronie Supabase i brak elementów społecznościowych, więc nie dotyczą go zasady widoczności.
- Odłożone na następną zmianę (świadomie poza zakresem): kolumna „Poprzednio”, RPE, notatka do ćwiczenia, menu `⋮` ćwiczenia, miniatura ćwiczenia, ikona zegara przy „Zakończ”, minimalizacja treningu przez „Zapisz trening” i sylwetka ciała zamiast radaru.

## Capabilities

### New Capabilities
- `rest-timer`: Odliczanie przerwy po wykonanej serii, stały pasek timera oraz lokalne powiadomienie z sygnałem na koniec przerwy.

### Modified Capabilities
- `workout-logging`: Seria zaczyna jako niewykonana i jest wierszem tabeli z checkboxem; nowy układ rejestratora (nagłówek statystyk, przyciski „Zakończ”, „Ustawienia”, „Odrzuć trening”).
- `exercise-library`: Ćwiczenie wybrane z biblioteki uzupełnia nazwę i partię, ale nie włącza przerwy.

## Impact

- Kod: `app/(tabs)/workout.tsx` (przebudowa układu, checkbox, pasek timera), nowa czysta logika timera w `lib/timer/` oraz warstwa powiadomień; `types/workout.ts` bez zmian pól (`restSeconds <= 0` oznacza wyłączoną przerwę).
- Zależności: `expo-notifications` oraz `expo-haptics`; konfiguracja pluginu w `app.json` (kanał powiadomień z dźwiękiem i wibracją na Androidzie).
- Tłumaczenia: nowe klucze w `locales/pl.json` i `locales/en.json`.
- Testy: `__tests__/workoutScreen.test.tsx` przepisany pod nowy układ oraz nowe testy logiki timera.
