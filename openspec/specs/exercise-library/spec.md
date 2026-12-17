# exercise-library Specification

## Purpose

Wbudowana, w pełni offline'owa biblioteka najpopularniejszych ćwiczeń z krótkim opisem techniki i lokalnym wideo pokazowym, przeglądana w dedykowanej zakładce i wykorzystywana do szybkiego wyboru ćwiczenia podczas rejestrowania treningu.

## Requirements

### Requirement: Przeglądanie wbudowanej biblioteki ćwiczeń
System MUST udostępniać zakładkę Biblioteka ćwiczeń z listą wbudowanych, najpopularniejszych ćwiczeń pogrupowanych według partii mięśniowych (`chest`, `back`, `legs`, `shoulders`, `arms`, `core`), w której każde ćwiczenie prezentuje zlokalizowaną nazwę i krótki opis techniki, bez konieczności dostępu do sieci.

#### Scenario: Otwarcie zakładki Biblioteka ćwiczeń w trybie offline
- **WHEN** urządzenie działa w trybie samolotowym, a użytkownik otworzy zakładkę Biblioteka ćwiczeń
- **THEN** system wyświetli pełną listę wbudowanych ćwiczeń z nazwami i opisami w języku aktywnym w aplikacji (PL lub EN)

#### Scenario: Filtrowanie ćwiczeń według partii mięśniowej
- **WHEN** użytkownik wybierze partię mięśniową (np. klatka piersiowa)
- **THEN** system wyświetli wyłącznie ćwiczenia przypisane do tej partii, a wybrana partia zostanie wskazana stonowanym kolorem akcentu motywu

### Requirement: Odtwarzanie wideo pokazowego z pliku lokalnego
System SHALL prezentować dla każdego ćwiczenia wideo z pokazem wykonania, odtwarzane z pliku wideo dołączonego do aplikacji (bez pobierania z sieci), z możliwością uruchomienia, wstrzymania i ponownego odtworzenia przez użytkownika.

#### Scenario: Odtworzenie wideo ćwiczenia bez dostępu do sieci
- **WHEN** użytkownik otworzy szczegóły ćwiczenia w trybie offline i uruchomi wideo
- **THEN** system odtworzy wideo z pliku lokalnego wraz z kontrolkami odtwarzania zgodnymi ze stonowanym motywem

### Requirement: Wybór ćwiczenia z biblioteki w rejestratorze treningu
System SHALL umożliwiać podczas rejestrowania sesji treningowej wybór ćwiczenia z biblioteki, który automatycznie uzupełnia nazwę ćwiczenia, przypisaną partię mięśniową i domyślny czas przerwy, zachowując jednocześnie możliwość ręcznego wpisania własnej nazwy ćwiczenia.

#### Scenario: Dodanie ćwiczenia z biblioteki do aktywnej sesji
- **WHEN** użytkownik w zakładce Trening wybierze ćwiczenie z biblioteki
- **THEN** system doda ćwiczenie z nazwą, partią mięśniową i domyślnym czasem przerwy zdefiniowanymi w bibliotece, a partia ciała zostanie uwzględniona we wskaźniku trenowanych partii sesji

#### Scenario: Ręczne dodanie ćwiczenia spoza biblioteki
- **WHEN** użytkownik zamiast wybierać z biblioteki wpisze własną nazwę ćwiczenia i wskaże partię mięśniową
- **THEN** system doda ćwiczenie ręczne bez wideo i opisu bibliotecznych, zachowując dotychczasowe zachowanie rejestratora
