## MODIFIED Requirements

### Requirement: Główna nawigacja zakładkowa dla pięciu obszarów aplikacji
System MUST udostępniać dolną nawigację zakładkową obejmującą trzy główne obszary: Pulpit, Trening i Profil na platformach iOS i Android, a Bibliotekę ćwiczeń i Ustawienia SHALL udostępniać jako ekrany otwierane odpowiednio z Treningu i z Profilu.

#### Scenario: Przełączanie między głównymi zakładkami
- **WHEN** użytkownik wybierze dowolną z trzech zakładek na pasku dolnym
- **THEN** system wyświetli odpowiadający ekran główny z krótkim zanikiem przejścia i podświetli aktywną ikonę oraz etykietę kolorem wybranego akcentu motywu

#### Scenario: Otwarcie Biblioteki z Treningu
- **WHEN** użytkownik dotknie przycisku biblioteki w zakładce Trening
- **THEN** system wsunie ekran Biblioteki z prawej strony z przyciskiem powrotu

#### Scenario: Otwarcie Ustawień z Profilu
- **WHEN** użytkownik dotknie ikony ustawień w zakładce Profil
- **THEN** system wsunie ekran Ustawień z prawej strony, a przycisk lub gest powrotu przywróci Profil

#### Scenario: Ekrany docelowych etapów w fazie fundamentów
- **WHEN** użytkownik otworzy w Profilu sekcję Postępy lub Znajomi przed wdrożeniem kolejnych etapów domenowych
- **THEN** system wyświetli czytelny, zlokalizowany ekran startowy zgodny z motywem zamiast błędu lub pustego widoku
