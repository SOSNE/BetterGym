# app-alerts Specification

## Purpose

Potwierdzenia i menu akcji w aplikacji renderują się jako modale w motywie aplikacji (kolory, radius, animacje) zamiast systemowych, topornych `Alert.alert` — spójny wygląd na iOS i Androidzie.

## Requirements

### Requirement: Potwierdzenia i menu akcji jako modale aplikacji

System MUST renderować potwierdzenia i menu akcji jako modal aplikacji (tło przyciemnione, karta w kolorach motywu, animacja wejścia i wyjścia, przycisk „anuluj" zamyka bez skutku, akcje destruktywne w kolorze `danger`), zamiast systemowego `Alert.alert`, na iOS i Androidzie.

#### Scenario: Menu ćwiczenia w Treningu

- **WHEN** użytkownik otworzy menu ćwiczenia (przenieś w górę/w dół, usuń, anuluj) w zakładce Trening
- **THEN** zamiast systemowego alertu otworzy się modal aplikacji z animacją, a akcje zadziałają tak samo jak dotychczas

#### Scenario: Potwierdzenie usunięcia sesji w Historii

- **WHEN** użytkownik potwierdzi usunięcie sesji w Historii (lub odrzucenie treningu w zakładce Trening)
- **THEN** potwierdzenie pojawi się w modalu aplikacji; anulowanie zamyka modal bez wykonania akcji, destruktywny przycisk ma kolor `danger`

#### Scenario: Wybór źródła zdjęcia

- **WHEN** użytkownik przy zakończeniu treningu naciśnie „Dodaj zdjęcie"
- **THEN** menu wyboru (aparat / galeria / usuń zdjęcie) otworzy się w modalu aplikacji zamiast systemowego alertu