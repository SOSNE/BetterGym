# Design

## Context

`lib/exercises/exerciseLibrary.ts` to ręczna lista 24 wpisów (nameKey/descriptionKey i18n + `video: require(...mp4)`). `app/library.tsx` odtwarza filmik przez `expo-video`. Zbiór `yuhonas/free-exercise-db`: 887 pozycji, ~1 MB JSON, obrazy jako ścieżki względne (`3_4_Sit-Up/0.jpg`), dostępne publicznie na raw.githubusercontent.com i GitHub Pages. Decyzja użytkownika (2026-12-16): darmowy zbiór teraz, płatne ExerciseDB (RapidAPI) możliwe później. Motywacja: proposal.md - Why.

## Decisions

1. **Dane zbundle'owane, nie pobierane.** `dist/exercises.json` (~1 MB) kopiujemy do `assets/data/exercises.json` i wczytujemy przez `require()` — katalog działa offline i bez klucza. Alternatywa: fetch przy pierwszym uruchomieniu — odrzucona, psuje offline-first i komplikuje pierwsze uruchomienie.
2. **Adapter zamiast przebudowy typu.** `lib/exercises/exerciseLibrary.ts` buduje `LibraryExercise[]` z datasetu: `id` z pola `id`, `bodyPart` z `primaryMuscles[0]` przez tabelę mapowania (chest→chest; lats/middle back/lower back/traps→back; quadriceps/hamstrings/calves/glutes/adductors/abductors→legs; shoulders→shoulders; biceps/triceps/forearms→arms; abdominals→core; neck→core), `defaultRestSeconds` heurystycznie wg `category` (strength 120, stretch 30, inaczej 60), `video` tylko gdy nazwa pasuje do jednego z 24 lokalnych plików (dopasowanie po znormalizowanej nazwie pliku), nowy opcjonalny `imageUrls`. Ćwiczenia bez mapowalnej partii są pomijane. To utrzymuje interfejs `LibraryExercise` i wszystkie istniejące wywołania bez zmian i zostawia jedno miejsce do podmiany na ExerciseDB później.
3. **Obrazy przez `expo-image`** z `contentPosition` i domyślnym cache na dysku; URL: `https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/<path>`; placeholder = obecne tło karty. Nie bundle'ujemy ~1800 obrazów.
4. **Nazwy po angielsku ze zbioru.** Jedno źródło prawdy; UI (nagłówki, filtry, przyciski) pozostaje PL/EN. Alternatywa: zachować polskie tłumaczenia dla 24 obecnych — odrzucona, bo dwa systemy nazw (i18n key vs string) i 863 angielskie obok 24 polskich wygląda gorzej niż spójny angielski katalog.
5. **`descriptionKey` znika z `LibraryExercise`** — zamiast tego `instructions: string[]` ze zbioru (angielskie). Tłumaczenie 887 opisów jest poza zasięgiem; opisy są treścią danych, nie UI.

## Risks / Trade-offs

- [Prawa do obrazów niepewne (issue #13 upstream)] → przed publikacją w sklepie ocenić lub podmienić hosting; dane (JSON) są Unlicense.
- [Nazwy/instrukcje tylko po angielsku] → przyjęte; ewentualne tłumaczenie to osobna, duża praca.
- [ raw.githubusercontent jako CDN nie jest gwarantowany trwały] → ewentualnie własne hostingi obrazów w Supabase Storage (już w projekcie) — do decyzji przy wdrożeniu.
- [Zbiór 887 pozycji w okienku wyboru na małym ekranie] → okienko już ma filtry partii; przy 887 dodać wyszukiwanie po nazwie (zadanie).

## Migration Plan

Bez migracji danych: sesje zapisują `name` i `bodyPart`, nie id biblioteki. Wycofanie: powrót do ręcznej listy 24.

## Open Questions

- Hosting obrazów docelowo (raw.githubusercontent vs Supabase Storage) — do decyzji przy wdrożeniu, interfejs adaptera nie przesądza.
