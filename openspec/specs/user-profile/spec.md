# user-profile Specification

## Purpose

Zakładka Profil w wzorcu profilu społecznościowego, która agreguje treningową tożsamość użytkownika (awatar, nazwa wyświetlana, statystyki z lokalnych danych offline) oraz sekcje Postępy i Znajomi.

## Requirements

### Requirement: Nagłówek profilu z awatarem, nazwą i statystykami treningowymi
System MUST wyświetlać w zakładce Profil nagłówek w wzorcu profilu społecznościowego: awatar z inicjałami nazwy wyświetlanej, edytowalną nazwę wyświetlaną zapisaną lokalnie (offline-first) oraz statystyki treningowe wyliczone z lokalnego magazynu sesji: liczba zapisanych treningów i łączna objętość w aktualnie wybranej jednostce ciężaru.

#### Scenario: Podgląd statystyk treningowych na Profilu
- **WHEN** użytkownik otworzy zakładkę Profil po zapisaniu co najmniej jednej sesji treningowej
- **THEN** system wyświetli liczbę zapisanych treningów oraz łączną objętość przeliczoną na aktualnie wybraną jednostkę ciężaru

#### Scenario: Zmiana nazwy wyświetlanej bez dostępu do sieci
- **WHEN** użytkownik edytuje nazwę wyświetlaną na Profilu w trybie offline i uruchomi aplikację ponownie
- **THEN** system zachowa zmienioną nazwę lokalnie i wyświetli ją wraz z inicjałami w awatarze

### Requirement: Sekcje Postępy i Znajomi w Profilu
System SHALL udostępniać w zakładce Profil przełącznik dwóch sekcji: Postępy i Znajomi, z których każda przed wdrożeniem docelowych funkcji (Etap 3 i 4) prezentuje zlokalizowany ekran startowy zgodny ze stonowanym motywem.

#### Scenario: Przełączenie między sekcjami Postępy i Znajomi
- **WHEN** użytkownik wybierze sekcję Znajomi na Profilu
- **THEN** system wyświetli treść sekcji Znajomi w miejscu sekcji Postępy, zaznaczając aktywny przełącznik stonowanym kolorem akcentu motywu
