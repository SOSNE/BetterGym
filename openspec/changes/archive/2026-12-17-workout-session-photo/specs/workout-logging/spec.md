# Spec Delta

## ADDED Requirements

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