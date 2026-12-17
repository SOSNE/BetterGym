# Spec Delta

## MODIFIED Requirements

### Requirement: Wybór ćwiczenia z biblioteki w rejestratorze treningu
System SHALL umożliwiać podczas rejestrowania sesji treningowej wybór ćwiczenia z biblioteki, który automatycznie uzupełnia nazwę ćwiczenia i przypisaną partię mięśniową, zachowując jednocześnie możliwość ręcznego wpisania własnej nazwy ćwiczenia. Wybór z biblioteki MUST NOT włączać przerwy; przerwa pozostaje wyłączona, dopóki użytkownik jej nie włączy.

#### Scenario: Dodanie ćwiczenia z biblioteki do aktywnej sesji
- **WHEN** użytkownik w zakładce Trening wybierze ćwiczenie z biblioteki
- **THEN** system doda ćwiczenie z nazwą i partią mięśniową zdefiniowanymi w bibliotece oraz z wyłączoną przerwą, a partia ciała zostanie uwzględniona na wykresie trenowanych partii sesji

#### Scenario: Ręczne dodanie ćwiczenia spoza biblioteki
- **WHEN** użytkownik zamiast wybierać z biblioteki wpisze własną nazwę ćwiczenia i wskaże partię mięśniową
- **THEN** system doda ćwiczenie ręczne bez wideo i opisu bibliotecznych, z wyłączoną przerwą, zachowując dotychczasowe zachowanie rejestratora
