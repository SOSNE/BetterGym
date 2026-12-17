# workout-logging Specification

## Purpose

Umożliwia tworzenie, edycję i trwały zapis offline-first sesji treningowych (ćwiczenia, serie, powtórzenia, czasy przerw i trenowane partie ciała) z wykresem radarowym trenowanych partii mięśniowych wyliczanym z ćwiczeń oraz podglądem ostatnich sesji.

## Requirements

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

### Requirement: Zdjęcie sesji w arkuszu zakończenia i pager w Historii

System MUST umożliwiać użytkownikowi dodanie dokładnie jednego zdjęcia do sesji w arkuszu zakończenia treningu (aparat lub galeria, z kadrowaniem), zapisywać je lokalnie offline-first, synchronizować do publicznego bucketa Storage `workout-photos` (zapis tylko dla właściciela — RLS), oraz prezentować w Historii jako pierwszą stronę pagera z rozpiską ćwiczeń dostępną po przesunięciu w bok; sesja bez zdjęcia pokazuje rozpiskę od razu, bez stron.

#### Scenario: Zdjęcie z galerii zapisuje się z treningiem

- **WHEN** użytkownik w arkuszu zakończenia doda zdjęcie z galerii (albo zrobi aparatem) i zapisze trening
- **THEN** zdjęcie zostanie zapisane w trwałym lokalnym katalogu aplikacji, a sesja offline-first będzie je odtwarzać bez sieci; przy powrocie do sieci plik poleci do Storage, a `photo_path` do `workouts`

#### Scenario: Historia pokazuje zdjęcie pierwsze, rozpiskę po przesunięciu

- **WHEN** użytkownik rozwinie kartę sesji ze zdjęciem w Historii
- **THEN** karta pokaże zdjęcie jako pierwszą stronę i kropki pagera; przesunięcie w bok pokaże rozpiskę ćwiczeń
- **WHEN** użytkownik rozwinie kartę sesji bez zdjęcia
- **THEN** karta pokaże rozpiskę ćwiczeń od razu, bez pagera i pustych stron

#### Scenario: Zdjęcie na drugim urządzeniu przez publiczny URL

- **WHEN** sesja ze zdjęciem zostanie pobrana pull'em na drugim urządzeniu zalogowanym tym samym kontem
- **THEN** zdjęcie wyświetli się w Historii z publicznego URL-a bucketa `workout-photos`; URL zdjęcia widać u każdego, kto go posiada (przełącznik „profil prywatny" — osobna zmiana)

#### Scenario: Edycja odtwarza zdjęcie

- **WHEN** użytkownik otworzy zakończoną sesję ze zdjęciem do edycji i zapisze zmiany
- **THEN** arkusz zakończenia odtworzy to zdjęcie (z lokalnego URI lub publicznego URL-a), a zapis nadpisze sesję bez duplikatu; usunięcie zdjęcia w edycji czyści pole w sesji i wysyła `null` w `photo_path`

### Requirement: Opis sesji przy zakończeniu treningu

System MUST umożliwiać użytkownikowi wpisaniu opcjonalnego opisu sesji (do 500 znaków, wieloliniowego) w arkuszu zakończenia treningu oraz zapisywać go z sesją offline-first, a także synchronizować go z Supabase wraz z resztą sesji i prezentować w rozwiniętej karcie sesji w Historii.

#### Scenario: Zapis opisu z zakończonym treningiem

- **WHEN** użytkownik w arkuszu „Zakończ trening" wpisze opis i zapisze trening
- **THEN** opis zostanie zapisany lokalnie z sesją, a po powrocie do sieci wysłany do Supabase w kolumnie `workouts.note` i pobrany na innym urządzeniu bez utraty treści

#### Scenario: Opis widoczny w Historii

- **WHEN** użytkownik rozwinie kartę sesji w Historii, a sesja ma zapisany opis
- **THEN** karta sesji wyświetli opis treningu; sesje bez opisu nie pokazują pustego miejsca

#### Scenario: Edycja odtwarza opis

- **WHEN** użytkownik otworzy zakończoną sesję do edycji z Historii i zapisze zmiany
- **THEN** arkusz zakończenia odtworzy zapisany opis do dalszej edycji, a zapis nadpisze go w tej samej sesji (bez duplikacji)
