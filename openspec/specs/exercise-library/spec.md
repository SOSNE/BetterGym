# exercise-library Specification

## Purpose

Wbudowana, w pełni offline'owa biblioteka najpopularniejszych ćwiczeń z krótkim opisem techniki i lokalnym wideo pokazowym, przeglądana w dedykowanej zakładce i wykorzystywana do szybkiego wyboru ćwiczenia podczas rejestrowania treningu.

## Requirements

### Requirement: Przeglądanie wbudowanej biblioteki ćwiczeń
System MUST udostępniać katalog ćwiczeń zbudowany z zbundle'owanego lokalnie zbioru danych, działający bez dostępu do sieci, oraz pokazywać obraz ćwiczenia pobierany z publicznego bucketa `exercise-images` w Supabase Storage projektu BetterGym z trwałym cache i placeholderem offline. Gdy zmienne środowiskowe projektu nie są ustawione, obrazy pochodzą z repozytorium zbioru danych.

#### Scenario: Otwarcie zakładki Biblioteka ćwiczeń w trybie offline
- **WHEN** urządzenie działa w trybie samolotowym, a użytkownik otworzy zakładkę Biblioteka ćwiczeń
- **THEN** system wyświetli pełną listę ćwiczeń ze zbioru danych z nazwami i instrukcjami w języku aktywnym w aplikacji (PL lub EN), a obrazy pokażą placeholder

#### Scenario: Filtrowanie ćwiczeń według partii mięśniowej
- **WHEN** użytkownik wybierze partię mięśniową (np. klatka piersiowa)
- **THEN** system wyświetli wyłącznie ćwiczenia przypisane do tej partii, a wybrana partia zostanie wskazana kolorem akcentu motywu

#### Scenario: Obraz ćwiczenia online z własnego Storage
- **WHEN** użytkownik otworzy szczegóły ćwiczenia z obrazem przy działającym sieci
- **THEN** obraz ładuje się z bucketu `exercise-images` i jest cache'owany na dysku przez expo-image

#### Scenario: Bucket pusty lub brak sieci
- **WHEN** obrazu nie ma w buckecie lub nie ma sieci
- **THEN** biblioteka pokazuje placeholder (tło karty) bez błędu

### Requirement: Odtwarzanie wideo pokazowego z pliku lokalnego
System SHALL prezentować dla każdego ćwiczenia wideo z pokazem wykonania, odtwarzane z pliku wideo dołączonego do aplikacji (bez pobierania z sieci), z możliwością uruchomienia, wstrzymania i ponownego odtworzenia przez użytkownika.

#### Scenario: Odtworzenie wideo ćwiczenia bez dostępu do sieci
- **WHEN** użytkownik otworzy szczegóły ćwiczenia w trybie offline i uruchomi wideo
- **THEN** system odtworzy wideo z pliku lokalnego wraz z kontrolkami odtwarzania zgodnymi ze stonowanym motywem

### Requirement: Wybór ćwiczenia z biblioteki w rejestratorze treningu
System SHALL umożliwiać podczas rejestrowania sesji treningowej wybór ćwiczenia z biblioteki, który automatycznie uzupełnia nazwę ćwiczenia i przypisaną partię mięśniową, zachowując jednocześnie możliwość ręcznego wpisania własnej nazwy ćwiczenia. Wybór z biblioteki MUST NOT włączać przerwy; przerwa pozostaje wyłączona, dopóki użytkownik jej nie włączy.

#### Scenario: Dodanie ćwiczenia z biblioteki do aktywnej sesji
- **WHEN** użytkownik w zakładce Trening wybierze ćwiczenie z biblioteki
- **THEN** system doda ćwiczenie z nazwą i partią mięśniową zdefiniowanymi w bibliotece oraz z wyłączoną przerwą, a partia ciała zostanie uwzględniona na wykresie trenowanych partii sesji

#### Scenario: Ręczne dodanie ćwiczenia spoza biblioteki
- **WHEN** użytkownik zamiast wybierać z biblioteki wpisze własną nazwę ćwiczenia i wskaże partię mięśniową
- **THEN** system doda ćwiczenie ręczne bez wideo i opisu bibliotecznych, z wyłączoną przerwą, zachowując dotychczasowe zachowanie rejestratora
