# Design

## Context

Zobacz [proposal.md](./proposal.md) po uzasadnienie. Po Etapie 2 aplikacja ma rejestrator treningu (`app/(tabs)/workout.tsx`) z ręcznym wpisywaniem nazwy ćwiczenia, pięć zakładek (`app/(tabs)/_layout.tsx`), i18n PL/EN (`lib/i18n.ts`, `locales/`) i stonowany `ThemeContext`. Platforma: Expo SDK 52, React Native 0.76, iOS i Android (bez Web). Projekt nie ma jeszcze żadnej zależności do odtwarzania wideo.

## Goals / Non-Goals

**Goals:**
- Wbudowana, statyczna lista najpopularniejszych ćwiczeń (ok. 24) z nazwą, opisem techniki, partią ciała i plikiem wideo lokalnym — w 100% offline.
- Nowa zakładka Biblioteka ćwiczeń: filtrowanie wg partii ciała, widok szczegółów z opisem i wideo z kontrolkami odtwarzania.
- Selektor ćwiczeń z biblioteki w rejestratorze treningu z automatycznym wypełnieniem nazwy, partii ciała i czasu przerwy.
- Zakładka Profil (wzorzec Instagrama): awatar z inicjałami, edytowalna nazwa wyświetlana, statystyki z danych lokalnych oraz sekcje Postępy/Znajomi.

**Non-Goals:**
- Własne ćwiczenia użytkownika, edycja biblioteki, synchronizacja biblioteki z Supabase (wbudowane dane są wersjonowane z kodem aplikacji).
- Filmy zdalne/URL, pobieranie wideo z sieci, transkodacja.
- Web.

## Decisions

### 1. Statyczny moduł danych biblioteki zamiast bazy
- **Decyzja:** `lib/exercises/exerciseLibrary.ts` eksportuje typowany const-array `LIBRARY_EXERCISES: LibraryExercise[]` (`id`, `nameKey`, `descriptionKey`, `bodyPart: BodyPartId`, `defaultRestSeconds`, `video: ImageRequireSource` przez `require('../../assets/videos/<id>.mp4')`). Nazwy i opisy idą przez i18n (`exerciseLibrary.items.<id>.name/.description`), więc PL/EN bez duplikacji danych. Zero AsyncStorage, zero Supabase — biblioteka jest tylko do odczytu, wersjonowana z kodem.
- **Alternatywa odrzucona:** tabele Supabase i synchronizacja — zbędna dla danych stałych, psuje offline-first i dodaje RLS/kolejkowanie bez potrzeby.

### 2. Odtwarzanie wideo przez `expo-video`
- **Decyzja:** Zależność `expo-video` (następca `expo-av` w SDK 52): `useVideoPlayer` + `<VideoView>` dla lokalnych MP4. Wideo w widoku szczegółów ćwiczenia, sterowanie: dotknięcie = play/pause, przycisk powtórkowy; brak autoplay, brak zapętlania (oszczędność baterii).
- **Alternatywa odrzucona:** `expo-av` — wspierany, ale w maintenance mode w SDK 52; nowe funkcje powinny używać `expo-video`.

### 3. Jeden ekran zakładki z rozwijanymi szczegółami (bez nowej trasy)
- **Decyzja:** `app/(tabs)/library.tsx` — lista ćwiczeń pogrupowana wg partii (sekcje `ThemedView`), filtr partii ciała jako kompaktowe kafelki (wzorzec z `components/BodyPartSelector.tsx`, ale wybór pojedynczy + „wszystkie"). Dotknięcie ćwiczenia rozwija kartę szczegółów z opisem i wideo inline. Brak nowej trasy w routerze — najmniejszy diff w nawigacji.
- **Alternatywa odrzucona:** Osobna trasa `library/[id]` — dodatkowy routing, safe-area i testy dla zysku zero.

### 4. Selektor w rejestratorze jako modal z listą biblioteki
- **Decyzja:** W `workout.tsx` obok pola nazwy przycisk „Wybierz z biblioteki" otwierający prosty `Modal` z filtrowaną listą ćwiczeń (ta sama funkcja grupująca z `lib/exercises/exerciseLibrary.ts`). Wybór **dodaje ćwiczenie natychmiast** (nazwa, partia ciała i domyślny czas przerwy z biblioteki) i zamyka modal — zgodnie ze scenariuszem spec („system doda ćwiczenie"); ręczne wpisywanie pozostaje nienaruszone. `WorkoutExercise` (model zapisu) się nie zmienia — ćwiczenie z biblioteki jest zapisywane identycznie jak ręczne.
- **Alternatywa odrzucona (po weryfikacji UX):** Wypełnianie draftu nazwą/partią/przerwą i wymagane potwierdzenie przyciskiem „Dodaj ćwiczenie" — zbędny dodatkowy krok, użytkownik wskazał to jako uciążliwość.

