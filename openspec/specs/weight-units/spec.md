# weight-units Specification

## Purpose

Zapewnia kanoniczne przechowywanie ciężarów w kilogramach (`kg`) oraz dwukierunkowe przeliczanie między `kg`, `lbs` i konfigurowalnymi przez użytkownika jednostkami referencyjnymi (definiowanymi średnią masą w `kg`, np. banan lub samochód).

## Requirements

### Requirement: Kanoniczne przechowywanie ciężarów w kilogramach
System MUST przechowywać wszystkie zapisane wartości ciężaru (serie treningowe i objętość) wewnętrznie w kanonicznych kilogramach (`kg`), niezależnie od jednostki aktualnie wybranej do wprowadzania lub wyświetlania.

#### Scenario: Wprowadzenie ciężaru w funtach i zapis w kanonicznych kilogramach
- **WHEN** użytkownik ma wybraną jednostkę `lbs` i zapisze serię z ciężarem `220.46 lbs`
- **THEN** system przeliczy wartość i zapisze w magazynie lokalnym kanoniczną masę w `kg` (ok. `100 kg`)

### Requirement: Przeliczanie na kilogramy, funty i własne jednostki referencyjne
System SHALL obsługiwać jednostki standardowe (`kg`, `lbs`) oraz zdefiniowane jednostki referencyjne o dodatniej średniej masie w `kg` (np. banan `0.12 kg`, samochód `1400 kg`), przeliczając ciężar i łączną objętość z `kg` na równoważną liczbę jednostek.

#### Scenario: Przeliczenie objętości treningowej na własną jednostkę referencyjną
- **WHEN** łączna objętość sesji wynosi `1200 kg`, a użytkownik wybierze jednostkę referencyjną o średniej masie `0.12 kg`
- **THEN** system wyświetli równoważną liczbę jednostek (`10000`) wraz z nazwą tej jednostki obok lub zamiast wartości w `kg`

### Requirement: Zarządzanie własnymi jednostkami referencyjnymi i domyślną jednostką
System SHALL umożliwiać użytkownikowi wybór domyślnej jednostki wyświetlania oraz dodawanie i usuwanie własnych jednostek referencyjnych w Ustawieniach z walidacją dodatniej masy w `kg` i trwałym zapisem lokalnym.

#### Scenario: Dodanie nowej własnej jednostki referencyjnej
- **WHEN** użytkownik w Ustawieniach poda nazwę jednostki i dodatnią średnią masę w `kg` (np. `0.5 kg`)
- **THEN** system zapisze jednostkę lokalnie i natychmiast udostępni ją w selektorze jednostek na ekranie Treningu i Pulpitu

#### Scenario: Walidacja zerowej lub ujemnej masy jednostki
- **WHEN** użytkownik spróbuje utworzyć własną jednostkę z masą `<= 0 kg` lub pustą nazwą
- **THEN** system odrzuci zapis i wyświetli zlokalizowany komunikat błędu walidacji
