## ADDED Requirements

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
