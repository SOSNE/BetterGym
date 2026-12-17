## MODIFIED Requirements

### Requirement: Przeglądanie wbudowanej biblioteki ćwiczeń
System SHALL udostępniać katalog ćwiczeń zbudowany z zbundle'owanego lokalnie zbioru danych (dane w domenie publicznej), zawierający nazwę, partię ciała, poziom, sprzęt i instrukcje, działający bez dostępu do sieci, oraz SHALL pokazywać obraz ćwiczenia pobierany z sieci z trwałym cache i placeholderem offline.

#### Scenario: Otwarcie zakładki Biblioteka ćwiczeń w trybie offline
- **WHEN** urządzenie działa bez dostępu do sieci i użytkownik otworzy zakładkę Biblioteka
- **THEN** katalog ćwiczeń z nazwami i partiami jest w pełni dostępny, a w miejsce obrazów pokazuje się placeholder

#### Scenario: Filtrowanie ćwiczeń według partii mięśniowej
- **WHEN** użytkownik wybierze filtr partii ciała w Bibliotece lub okienku wyboru
- **THEN** lista pokaże tylko ćwiczenia o tej partii zmapowanej z `primaryMuscles`

#### Scenario: Przeglądanie katalogu offline
- **WHEN** urządzenie działa bez dostępu do sieci i użytkownik otworzy Bibliotekę
- **THEN** lista ćwiczeń z nazwami i partiami jest w pełni dostępna, a w miejsce obrazów pokazuje się placeholder

#### Scenario: Obraz ćwiczenia po połączeniu
- **WHEN** urządzenie ma dostęp do sieci i użytkownik otworzy kartę ćwiczenia z już pobranym obrazem, a potem straci połączenie
- **THEN** obraz nadal się wyświetla z cache

#### Scenario: Wybór ćwiczenia do treningu
- **WHEN** użytkownik wybierze ćwiczenie ze zbioru w okienku dodawania
- **THEN** ćwiczenie trafi do treningu z partią ciała zmapowaną z `primaryMuscles` i domyślną przerwą wg kategorii

#### Scenario: Ćwiczenie z lokalnym filmikiem
- **WHEN** ćwiczenie ze zbioru pasuje nazwą do istniejącego lokalnego filmiku
- **THEN** karta ćwiczenia pokazuje filmik zamiast obrazu