### 5. Przebudowa dolnej nawigacji: Biblioteka + Profil zamiast Postępy/Znajomi
- **Decyzja:** W `app/(tabs)/_layout.tsx` pięć zakładek: Pulpit, Trening, **Biblioteka** (`book`/`book-outline`, `tabs.library`), **Profil** (`person`/`person-outline`, `tabs.profile`), Ustawienia. Zakładki `progress` i `friends` znikają z paska — ich treść (na razie ekrany startowe przez `StagePlaceholderScreen`) staje się sekcjami wewnątrz `app/(tabs)/profile.tsx`, a pliki `app/(tabs)/progress.tsx` i `app/(tabs)/friends.tsx` zostają usunięte. Delta spec `mobile-navigation` utrzymuje pięć obszarów, zmienia skład.
- **Alternatywa odrzucona:** Zagnieżdżone routery/nested tabs dla Postępów i Znajomych — zbędne dla dwóch statycznych sekcji; prosty przełącznik segmentowy w jednym ekranie wystarcza do Etapów 3–4.

### 6. Profil w wzorcu Instagrama na danych lokalnych
- **Decyzja:** Nagłówek Profilu: awatar-kółko z inicjałami (stonowany `colors.accent` + `colors.onAccent`), edytowalna nazwa wyświetlana zapisana w istniejącym magazynie preferencji (`lib/storage/preferencesStorage.ts`, offline-first), statystyki wyliczane na locie z `loadWorkoutSessions()` (liczba sesji) i `calculateSessionVolumeKg()` + `fromKg()` (łączna objętość w wybranej jednostce — spójna z capability `weight-units`). Poniżej przełącznik segmentowy Postępy/Znajomi renderujący `StagePlaceholderScreen` do czasu Etapów 3–4. Zero Supabase/Auth w tym etapie — dane profilu społecznościowego (zdjęcie, bio, znajomi) przyjdą z Auth w Etapie 4.
- **Alternatywa odrzucona:** Tablica `profiles` w Supabase już w tym etapie — Auth nie istnieje (Etap 4), zapisywalby dane bez właściciela; statystyki treningowe i tak liczone są z magazynu lokalnego.

## Risks / Trade-offs

- **[Rozmiar aplikacji: pliki MP4 w assetach]** → Nagrania dostarcza użytkownik; tasks zakładają katalog `assets/videos/` i jedno krótkie (5–15 s), niskorozdzielcze MP4 na ćwiczenie. Wdrożenie może startować z podzbiorem ćwiczeń z wideo i rozszerzać listę bez zmian w kodzie (dane są statyczne, wpisy dodaje się w jednym pliku).
- **[Brak pliku wideo dla ćwiczenia psuje build (`require` jest build-time)]** → Każdy wpis `video` musi wskazywać istniejący plik; weryfikacja w teście jednostkowym (każde `id` ma plik i klucze i18n) zanim build trafi na emulator.
- **[Spójność kluczy i18n PL/EN przy 24 opisach]** → Istniejący test `lib/__tests__/i18n.test.ts` weryfikuje spójność kluczy; nowe klucze przechodzą przez ten sam mechanizm.

## Migration Plan

Zmiana addytywna z jednym wyjątkiem nawigacyjnym: usunięcie zakładek `progress`/`friends` (tras `(tabs)/progress` i `(tabs)/friends` przestają istnieć) na rzecz Profilu. Zapisy sesji z Etapu 2 pozostają nietknięte (model `WorkoutExercise` bez zmian). Rollback = przywrócenie dwóch zakładek z gita; brak danych do migracji.
