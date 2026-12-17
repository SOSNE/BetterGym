# localization Specification

## Purpose

Zapewnia pełną internacjonalizację interfejsu aplikacji (język polski i angielski) z wykrywaniem języka urządzenia, ręcznym przełączaniem w Ustawieniach oraz eliminacją tekstów zakodowanych na sztywno.

## Requirements

### Requirement: Obsługa języka polskiego i angielskiego w UI
System MUST wyświetlać wszystkie teksty interfejsu użytkownika (nawigację, etykiety ekranów, komunikaty i przyciski) z użyciem kluczy tłumaczeń w języku polskim (`pl`) i angielskim (`en`).

#### Scenario: Brak zakodowanych napisów prototypowych
- **WHEN** użytkownik otwiera dowolny ekran z etapu fundamentów (Pulpit, Trening, Postępy, Znajomi, Ustawienia, ekran 404)
- **THEN** każdy widoczny tekst pochodzi z aktywnego słownika i18n zamiast zakodowanych napisów na sztywno

#### Scenario: Brakujące tłumaczenie dla klucza
- **WHEN** klucz tłumaczenia nie istnieje w wybranym języku
- **THEN** system zastosuje zdefiniowany język zapasowy (`en`) zamiast wyświetlać pusty napis lub surową ścieżkę bez obsługi

### Requirement: Wykrywanie języka urządzenia i ręczne przełączanie
System SHALL przy pierwszym uruchomieniu wybierać język urządzenia (`pl` lub `en`, z `en` jako domyślnym dla innych języków) oraz umożliwiać ręczną zmianę języka w Ustawieniach bez restartu aplikacji.

#### Scenario: Pierwsze uruchomienie na urządzeniu z językiem polskim
- **WHEN** aplikacja zostaje uruchomiona po raz pierwszy na urządzeniu z ustawionym językiem `pl-PL` i bez zapisanej preferencji użytkownika
- **THEN** interfejs wyświetla się w języku polskim

#### Scenario: Ręczna zmiana języka w Ustawieniach
- **WHEN** użytkownik przełączy język z polskiego na angielski w ekranie Ustawień
- **THEN** etykiety zakładek, nagłówki oraz treści widocznych ekranów aktualizują się natychmiast do języka angielskiego

### Requirement: Trwałe zapisywanie preferencji języka
System SHALL zapisywać ręcznie wybrany język lokalnie na urządzeniu i przywracać go przy każdym kolejnym uruchomieniu aplikacji niezależnie od ustawień systemowych.

#### Scenario: Przywrócenie wybranego języka po restarcie
- **WHEN** użytkownik wcześniej wybrał język angielski na urządzeniu z systemowym językiem polskim i uruchamia aplikację ponownie
- **THEN** system uruchamia interfejs w zapisanym języku angielskim
