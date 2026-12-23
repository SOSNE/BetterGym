## 1. Logika domenowa i testy jednostkowe

- [ ] 1.1 Utworzyć `lib/progress/progressStats.ts` z czystymi funkcjami: `getWeeklyVolumeKg`, `getBodyPartSetCounts`, `getExerciseRecords` (kanoniczne `kg`, tylko `set.completed === true`, Epley 1RM, dopasowanie nazwy `trim().toLowerCase()`).
- [ ] 1.2 Utworzyć `lib/progress/__tests__/progressStats.test.ts` pokrywający puste dane, ignorowanie niewykonanych serii, grupowanie tygodniowe, konwersję nazw i wybór PR (ciężar / 1RM / objętość serii).

## 2. Wykres i lokalizacja

- [ ] 2.1 Dodać klucze i18n dla sekcji Postępy (tytuły wykresu, partii, rekordów, pusty stan, skróty 1RM / maks. ciężar / objętość) w `locales/pl.json` i `locales/en.json`.
- [ ] 2.2 Utworzyć lekki komponent `components/VolumeChart.tsx` na `react-native-svg` używający wyłącznie tokenów `constants/Colors.ts` (bez twardych hexów, etykiety dostępności dla czytników ekranu).

## 3. Integracja w zakładce Profil i weryfikacja

- [ ] 3.1 Zastąpić `StagePlaceholderScreen` dla sekcji `progress` w `app/(tabs)/profile.tsx` widokiem: `VolumeChart` (objętość tygodniowa w aktywnej jednostce), `BodySilhouette` + rozkład serii na partie oraz lista PR per ćwiczenie.
- [ ] 3.2 Zaktualizować `__tests__/profileScreen.test.tsx` (pusty stan postępów oraz wyświetlanie objętości i PR dla zapisanej sesji).
- [ ] 3.3 Uruchomić testy (`npx jest --watchAll=false`), `npx tsc --noEmit` i sprawdzić brak regresji w `lib/__tests__/i18n.test.ts`.
