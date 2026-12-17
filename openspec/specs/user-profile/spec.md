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

### Requirement: Logowanie i wylogowanie konta e-mail
System MUST pozwalać utworzyć konto i zalogować się adresem e-mail z hasłem przez Supabase Auth oraz się wylogować. Bez zalogowanej sesji wszystkie funkcje treningu działają jak dotychczas (offline-first).

#### Scenario: Rejestracja nowego konta
- **WHEN** użytkownik poda w Ustawieniach nieużywany e-mail, hasło i zatwierdzi rejestrację
- **THEN** konto powstaje w Supabase Auth, sesja zapisuje się w SecureStore, a Ustawienia pokazują zalogowany adres e-mail

#### Scenario: Błędne dane logowania
- **WHEN** użytkownik poda złe hasło lub zajęty e-mail
- **THEN** formularz pokazuje komunikat błędu z Supabase po lokalizowanym kluczu i nie zmienia stanu zalogowania

#### Scenario: Wylogowanie
- **WHEN** użytkownik wybierze wylogowanie
- **THEN** sesja lokalna jest usuwana, Ustawienia wracają do formularza logowania, a dane treningów na urządzeniu pozostają nietknięte

### Requirement: Profil zasilany lokalnymi preferencjami
Po zalogowaniu system MUST upsertować wiersz `profiles` (własny `id` = `auth.uid()`), uzupełniając `preferred_language`, `preferred_theme_mode` i `preferred_accent` z bieżących preferencji urządzenia, gdy profil nie istnieje.

#### Scenario: Pierwsze logowanie
- **WHEN** użytkownik zaloguje się po raz pierwszy i w `profiles` nie ma wiersza o jego `id`
- **THEN** aplikacja tworzy profil z bieżącym językiem, motywem i akcentem, a Ustawienia pokazują nazwę wyświetlaną lub e-mail

#### Scenario: Powrót na urządzeniu z istniejącym profilem
- **WHEN** użytkownik zaloguje się ponownie na profil istniejący
- **THEN** aplikacja nie nadpisuje wartości preferencji zapisanych wcześniej w profilu
