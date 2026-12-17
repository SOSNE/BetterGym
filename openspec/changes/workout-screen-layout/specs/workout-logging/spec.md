## REMOVED Requirements

### Requirement: Wizualne wskazanie trenowanych partii mięśniowych
**Reason**: Wykres radarowy zostaje zastąpiony sylwetką ciała (patrz wymaganie „Sylwetka trenowanych partii mięśniowych”).
**Migration**: Partie ciała nadal wyliczają się automatycznie z ćwiczeń; zmienia się tylko forma prezentacji.

## ADDED Requirements

### Requirement: Sylwetka trenowanych partii mięśniowych
System SHALL wyliczać trenowane partie ciała automatycznie z ćwiczeń dodanych do sesji (użytkownik nie wybiera ich ręcznie) i pokazywać je na sylwetce ciała (widok z przodu i z tyłu) aktualizowanej na bieżąco w zakładce Trening oraz wyróżniać w podglądzie sesji przy użyciu tokenów aktywnego akcentu, przy czym intensywność podświetlenia SHALL rosnąć wraz z liczbą ćwiczeń danej partii.

#### Scenario: Sylwetka aktualizuje się po dodaniu ćwiczenia
- **WHEN** użytkownik doda ćwiczenie z biblioteki (np. przysiad)
- **THEN** partia nóg na sylwetce zostanie podświetlona kolorem aktywnego akcentu, a pozostałe partie pozostaną bez zmian

#### Scenario: Kolejne ćwiczenie tej samej partii
- **WHEN** użytkownik doda drugie ćwiczenie na tę samą partię
- **THEN** podświetlenie tej partii będzie intensywniejsze niż partii z jednym ćwiczeniem

#### Scenario: Partia ćwiczenia dodanego ręcznie
- **WHEN** użytkownik doda ćwiczenie ręcznie w okienku dodawania
- **THEN** ćwiczenie otrzyma partię z aktywnego filtra okienka (klatka piersiowa, gdy aktywny jest filtr „Wszystkie”)

### Requirement: Zarządzanie ćwiczeniami w aktywnym treningu
System SHALL udostępniać przy każdym ćwiczeniu menu z akcjami przesunięcia w górę, w dół i usunięcia, przy czym usunięcie MUST wymagać potwierdzenia, a przesunięcie poza pierwszą lub ostatnią pozycję MUST być niedostępne.

#### Scenario: Zmiana kolejności ćwiczeń
- **WHEN** użytkownik wybierze w menu drugiego ćwiczenia akcję „W górę”
- **THEN** system zamieni je miejscami z pierwszym, zachowując ich serie i notatki

#### Scenario: Usunięcie ćwiczenia
- **WHEN** użytkownik wybierze „Usuń” i potwierdzi
- **THEN** system usunie ćwiczenie wraz z seriami, a jeśli zatrzymanie dotyczyło timera tego ćwiczenia, zatrzyma też timer

#### Scenario: Anulowanie usunięcia
- **WHEN** użytkownik wybierze „Usuń”, ale anuluje potwierdzenie
- **THEN** system nie zmieni ćwiczenia

### Requirement: Awatar ćwiczenia
System SHALL pokazywać przy nazwie ćwiczenia awatar w postaci mini-sylwetki z podświetloną partią ciała tego ćwiczenia, także dla ćwiczeń dodanych ręcznie.

#### Scenario: Awatar ćwiczenia z biblioteki i ręcznego
- **WHEN** w treningu są ćwiczenie z biblioteki na nogi i ćwiczenie ręczne na klatkę
- **THEN** każde z nich ma awatar z podświetloną odpowiednio partią nóg i klatki

### Requirement: Przerwa dla całego treningu
System SHALL umożliwiać ustawienie czasu przerwy (lub jej wyłączenie) dla wszystkich ćwiczeń aktywnego treningu jednym wyborem z ikony zegara przy przycisku „Zakończ”.

#### Scenario: Ustawienie przerwy dla wszystkich ćwiczeń
- **WHEN** użytkownik wybierze z ikony zegara czas 90 sekund
- **THEN** wszystkie ćwiczenia w treningu dostaną przerwę 90 sekund

#### Scenario: Wyłączenie przerwy dla wszystkich
- **WHEN** użytkownik wybierze opcję wyłączenia z ikony zegara, gdy trwa timer przerwy
- **THEN** system wyłączy przerwę we wszystkich ćwiczeniach i zatrzyma trwający timer
