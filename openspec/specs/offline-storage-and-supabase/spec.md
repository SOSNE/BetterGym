# offline-storage-and-supabase Specification

## Purpose

Zapewnia lokalny trwały magazyn danych (offline-first) oraz konfigurację mobilnego klienta Supabase z bezpiecznym przechowywaniem sesji i niezawodnym działaniem aplikacji bez połączenia z internetem.

## Requirements

### Requirement: Lokalny trwały zapis danych i preferencji użytkownika
System MUST udostępniać warstwę lokalnego trwałego zapisu na urządzeniach iOS i Android dla preferencji użytkownika (motyw, akcent, język) oraz przyszłych rekordów treningowych w modelu offline-first.

#### Scenario: Zapis i odczyt preferencji bez połączenia z siecią
- **WHEN** urządzenie znajduje się w trybie samolotowym, a użytkownik zmienia język lub motyw w Ustawieniach
- **THEN** zmiana zapisuje się lokalnie natychmiast bez błędów sieciowych i pozostaje dostępna po restarcie aplikacji

#### Scenario: Obsługa błędu lub braku danych w magazynie lokalnym
- **WHEN** magazyn lokalny nie zawiera jeszcze zapisanych danych lub zwróci uszkodzoną wartość
- **THEN** system bezpiecznie wraca do wartości domyślnych bez zawieszenia aplikacji

### Requirement: Konfiguracja mobilnego klienta Supabase z trwałym zapisem sesji
System SHALL inicjalizować klienta Supabase przystosowanego do środowiska mobilnego (bez zależności od API przeglądarkowych) oraz przechowywać tokeny sesji w bezpiecznym magazynie urządzenia.

#### Scenario: Inicjalizacja klienta z poprawną konfiguracją środowiska
- **WHEN** aplikacja uruchamia się z zadeklarowanymi zmiennymi środowiskowymi Supabase (`URL` oraz `anon key`)
- **THEN** klient Supabase jest gotowy do obsługi autoryzacji i zapytań, a ewentualna zapisana sesja jest odtwarzana z bezpiecznego magazynu

#### Scenario: Działanie aplikacji przy braku konfiguracji Supabase lub braku sieci
- **WHEN** urządzenie nie ma dostępu do sieci lub środowisko developerskie nie ma jeszcze skonfigurowanych kluczy Supabase
- **THEN** aplikacja nie przerywa działania, zachowuje pełną użyteczność lokalnych ekranów i sygnalizuje stan offline lub brak konfiguracji backendu w warstwie diagnostycznej/stanu połączenia
