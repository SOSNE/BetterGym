# workout-history Specification

## Purpose

Zakładka Historia z listą zapisanych sesji treningowych: podgląd objętości i ćwiczeń, usuwanie sesji z potwierdzeniem (lokalnie i w Supabase) oraz pełna edycja zakończonego treningu w zakładce Trening pod tym samym `id`.

## Requirements

### Requirement: Zarządzanie historią treningów

Historia treningów MUST pozwalać usunąć zapisaną sesję po potwierdzeniu (lokalnie oraz — dla zalogowanych — w Supabase, żeby pull nie przywrócił usuniętej sesji) oraz otworzyć zakończoną sesję ponownie na ekranie treningu w celu pełnej edycji (serie, notatki, RPE), gdzie zapis nadpisuje tę samą sesję po `id` zamiast tworzyć duplikat.

#### Scenario: Usunięcie sesji z Historii
- **WHEN** użytkownik w Historii rozwinie sesję i wybierze „Usuń" oraz potwierdzi
- **THEN** sesja znika lokalnie, a dla zalogowanego użytkownika jej wiersz `workouts` (z kaskadą ćwiczeń i serii) jest usuwany z Supabase w tle

#### Scenario: Edycja zakończonego treningu
- **WHEN** użytkownik w Historii wybierze „Edytuj" przy sesji
- **THEN** zakładka Trening otwiera tę sesję wypełnioną (tytuł, ćwiczenia, serie z wartościami w aktywnej jednostce, notatki, RPE, miniaturki obrazów przypisanych ćwiczeniom), a zapis po „Zakończ" nadpisuje sesję o tym samym `id`

#### Scenario: Edycja podczas aktywnego treningu
- **WHEN** prośba o edycję nadejdzie, gdy na ekranie treningu trwa niezapisany trening
- **THEN** aktywny trening pozostaje nietknięty, a prośba o edycję jest ignorowana

### Requirement: Lista wszystkich zapisanych treningów
System SHALL udostępniać ekran Historia z listą wszystkich lokalnie zapisanych treningów od najnowszego, z nazwą, datą, liczbą ćwiczeń i objętością w aktualnie wybranej jednostce ciężaru, dostępny z Pulpitu.

#### Scenario: Otwarcie historii z Pulpitu
- **WHEN** użytkownik dotknie przycisku Historia na Pulpicie
- **THEN** system wsunie ekran Historia z listą wszystkich zapisanych treningów, najnowszy na górze

#### Scenario: Brak zapisanych treningów
- **WHEN** użytkownik nie zapisał jeszcze żadnego treningu
- **THEN** ekran Historia pokaże zlokalizowany komunikat o braku treningów

### Requirement: Szczegóły zapisanego treningu
System SHALL po dotknięciu treningu na liście rozwijać jego szczegóły: ćwiczenia wraz z notatkami oraz wykonane serie z ciężarem w wybranej jednostce, powtórzeniami i RPE (gdy zapisane), a ponowne dotknięcie SHALL je zwijać.

#### Scenario: Rozwinięcie treningu
- **WHEN** użytkownik dotknie zapisanego treningu
- **THEN** system pokaże ćwiczenia treningu i ich wykonane serie, np. „60 kg × 8” z „RPE 8.5”, oraz notatki ćwiczeń

#### Scenario: Trening bez RPE i notatek
- **WHEN** rozwinięty trening został zapisany bez RPE i notatek
- **THEN** system pokaże serie bez RPE i bez pustych pól notatek

#### Scenario: Zwinięcie treningu
- **WHEN** użytkownik ponownie dotknie rozwiniętego treningu
- **THEN** system ukryje jego szczegóły