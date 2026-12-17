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

### Requirement: Push zakończonej sesji do Supabase
System MUST zapisywać zakończoną sesję treningową lokalnie natychmiast (jak dotychczas), a gdy użytkownik jest zalogowany, wypychać ją w tle do tabel `workouts`, `workout_exercises` i `workout_sets` w jednej logicznej operacji, idempotentnie po `id` (UUID). Ciężary zapisuje się kanonicznie w kg.

#### Scenario: Zapis sesji online po zalogowaniu
- **WHEN** zalogowany użytkownik zakończy trening przy działającym sieci
- **THEN** sesja pojawia się w Supabase z ćwiczeniami, seriami (w tym `rpe`) i notatkami ćwiczeń (`note`), a lokalny zapis dostaje znacznik `syncedAt`

#### Scenario: Zapis bez sieci lub bez konta
- **WHEN** trening kończy się offline lub bez zalogowanej sesji
- **THEN** sesja zapisuje się tylko lokalnie i bez błędu; push nastąpi przy najbliższej okazji (następny zapis lub start aplikacji z siecią)

#### Scenario: Ponowny push tej samej sesji
- **WHEN** push sesji przerwie się po sieci i zostanie powtórzony
- **THEN** nie powstaną duplikaty (upsert po `id`), a liczby serii i wartości pozostają zgodne z lokalnym zapisem

### Requirement: Pull sesji zdalnych przy uruchomieniu
Po uruchomieniu aplikacji zalogowany użytkownik MUST otrzymać z Supabase sesje, których nie ma lokalnie lub które są tam nowsze (po `updated_at`), zapisane do lokalnego magazynu bez utraty sesji wyłącznie lokalnych.

#### Scenario: Migracja na nowe urządzenie
- **WHEN** użytkownik zaloguje się na urządzeniu bez lokalnej historii
- **THEN** po starcie aplikacji historia treningów ładuje się z Supabase i jest widoczna w Historii i w „Poprzednio"

#### Scenario: Konflikt edycji tej samej sesji
- **WHEN** ta sama sesja (`id`) istnieje lokalnie i zdalnie z różnym `updated_at`
- **THEN** wygrywa zapis z nowszym `updated_at`, a druga wersja zostaje nadpisana

### Requirement: Migracja bazy o RPE i notatki
Schemat bazy Supabase MUST zawierać `workout_sets.rpe numeric(3,1) NULL` i `workout_exercises.note text NULL`, spójne z modelem aplikacji.

#### Scenario: Migracja 0003 na projekcie produkcyjnym
- **WHEN** migracja `0003` zostanie wypchnięta po akceptacji podglądu `--dry-run`
- **THEN** istniejące wiersze zachowują wartości, a zapis/odczyt sesji z `rpe` i `note` działa bez zmian w politykach RLS
