# Proposal

## Why

Biblioteka ćwiczeń to 24 ręcznie wpisane pozycje z lokalnymi filmikami demo (~196 KB). Użytkownik chce pełną bazę i lepsze media. Docelowo płatne ExerciseDB (RapidAPI); na teraz (decyzja użytkownika z 2026-12-16) darmowy, otwarty zbiór `yuhonas/free-exercise-db` (887 ćwiczeń, Unlicense), z łatwą ścieżką przejścia na ExerciseDB później.

## What Changes

- Katalog biblioteki pochodzi z otwartego zbioru 887 ćwiczeń (dane zbundle'owane lokalnie: nazwa, partia, poziom, sprzęt, instrukcje) — offline-first, bez klucza API i bez limitów.
- Obrazy ćwiczeń pobierane z publicznego hostingu (raw.githubusercontent.com / GitHub Pages) przez `expo-image` z cache na dysku; offline pokazują placeholder.
- Filmiki: zbiór nie ma filmów; obecne 24 lokalne mp4 zostają jako uzupełnienie tych ćwiczeń, które pasują nazwą; reszta pokazuje obrazy.
- Partie ciała mapowane z `primaryMuscles` zbioru na istniejący `BodyPartId`.
- Nazwy ćwiczeń pochodzą ze zbioru (po angielsku); UI pozostaje PL/EN.
- Docelowo (poza zakresem, osobna zmiana): przejście na ExerciseDB przez ten sam interfejs adaptera.
- Platformy: iOS i Android. Rejestracja treningu pozostaje offline-first; tylko obrazy wymagają sieci.

## Capabilities

### New Capabilities

### Modified Capabilities
- `exercise-library`: katalog oparty na otwartym zbiorze danych z obrazami z sieci i opcjonalnymi lokalnymi filmikami.

## Impact

- Kod: `assets/data/exercises.json` (nowy, ~1 MB), `types/exercise.ts`, `lib/exercises/exerciseLibrary.ts` (adapter zamiast ręcznej listy), `app/library.tsx` (obrazy przez `expo-image`), `app/(tabs)/workout.tsx` (okienko wyboru ćwiczeń), `locales/*.json`, testy biblioteki i ekranów.
- Zależności: `expo-image` (nowa; obrazy z cache), `expo-video` zostaje dla lokalnych filmików.
- Prawne: dane w domenie publicznej (Unlicense); obrazy mają niepewny status prawny (issue #13 upstream) — do oceny przed publikacją w sklepie.
