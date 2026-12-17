# Spec Delta

## MODIFIED Requirements

### Requirement: Rejestrowanie sesji treningowej z ćwiczeniami, seriami i przerwami
System MUST umożliwiać użytkownikowi rozpoczęcie lub utworzenie sesji treningowej na iOS i Androidzie, dodawanie ćwiczeń oraz rejestrowanie serii jako edytowalnych wierszy zawierających ciężar (przeliczany i zapisywany kanonicznie w `kg`), liczbę powtórzeń i status ukończenia. Nowo dodana seria MUST mieć status niewykonanej, a status wykonanej ustawia dopiero użytkownik checkboxem przy serii. Czas przerwy ćwiczenia (w sekundach) jest domyślnie wyłączony i włącza go użytkownik.

#### Scenario: Dodanie ćwiczenia i serii do aktywnego treningu
- **WHEN** użytkownik w zakładce Trening doda ćwiczenie, wpisze ciężar oraz liczbę powtórzeń w wierszu serii
- **THEN** system zapisze serię jako niewykonaną z masą przeliczoną do kanonicznych `kg`, zaktualizuje łączną objętość sesji i zachowa kolejność ćwiczeń

#### Scenario: Dodanie kolejnej serii wypełnia wartości poprzedniej
- **WHEN** użytkownik użyje przycisku „Dodaj serię” przy ćwiczeniu, które ma już serię
- **THEN** system doda nowy wiersz serii wstępnie wypełniony ciężarem i powtórzeniami poprzedniej serii, które użytkownik może zmienić

#### Scenario: Oznaczenie serii jako wykonanej
- **WHEN** użytkownik odznaczy checkbox przy dodanej serii
- **THEN** system zapisze serię jako wykonaną, a cofnięcie odznaczenia przywróci jej status niewykonanej

#### Scenario: Odrzucenie niepoprawnych wartości serii
- **WHEN** użytkownik wpisze w serii ujemny ciężar lub liczbę powtórzeń mniejszą niż `1` i spróbuje ją odznaczyć jako wykonaną
- **THEN** system nie zapisze błędnej serii i wyświetli zlokalizowany komunikat walidacji

## ADDED Requirements

### Requirement: Układ rejestratora treningu
System SHALL prezentować aktywny trening w układzie: u góry przycisk „Zakończ”, pod nim pasek statystyk z czasem trwania (liczonym od rozpoczęcia treningu), objętością w wybranej jednostce, liczbą serii i wykresem radarowym partii, dalej karty ćwiczeń z przyciskiem przerwy i tabelą serii (numer, kg, powtórzenia, checkbox), przyciski „Dodaj serię” i „Dodaj ćwiczenie” oraz na dole „Ustawienia” i „Odrzuć trening”.

#### Scenario: Statystyki w nagłówku
- **WHEN** użytkownik doda serie i oznaczy je jako wykonane
- **THEN** nagłówek pokaże aktualny czas trwania, objętość w wybranej jednostce i liczbę serii

#### Scenario: Zakończenie treningu
- **WHEN** użytkownik użyje przycisku „Zakończ” przy co najmniej jednym ćwiczeniu
- **THEN** system zapisze sesję lokalnie, zatrzyma timer i pokaże potwierdzenie zapisu

#### Scenario: Odrzucenie treningu
- **WHEN** użytkownik użyje przycisku „Odrzuć trening” i potwierdzi
- **THEN** system usunie niezapisane ćwiczenia i serie bieżącej sesji, zatrzyma timer i wróci do ekranu startowego zakładki Trening bez zapisywania sesji

#### Scenario: Ustawienia treningu
- **WHEN** użytkownik użyje przycisku „Ustawienia”
- **THEN** system otworzy okienko z nazwą treningu i wyborem jednostki ciężaru
