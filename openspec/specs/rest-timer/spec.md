# rest-timer Specification

## Purpose

Odmierza przerwę między seriami po odznaczeniu serii jako wykonanej, pokazuje pozostały czas na stałym pasku na dole ekranu i informuje użytkownika powiadomieniem lokalnym z sygnałem na koniec przerwy.

## Requirements

### Requirement: Włączanie przerwy przy ćwiczeniu

System MUST domyślnie mieć przerwę wyłączoną dla każdego ćwiczenia i pokazywać ją na karcie ćwiczenia jako przycisk „Odpoczynek” z wartością `--`. Użytkownik MUST móc włączyć przerwę, wybierając czas z listy (m.in. `30`, `60`, `90`, `120`, `180` sekund), oraz móc ją ponownie wyłączyć.

#### Scenario: Przerwa wyłączona domyślnie

- **WHEN** użytkownik doda ćwiczenie do sesji
- **THEN** przycisk przerwy pokaże `--`, a odznaczenie serii nie uruchomi timera

#### Scenario: Włączenie przerwy

- **WHEN** użytkownik stuknie przycisk przerwy i wybierze `90` sekund
- **THEN** przycisk pokaże wybrany czas, a odznaczanie serii tego ćwiczenia będzie uruchamiać timer

#### Scenario: Wyłączenie przerwy

- **WHEN** użytkownik wybierze opcję wyłączenia przerwy
- **THEN** przycisk wróci do `--`, a trwający timer tego ćwiczenia zostanie zatrzymany

### Requirement: Start odliczania przerwy po wykonaniu serii

System MUST uruchamiać odliczanie przerwy po odznaczeniu checkboxa „wykonana” przy serii, używając czasu przerwy ćwiczenia, do którego należy seria. Dla ćwiczenia z wyłączoną przerwą system MUST NOT uruchamiać timera, a checkbox oznacza tylko serię jako wykonaną.

#### Scenario: Odznaczenie serii uruchamia timer

- **WHEN** użytkownik odznaczy serię ćwiczenia z włączoną przerwą `90` sekund
- **THEN** system uruchomi odliczanie od `90` sekund i pokaże pasek timera

#### Scenario: Ćwiczenie z wyłączoną przerwą

- **WHEN** użytkownik odznaczy serię ćwiczenia z wyłączoną przerwą
- **THEN** system oznaczy serię jako wykonaną i nie uruchomi timera ani powiadomienia

#### Scenario: Kolejne odznaczenie zaczyna od początku

- **WHEN** timer jeszcze trwa, a użytkownik odznaczy kolejną serię
- **THEN** system zastąpi poprzedni timer nowym, liczonym od pełnego czasu przerwy tej serii, i anuluje poprzednie powiadomienie

#### Scenario: Cofnięcie odznaczenia zatrzymuje timer

- **WHEN** użytkownik cofnie odznaczenie serii, która uruchomiła trwający timer
- **THEN** system zatrzyma timer, ukryje pasek i anuluje zaplanowane powiadomienie

### Requirement: Stały pasek timera na dole ekranu

System SHALL wyświetlać pasek timera na dole ekranu zakładki Trening, nad zawartością listy, tak aby przewijanie nie zasłaniało timera. Pasek MUST pokazywać pozostały czas, umożliwiać zmianę czasu o `15` sekund i pominięcie przerwy oraz pozostać czytelny w trybie jasnym i ciemnym przy użyciu tokenów motywu.

#### Scenario: Pasek pozostaje widoczny podczas przewijania

- **WHEN** timer trwa, a użytkownik przewija listę ćwiczeń
- **THEN** pasek timera pozostaje na dole ekranu i nie jest zasłaniany przez zawartość

#### Scenario: Pominięcie przerwy

- **WHEN** użytkownik użyje akcji pominięcia na pasku timera
- **THEN** system zatrzyma timer, ukryje pasek i anuluje zaplanowane powiadomienie

### Requirement: Powiadomienie lokalne po zakończeniu przerwy

System MUST planować powiadomienie lokalne na moment zakończenia przerwy w chwili jej startu, tak aby zadziałało także w tle i na zablokowanym ekranie, z dźwiękiem i wibracją. System MUST poprosić o systemową zgodę na powiadomienia (iOS i Android) przy pierwszym uruchomieniu timera; po odmowie pasek timera nadal działa w aplikacji bez powiadomienia.

#### Scenario: Przerwa kończy się, gdy aplikacja jest w tle

- **WHEN** czas przerwy upłynie, a aplikacja jest w tle lub ekran jest zablokowany
- **THEN** użytkownik dostanie powiadomienie lokalne z dźwiękiem i wibracją

#### Scenario: Przerwa kończy się, gdy aplikacja jest na wierzchu

- **WHEN** czas przerwy upłynie, a aplikacja jest na wierzchu
- **THEN** system wyda sygnał dźwiękowy i wibrację, a pasek timera zniknie

#### Scenario: Odmowa zgody na powiadomienia

- **WHEN** użytkownik odmówi zgody na powiadomienia przy pierwszym timerze
- **THEN** system nadal odlicza przerwę na pasku w aplikacji i nie planuje powiadomień