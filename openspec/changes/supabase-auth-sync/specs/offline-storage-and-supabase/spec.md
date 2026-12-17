# Spec Delta

## ADDED Requirements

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
