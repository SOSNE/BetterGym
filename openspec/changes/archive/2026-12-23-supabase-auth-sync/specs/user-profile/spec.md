# Spec Delta

## ADDED Requirements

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
