# Design

## Context

- `WorkoutExercise.restSeconds` i `WorkoutSet.completed` są już w modelu (`types/workout.ts`) i w `workoutsStorage`, ale nic ich nie odczytuje: `handleAddSet` w `app/(tabs)/workout.tsx` zapisuje `completed: true` od razu, a objętość (`calculateSessionVolumeKg`) i Pulpit nie filtrują po `completed`. Zmiana semantyki serii nie zmienia więc istniejących statystyk.
- Obecny rejestrator dodaje serię z pól tekstowych i pokazuje ją jako zapisany tekst; nowy układ (wzorowany na zrzucie referencyjnym) zamienia serię w edytowalny wiersz tabeli.
- Brak `expo-notifications` i `expo-haptics` w `package.json`.
- Ekran to jeden `ScrollView` w `app/(tabs)/workout.tsx` z ekranem startowym i trybem logowania; zakładki renderuje `app/(tabs)/_layout.tsx`.

## Goals / Non-Goals

**Goals:**
- Timer przerwy startowany odznaczeniem serii, domyślnie wyłączony per ćwiczenie, widoczny na stałym pasku na dole, z powiadomieniem lokalnym (dźwięk + wibracja) także w tle.
- Układ rejestratora jak na zrzucie referencyjnym: nagłówek statystyk, tabela serii z checkboxem, przyciski dolne.
- Czysta logika timera oddzielona od UI i testowalna w `jest`.

**Non-Goals (odłożone na następną zmianę, wzorowane na zrzucie referencyjnym):**
- Kolumna „Poprzednio” (dane z poprzedniej sesji tego ćwiczenia).
- RPE przy serii.
- Notatka do ćwiczenia.
- Menu `⋮` ćwiczenia (np. usunięcie ćwiczenia, zmiana kolejności).
- Miniatura/awatar ćwiczenia przy nazwie.
- Ikona zegara przy „Zakończ” (globalne ustawienia timera) i minimalizacja treningu przez „Zapisz trening”.
- Sylwetka ciała zamiast radaru w nagłówku.
- Zdalne powiadomienia push i synchronizacja z Supabase.
- Odtwarzanie paska timera po zabiciu aplikacji (zaplanowane powiadomienie zadziała, pasek nie jest odtwarzany).

## Decisions

- **Przerwa wyłączona = `restSeconds <= 0`.** Bez nowego pola w modelu: `0` to wyłączona, dodatnia wartość to włączona. Przycisk „Odpoczynek” na karcie ćwiczenia pokazuje `--` albo czas i otwiera okienko wyboru (wyłączona, 30, 60, 90, 120, 180 s). Wybór z biblioteki i ręczne dodanie ustawiają `0`; pole przerwy znika z okienka dodawania. `defaultRestSeconds` z biblioteki zostaje w danych, ale nie jest używane do włączenia timera.
- **Seria jako wiersz tabeli:** numer, pole kg, pole powtórzeń, checkbox. „Dodaj serię” kopiuje wartości ostatniej serii ćwiczenia (puste przy pierwszej). Walidacja wartości (ciężar >= 0, powtórzenia >= 1) uruchamia się przy odznaczeniu checkboxa i pokazuje zlokalizowany komunikat. „Zakończ” zapisuje tylko serie odznaczone jako wykonane (wymaga co najmniej jednej).
- **Czas trwania:** czas startu sesji zapisywany w stanie ekranu przy wejściu w tryb logowania i wyświetlany odświeżanym co sekundę licznikiem; zapisany jako `startedAt` przy „Zakończ”.
- **Przyciski:** „Zakończ” zastępuje „Zapisz sesję” (ta sama logika zapisu). „Odrzuć trening” po potwierdzeniu czyści stan i wraca do ekranu startowego; „Ustawienia” otwiera istniejące okienko ustawień (ikona zębatki znika z nagłówka).
- **Timer jako data końca, nie licznik.** Stan to `endsAt` oraz identyfikator zaplanowanego powiadomienia i id serii, która go uruchomiła; pozostały czas liczony z `Date.now()` co sekundę. Alternatywa (`setInterval` zmniejszający licznik) dryfuje w tle.
- **Powiadomienie planowane w chwili startu** przez `expo-notifications` (`scheduleNotificationAsync` z wyzwalaczem czasowym), bo tylko takie działa przy zablokowanym ekranie. Nowy start anuluje poprzednie powiadomienie i planuje nowe.
- **Cofnięcie odznaczenia zatrzymuje timer** tylko wtedy, gdy to ta seria go uruchomiła (zapisane id serii). Wyłączenie przerwy w ćwiczeniu zatrzymuje jego timer.
- **Android:** osobny kanał powiadomień o wysokim priorytecie z dźwiękiem i wzorcem wibracji jak alarm. iOS używa dźwięku powiadomienia. Nazwy i opisy kanału przez i18n.
- **Pierwszy plan:** gdy aplikacja jest na wierzchu, `expo-haptics` oraz handler powiadomień dają sygnał, a pasek znika.
- **Zgoda:** prośba o uprawnienia przy pierwszym uruchomieniu timera. Odmowa nie blokuje paska.
- **Logika:** czysty moduł `lib/timer/restTimer.ts` (start, zastąpienie, korekta ±15 s, pominięcie, pozostały czas) bez zależności od React Native; warstwa powiadomień w `lib/timer/restNotifications.ts`; komponent `RestTimerBar` renderuje pasek.
- **Pasek:** `position: 'absolute'` na dole ekranu Trening z dolnym dopełnieniem przewijanej listy, aby ostatnia karta nie była zasłonięta. Kolory z `useTheme()`.
- **Routing i motyw:** brak nowych tras w `app/`; plugin `expo-notifications` w `app.json`; tokeny motywu w `constants/Colors.ts` bez zmian.
- **Offline-first i Supabase:** timer jest w pełni lokalny, bez tabel i polityk RLS; schemat w `supabase/migrations` bez zmian, bo `completed` i `rest_seconds` są już przechowywane lokalnie jako część `WorkoutSet` i `WorkoutExercise`.
- **i18n:** klucze PL/EN dla paska, przycisku przerwy i jej opcji, nagłówka statystyk, przycisków dolnych, treści powiadomienia, kanału i etykiety checkboxa.

## Risks / Trade-offs

- Powiadomienia lokalne w Expo Go na Androidzie mogą mieć ograniczenia; pełna weryfikacja alarmowej wibracji wymaga dev buildu lub urządzenia.
- Niektórzy producenci Androida (oszczędzanie baterii) mogą opóźniać powiadomienia w tle; nie obejmujemy wyjątków baterii.
- Przebudowa układu dotyka całego ekranu Trening i istniejących testów, więc ryzyko regresji jest większe niż samego timera; testy ekranu trzeba przepisać.
- Seria wcześniej zapisywana jako wykonana teraz zaczyna jako niewykonana; zapisane wcześniej sesje zachowują `completed: true`, więc nie wymagają migracji.
- Sesje zapisane wcześniej z dodatnim `restSeconds` (np. z biblioteki) nie są ponownie edytowane, więc nie ma wpływu na historię.
