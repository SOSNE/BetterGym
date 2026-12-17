# theme-customization Specification

## Purpose

Zapewnia spójny, stonowany system motywów (jasny, ciemny i systemowy) wraz z wyborem stonowanego koloru akcentu z predefiniowanej palety oraz trwałym zapisem preferencji wizualnych użytkownika.

## Requirements

### Requirement: Obsługa trybu motywu jasnego, ciemnego i systemowego
System MUST umożliwiać użytkownikowi wybór trybu kolorystycznego spośród opcji: systemowy, jasny lub ciemny, oraz natychmiastowo aktualizować wygląd wszystkich ekranów i komponentów motywowych.

#### Scenario: Ręczna zmiana trybu na ciemny
- **WHEN** użytkownik w ekranie Ustawień wybierze tryb ciemny
- **THEN** system zastosuje stonowaną paletę ciemną dla tła, kart, tekstu i ikon w całej aplikacji

#### Scenario: Korzystanie z trybu systemowego
- **WHEN** wybrany jest tryb systemowy, a system operacyjny iOS lub Android przełączy wygląd na ciemny
- **THEN** system automatycznie dostosuje paletę aplikacji do trybu ciemnego bez restartu aplikacji

### Requirement: Wybór stonowanego koloru akcentu z predefiniowanej palety
System SHALL udostępniać zestaw predefiniowanych, stonowanych (niskonasyconych) wariantów koloru akcentu i odrzucać jaskrawe kolory niespełniające wymagań czytelnego kontrastu.

#### Scenario: Zmiana akcentu kolorystycznego w Ustawieniach
- **WHEN** użytkownik wybierze jeden z dostępnych stonowanych wariantów akcentu (np. szałwiowy, łupkowy, gliniany, przygaszony bursztyn)
- **THEN** system natychmiast zaktualizuje kolor aktywnych zakładek, przycisków głównych i wskaźników postępu na wybrany akcent

#### Scenario: Zachowanie kontrastu na ekranach i w kartach
- **WHEN** zastosowany zostanie dowolny predefiniowany wariant akcentu w trybie jasnym lub ciemnym
- **THEN** tekst i ikony na elementach wykorzystujących ten akcent zachowują czytelny kontrast bez użycia jaskrawych, rażących barw (usunięcie prototypowych kolorów takich jak `#ff0000`)

### Requirement: Trwałe zapisywanie preferencji motywu lokalnie
System SHALL zapisywać wybrany tryb motywu oraz wariant akcentu lokalnie na urządzeniu i odtwarzać je przy kolejnym uruchomieniu aplikacji bez połączenia z siecią.

#### Scenario: Odtworzenie motywu po restarcie aplikacji offline
- **WHEN** użytkownik uruchomi ponownie aplikację bez dostępu do internetu po wcześniejszej zmianie motywu i akcentu
- **THEN** system załaduje zapisane preferencje z lokalnego magazynu przed wyświetleniem głównego interfejsu
