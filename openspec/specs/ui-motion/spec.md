# ui-motion Specification

## Purpose

TBD — Spójne animacje interakcji, haptyka i respektowanie systemowego ograniczenia ruchu w aplikacji mobilnej.

## Requirements

### Requirement: Przełączanie zakładek bez przesuwania
System SHALL przełączać zakładki głównej nawigacji krótkim zanikiem (około 150 ms) bez przesuwania ekranów, ponieważ zakładki są równorzędne i używane bardzo często.

#### Scenario: Zmiana zakładki
- **WHEN** użytkownik dotknie innej zakładki na pasku nawigacji
- **THEN** system pokaże wybrany ekran z krótkim zanikiem i bez przesuwania

### Requirement: Natychmiastowa odpowiedź na dotyk
System SHALL reagować wizualnie na naciśnięcie przycisków i elementów interaktywnych w czasie 100–150 ms od momentu dotknięcia, zanim akcja zostanie zatwierdzona.

#### Scenario: Naciśnięcie przycisku
- **WHEN** użytkownik dotknie przycisku i przytrzyma palec
- **THEN** przycisk pomniejszy się nieznacznie (do około 97% rozmiaru) w ciągu 150 ms i wróci do rozmiaru po puszczeniu

#### Scenario: Naciśnięcie wiersza listy
- **WHEN** użytkownik dotknie wiersza zajmującego całą szerokość listy
- **THEN** system podświetli tło wiersza, a sam wiersz nie zmieni rozmiaru

### Requirement: Haptyka przy odhaczeniu serii
System SHALL wywołać jedno lekkie sprzężenie dotykowe w tej samej chwili, w której użytkownik oznacza serię jako wykonaną, a stan wykonania MUST być widny także bez haptyki.

#### Scenario: Odhaczenie serii
- **WHEN** użytkownik zaznaczy checkbox serii
- **THEN** system wywoła jedno lekkie sprzężenie dotykowe i natychmiast pokaże serię jako wykonaną

#### Scenario: Cofnięcie odhaczenia
- **WHEN** użytkownik odznaczy checkbox serii
- **THEN** system zmieni stan serii bez sprzężenia dotykowego

### Requirement: Respektowanie ograniczenia ruchu
System SHALL respektować systemowe ustawienie ograniczenia ruchu na iOS i Android: animacje przesunięcia, skali i sprężystości MUST być wyłączone, a zmiany koloru i przezroczystości, które wyjaśniają zmianę stanu, SHALL pozostać.

#### Scenario: Ograniczenie ruchu włączone
- **WHEN** użytkownik ma włączone ograniczenie ruchu w ustawieniach systemu i dotknie przycisku
- **THEN** przycisk zmieni kolor lub przezroczystość bez zmiany rozmiaru

#### Scenario: Pojawienie się elementu przy ograniczeniu ruchu
- **WHEN** na ekranie pojawia się nowy element, a ograniczenie ruchu jest włączone
- **THEN** element pojawia się przez zmianę przezroczystości bez przesunięcia
