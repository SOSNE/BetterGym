## ADDED Requirements

### Requirement: Objętość treningowa w czasie
System SHALL wyliczać tygodniową objętość treningową wyłącznie z serii oznaczonych jako wykonane (`completed === true`) w kanonicznych kilogramach (`kg`) i wyświetlać ją na prostym wykresie w aktualnie wybranej jednostce ciężaru (`kg`, `lbs` lub własna jednostka referencyjna).

#### Scenario: Wykres objętości po zapisanych treningach
- **WHEN** użytkownik ma zapisane ukończone sesje w różnych tygodniach i otworzy sekcję Postępy w zakładce Profil
- **THEN** system pokaże wykres słupkowy objętości tygodniowej przeliczonej z `kg` na aktualną jednostkę użytkownika

#### Scenario: Brak zapisanych treningów
- **WHEN** użytkownik nie ma jeszcze żadnej wykonanej serii
- **THEN** sekcja Postępy pokaże zlokalizowany komunikat pustego stanu bez błędów i bez pustych osi

### Requirement: Rekordy osobiste (PR) per ćwiczenie
System SHALL wyliczać dla każdego ćwiczenia (dopasowanie nazwy po `trim().toLowerCase()`) rekordy osobiste z wykonanych serii: najwyższy podniesiony ciężar (`maxWeightKg`), szacowane 1RM (`weightKg * (1 + reps / 30)` dla `reps >= 1`) oraz najlepszą objętość jednej serii (`maxSetVolumeKg`), a w UI przeliczać wartości ciężaru z `kg` na wybraną jednostkę użytkownika.

#### Scenario: Nowy rekord po treningu
- **WHEN** użytkownik zapisze serię `100 kg × 5` dla ćwiczenia, dla którego wcześniej rekordem było `90 kg × 5`
- **THEN** sekcja Postępy wyświetli nowy rekord dla tego ćwiczenia w aktualnej jednostce ciężaru

#### Scenario: Seria niewykonana nie liczy się do PR
- **WHEN** sesja zawiera niewykonaną serię `200 kg × 1`
- **THEN** seria ta nie wpływa na wyliczone rekordy osobiste ani objętość

### Requirement: Rozkład partii mięśniowych
System SHALL agregować wykonane serie lub objętość w `kg` per partia mięśniowa (`BodyPartId`) i prezentować wynik wizualnie z użyciem istniejącego komponentu `BodySilhouette` oraz tokenów kolorów motywu (jasny/ciemny + wybrany akcent).

#### Scenario: Podgląd rozkładu partii
- **WHEN** użytkownik otworzy sekcję Postępy przy zapisanych sesjach na klatkę i nogi
- **THEN** sylwetka oraz podsumowanie partii wyróżnią klatkę i nogi proporcjonalnie do wykonanej pracy

### Requirement: Działanie offline-first i dostępność
System SHALL liczyć wszystkie statystyki postępów lokalnie bez wymagania sieci, używać wyłącznie tokenów z `constants/Colors.ts` oraz zapewniać etykiety dostępności i teksty zlokalizowane w PL i EN (i18n).

#### Scenario: Tryb offline i zmiana języka
- **WHEN** urządzenie jest offline, a użytkownik przełączy język aplikacji między PL i EN
- **THEN** wszystkie etykiety sekcji Postępy, wykresu i rekordów wyświetlają się w wybranym języku, a dane pozostają dostępne
