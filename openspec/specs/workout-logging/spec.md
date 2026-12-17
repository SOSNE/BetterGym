# workout-logging Specification

## Purpose

Umożliwia tworzenie, edycję i trwały zapis offline-first sesji treningowych (ćwiczenia, serie, powtórzenia, czasy przerw i trenowane partie ciała) z wykresem radarowym trenowanych partii mięśniowych wyliczanym z ćwiczeń oraz podglądem ostatnich sesji.

## Requirements

### Requirement: Rejestrowanie sesji treningowej z ćwiczeniami, seriami i przerwami
System MUST umożliwiać użytkownikowi rozpoczęcie lub utworzenie sesji treningowej na iOS i Androidzie, dodawanie ćwiczeń z przypisanym domyślnym czasem przerwy (w sekundach) oraz rejestrowanie serii zawierających ciężar (przeliczany i zapisywany kanonicznie w `kg`), liczbę powtórzeń i status ukończenia.

#### Scenario: Dodanie ćwiczenia i serii do aktywnego treningu
- **WHEN** użytkownik w zakładce Trening doda ćwiczenie, wpisze ciężar oraz liczbę powtórzeń i zatwierdzi serię
- **THEN** system zapisze serię z masą przeliczoną do kanonicznych `kg`, zaktualizuje łączną objętość sesji i zachowa kolejność ćwiczeń

#### Scenario: Odrzucenie niepoprawnych wartości serii
- **WHEN** użytkownik spróbuje zapisać serię z ujemnym ciężarem lub liczbą powtórzeń mniejszą niż `1`
- **THEN** system nie zapisze błędnej serii i wyświetli zlokalizowany komunikat walidacji

### Requirement: Wizualne wskazanie trenowanych partii mięśniowych
System SHALL wyliczać trenowane partie ciała automatycznie z ćwiczeń dodanych do sesji (użytkownik nie wybiera ich ręcznie) i pokazywać je na wykresie radarowym aktualizowanym na bieżąco w zakładce Trening oraz wyróżniać w podglądzie sesji przy użyciu stonowanych tokenów aktywnego akcentu.

#### Scenario: Wykres radarowy aktualizuje się po dodaniu ćwiczenia
- **WHEN** użytkownik doda ćwiczenie z biblioteki (np. przysiad)
- **THEN** oś odpowiadającej partii (nogi) na wykresie radarowym natychmiast się wydłuży, a osie pozostałych partii pozostaną bez zmian, kolorem aktywnego akcentu motywu w trybie jasnym lub ciemnym

#### Scenario: Partia ćwiczenia dodanego ręcznie
- **WHEN** użytkownik doda ćwiczenie ręcznie w okienku dodawania
- **THEN** ćwiczenie otrzyma partię z aktywnego filtra okienka (klatka piersiowa, gdy aktywny jest filtr „Wszystkie”)

### Requirement: Trwały zapis sesji offline-first i podgląd na Pulpicie
System MUST zapisywać sesje treningowe lokalnie na urządzeniu natychmiast po zmianie (offline-first) oraz wyświetlać ostatnie ukończone sesje na Pulpicie z oznaczeniem partii ciała i objętości w wybranej jednostce ciężaru.

#### Scenario: Zapis i odtworzenie treningu bez dostępu do sieci
- **WHEN** urządzenie działa w trybie samolotowym, a użytkownik zapisze lub zmodyfikuje sesję treningową i uruchomi aplikację ponownie
- **THEN** zapisana sesja wraz z ćwiczeniami, seriami, czasem przerwy i partiami ciała jest dostępna lokalnie bez utraty danych

#### Scenario: Prezentacja ostatnich sesji na Pulpicie
- **WHEN** użytkownik zapisze co najmniej jedną sesję treningową i przejdzie na Pulpit
- **THEN** Pulpit wyświetli listę ostatnich sesji z datą, trenowanymi partiami ciała oraz łączną objętością w aktualnie wybranej jednostce ciężaru
