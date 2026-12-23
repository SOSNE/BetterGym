# Spec Delta

## MODIFIED Requirements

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
