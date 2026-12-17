# Spec Delta

## ADDED Requirements

### Requirement: Opis sesji przy zakończeniu treningu

System MUST umożliwiać użytkownikowi wpisaniu opcjonalnego opisu sesji (do 500 znaków, wieloliniowego) w arkuszu zakończenia treningu oraz zapisywać go z sesją offline-first, a także synchronizować go z Supabase wraz z resztą sesji i prezentować w rozwiniętej karcie sesji w Historii.

#### Scenario: Zapis opisu z zakończonym treningiem

- **WHEN** użytkownik w arkuszu „Zakończ trening" wpisze opis i zapisze trening
- **THEN** opis zostanie zapisany lokalnie z sesją, a po powrocie do sieci wysłany do Supabase w kolumnie `workouts.note` i pobrany na innym urządzeniu bez utraty treści

#### Scenario: Opis widoczny w Historii

- **WHEN** użytkownik rozwinie kartę sesji w Historii, a sesja ma zapisany opis
- **THEN** karta sesji wyświetli opis treningu; sesje bez opisu nie pokazują pustego miejsca

#### Scenario: Edycja odtwarza opis

- **WHEN** użytkownik otworzy zakończoną sesję do edycji z Historii i zapisze zmiany
- **THEN** arkusz zakończenia odtworzy zapisany opis do dalszej edycji, a zapis nadpisze go w tej samej sesji (bez duplikacji)