## ADDED Requirements

### Requirement: Wartości z poprzedniej sesji jako tekst zastępczy serii
System SHALL pokazywać w pustych polach ciężaru i powtórzeń każdej serii wartości tej samej serii (ten sam numer) z ostatniej ukończonej sesji zawierającej ćwiczenie o tej samej nazwie, jako przygaszony tekst zastępczy w tle pola, z uwzględnieniem tylko serii oznaczonych jako wykonane, a ciężar MUST być przeliczony z kanonicznych `kg` na aktualnie wybraną jednostkę. Wpisana przez użytkownika wartość SHALL zastępować tekst zastępczy.

#### Scenario: Poprzednia sesja zawiera to ćwiczenie
- **WHEN** użytkownik doda ćwiczenie „Wyciskanie”, a w ostatniej ukończonej sesji z tym ćwiczeniem seria nr 1 miała 60 kg i 8 powtórzeń
- **THEN** puste pole ciężaru serii nr 1 pokaże w tle `60`, a puste pole powtórzeń `8`, w wybranej jednostce ciężaru

#### Scenario: Nadpisanie wartości z poprzedniej sesji
- **WHEN** użytkownik wpisze w pole ciężaru wartość `62.5`
- **THEN** pole pokaże wpisaną wartość zamiast tekstu zastępczego, a zapisana seria użyje `62.5`

#### Scenario: Zatwierdzenie serii bez wpisywania
- **WHEN** użytkownik zaznaczy serię jako wykonaną, a pola ciężaru i powtórzeń są puste i mają tekst zastępczy z poprzedniej sesji
- **THEN** system zapisze serię z wartościami z tekstu zastępczego

#### Scenario: Brak danych z poprzedniej sesji
- **WHEN** ćwiczenie nie występowało w żadnej ukończonej sesji albo poprzednia sesja miała mniej serii wykonanych niż numer bieżącej serii
- **THEN** pola serii nie pokażą tekstu zastępczego, a zatwierdzenie pustej serii zostanie odrzucone walidacją

#### Scenario: Dopasowanie nazwy ćwiczenia
- **WHEN** nazwa ćwiczenia różni się od zapisanej wcześniej tylko wielkością liter lub spacjami na brzegach
- **THEN** system potraktuje je jako to samo ćwiczenie

### Requirement: Opcjonalne RPE serii
System SHALL umożliwiać wpisanie opcjonalnego RPE serii jako liczby od 1 do 10 z krokiem 0,5, MUST dopuszczać puste RPE i MUST odrzucać wartości spoza zakresu lub kroku wraz ze zlokalizowanym komunikatem walidacji, a wpisane RPE SHALL być zapisane razem z serią.

#### Scenario: Zapis serii z RPE
- **WHEN** użytkownik wpisze RPE `8,5` i zaznaczy serię jako wykonaną
- **THEN** system zapisze serię z RPE `8.5`

#### Scenario: Seria bez RPE
- **WHEN** użytkownik zaznaczy serię jako wykonaną bez wpisanego RPE
- **THEN** system zapisze serię bez RPE i nie wyświetli błędu

#### Scenario: Niepoprawne RPE
- **WHEN** użytkownik wpisze RPE `11`, `0` lub `7,3` i spróbuje zaznaczyć serię jako wykonaną
- **THEN** system nie oznaczy serii jako wykonanej i wyświetli zlokalizowany komunikat walidacji

### Requirement: Notatka do ćwiczenia
System SHALL umożliwiać dodanie opcjonalnej notatki tekstowej do ćwiczenia w aktywnym treningu o długości do 500 znaków, MUST zapisywać ją razem z ćwiczeniem w sesji i MUST przywracać po ponownym uruchomieniu aplikacji.

#### Scenario: Dodanie notatki
- **WHEN** użytkownik wpisze notatkę przy ćwiczeniu i zapisze trening
- **THEN** system zapisze notatkę razem z ćwiczeniem w sesji

#### Scenario: Zbyt długa notatka
- **WHEN** użytkownik wpisze więcej niż 500 znaków
- **THEN** system ograniczy notatkę do 500 znaków

### Requirement: Zgodność wsteczna zapisanych sesji
System MUST wczytywać zapisane wcześniej sesje bez RPE i notatek bez utraty danych oraz MUST ignorować niepoprawne wartości RPE i notatki w zapisanych danych zamiast odrzucać całą sesję.

#### Scenario: Wczytanie starej sesji
- **WHEN** w pamięci lokalnej znajduje się sesja zapisana przed dodaniem RPE i notatek
- **THEN** system wczyta ją w całości, a serie i ćwiczenia nie będą miały RPE ani notatki

#### Scenario: Uszkodzone RPE w zapisie
- **WHEN** zapisana seria ma RPE spoza zakresu 1–10
- **THEN** system wczyta serię bez RPE i zachowa pozostałe jej dane
