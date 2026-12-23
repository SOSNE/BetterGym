# active-workout-bar Specification

## Purpose

TBD — Pasek „Trening w toku” nad dolnymi zakładkami pozwalający wrócić do aktywnego treningu po jego zwinięciu.

## Requirements

### Requirement: Zwinięcie trwającego treningu do paska
System SHALL umożliwiać zwinięcie ekranu trwającego treningu przyciskiem w nagłówku bez utraty danych, a trwający trening MUST być wskazany paskiem „Trening w toku” nad dolnymi zakładkami na każdej zakładce poza Treningiem.

#### Scenario: Zwinięcie treningu
- **WHEN** użytkownik dotknie przycisku zwijania podczas trwającego treningu
- **THEN** system przejdzie na Pulpit i pokaże pasek trwającego treningu nad zakładkami, a serie, notatki i timer pozostaną nietknięte

#### Scenario: Powrót do treningu z paska
- **WHEN** użytkownik dotknie paska trwającego treningu
- **THEN** system otworzy zakładkę Trening z zachowanym stanem treningu

#### Scenario: Brak paska bez treningu
- **WHEN** nie trwa żaden trening albo trening został zapisany lub odrzucony
- **THEN** system nie pokazuje paska trwającego treningu

#### Scenario: Brak paska na zakładce Trening
- **WHEN** użytkownik jest na zakładce Trening
- **THEN** pasek trwającego treningu nie jest widoczny
