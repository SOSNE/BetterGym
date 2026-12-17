# mobile-navigation Specification

## Purpose

Definiuje mobilną strukturę nawigacji zakładkowej i tras dla iOS oraz Androida, łącząc docelowe obszary funkcjonalne aplikacji przy zachowaniu bezpiecznych obszarów ekranu.

## Requirements

### Requirement: Główna nawigacja zakładkowa dla pięciu obszarów aplikacji
System MUST udostępniać dolną nawigację zakładkową obejmującą pięć głównych obszarów: Pulpit, Trening, Biblioteka ćwiczeń, Profil oraz Ustawienia na platformach iOS i Android.

#### Scenario: Przełączanie między głównymi zakładkami
- **WHEN** użytkownik wybierze dowolną z pięciu zakładek na pasku dolnym
- **THEN** system wyświetli odpowiadający ekran główny i podświetli aktywną ikonę oraz etykietę kolorem wybranego akcentu motywu

#### Scenario: Ekrany docelowych etapów w fazie fundamentów
- **WHEN** użytkownik otworzy w Profilu sekcję Postępy lub Znajomi przed wdrożeniem kolejnych etapów domenowych
- **THEN** system wyświetli czytelny, zlokalizowany ekran startowy zgodny ze stonowanym motywem zamiast błędu lub pustego widoku

### Requirement: Poszanowanie bezpiecznych obszarów ekranu na iOS i Androidzie
System SHALL respektować wcięcia systemowe (`SafeArea`: notch, wyspa dynamiczna, pasek nawigacji gestów) na wszystkich ekranach głównych aplikacji mobilnej.

#### Scenario: Wyświetlanie ekranu na urządzeniu z wcięciem ekranu
- **WHEN** użytkownik otwiera dowolną zakładkę na urządzeniu iOS lub Android z górnym wycięciem lub dolnym paskiem gestów
- **THEN** treść ekranu i pasek zakładek nie nachodzą na elementy systemowe

### Requirement: Obsługa nieznanej trasy na urządzeniach mobilnych
System SHALL przechwytywać nieistniejące ścieżki routingu i prezentować zlokalizowany ekran błędu nawigacji z możliwością powrotu do Pulpitu.

#### Scenario: Przejście pod nieobsługiwaną ścieżkę
- **WHEN** aplikacja otworzy nieistniejącą trasę wewnętrzną lub głęboki link
- **THEN** system wyświetli ekran komunikatu w aktywnym motywie i języku oraz przycisk powrotu do Pulpitu
