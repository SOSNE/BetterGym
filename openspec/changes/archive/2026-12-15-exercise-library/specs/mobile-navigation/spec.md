# Spec Delta

## MODIFIED Requirements

### Requirement: Główna nawigacja zakładkowa dla pięciu obszarów aplikacji
System MUST udostępniać dolną nawigację zakładkową obejmującą pięć głównych obszarów: Pulpit, Trening, Biblioteka ćwiczeń, Profil oraz Ustawienia na platformach iOS i Android.

#### Scenario: Przełączanie między głównymi zakładkami
- **WHEN** użytkownik wybierze dowolną z pięciu zakładek na pasku dolnym
- **THEN** system wyświetli odpowiadający ekran główny i podświetli aktywną ikonę oraz etykietę kolorem wybranego akcentu motywu

#### Scenario: Ekrany docelowych etapów w fazie fundamentów
- **WHEN** użytkownik otworzy w Profilu sekcję Postępy lub Znajomi przed wdrożeniem kolejnych etapów domenowych
- **THEN** system wyświetli czytelny, zlokalizowany ekran startowy zgodny ze stonowanym motywem zamiast błędu lub pustego widoku
