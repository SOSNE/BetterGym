## MODIFIED Requirements

### Requirement: Wybór stonowanego koloru akcentu z predefiniowanej palety
System SHALL udostępniać zestaw predefiniowanych wariantów koloru akcentu, w którym domyślnym jest wyraźny, nasycony akcent niebieski, a pozostałe warianty (w tym dotychczasowe stonowane) pozostają do wyboru, oraz SHALL odrzucać kolory niespełniające wymagań czytelnego kontrastu.

#### Scenario: Zmiana akcentu kolorystycznego w Ustawieniach
- **WHEN** użytkownik wybierze jeden z dostępnych wariantów akcentu (np. niebieski, szałwiowy, łupkowy, gliniany, przygaszony bursztyn)
- **THEN** system natychmiast zaktualizuje kolor aktywnych zakładek, przycisków głównych i wskaźników postępu na wybrany akcent

#### Scenario: Zachowanie kontrastu na ekranach i w kartach
- **WHEN** zastosowany zostanie dowolny predefiniowany wariant akcentu w trybie jasnym lub ciemnym
- **THEN** tekst i ikony na elementach wykorzystujących ten akcent zachowują kontrast co najmniej 4.5:1 względem tła akcentu, a prototypowe kolory takie jak `#ff0000` pozostają usunięte

#### Scenario: Domyślny wygląd przy pierwszym uruchomieniu
- **WHEN** użytkownik uruchomi aplikację po raz pierwszy w trybie ciemnym i nie wybrał jeszcze akcentu
- **THEN** system zastosuje prawie czarne, chłodne tło, karty jaśniejsze o jeden stopień od tła i domyślny akcent niebieski

#### Scenario: Czytelność kart na tle w trybie ciemnym
- **WHEN** karta jest wyświetlona na tle ekranu w trybie ciemnym
- **THEN** karta odróżnia się od tła bez konieczności obramowania, a tekst podstawowy zachowuje kontrast co najmniej 7:1 względem tła karty
