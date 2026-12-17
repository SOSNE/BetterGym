# Design

## Context

Zobacz [proposal.md](./proposal.md) po uzasadnienie biznesowe i zakres Etapu 2. Po zarchiwizowaniu Etapu 1 (`foundation-theme-i18n`) aplikacja ma działający `ThemeContext` ze stonowanymi akcentami (`constants/Colors.ts`), i18n PL/EN (`lib/i18n.ts`), pięć zakładek Expo Router (`app/(tabs)/`) oraz warstwę preferencji w `AsyncStorage` (`lib/storage/preferencesStorage.ts`) i klienta Supabase (`lib/supabase.ts`). Etap 2 dostarcza rejestrowanie treningów i system jednostek ciężaru na iOS i Androidzie (z wyłączeniem Web).

## Goals / Non-Goals

**Goals:**
- Oddzielić czystą logikę domenową konwersji jednostek ciężaru (`lib/units/weightUnits.ts`) i kalkulacji objętości sesji od komponentów UI, zapewniając 100% kanonicznego zapisu w `kg`.
- Zapewnić natychmiastowy, offline-first zapis sesji treningowych i własnych jednostek referencyjnych w `AsyncStorage` z bezpieczną walidacją odczytu/zapisu.
- Udostępnić przejrzysty, mobilny kreator/rejestrator sesji w `app/(tabs)/workout.tsx` z wykresem radarowym trenowanych partii (wyliczanych automatycznie z ćwiczeń) spójnym ze stonowaną paletą i kontrastem WCAG AA.
- Przygotować migrację SQL (`supabase/migrations/0002_workouts_and_units.sql`) oraz typy `types/database.ts` pod przyszłą synchronizację w chmurze z politykami RLS opartymi o `auth.uid() = user_id`.

**Non-Goals:**
- Harmonogramowanie lokalnych powiadomień push/dźwiękowych dla timera przerw oraz wykresy/rekordy w zakładce Postępy — należą do Etapu 3.
- Logowanie Supabase Auth UI, aktywna synchronizacja sieciowa w tle oraz widoczność treningów dla znajomych (`friends`-level RLS) — należą do Etapu 4.
- Wsparcie platformy Web.

## Decisions

### 1. Kanoniczne kilogramy (`kg`) i system jednostek referencyjnych (`lib/units/weightUnits.ts`)
- **Decyzja:** Wszystkie zapisane serie (`weightKg`) przechowują wyłącznie wartość w `kg` (liczba zmiennoprzecinkowa nieujemna). Jednostka wyświetlana to `'kg'`, `'lbs'` (`1 lbs = 0.45359237 kg`) lub własna jednostka referencyjna (`CustomWeightUnit`: `{ id, name, massKg, isPreset? }`).
- **Predefiniowane jednostki zabawne:** Wbudowane presety referencyjne (np. banan `0.12 kg`, samochód `1400 kg`) + możliwość dodawania własnych jednostek przez użytkownika w Ustawieniach (walidacja: niepusta nazwa, `massKg > 0`).
- **Przeliczanie:** `toKg(value, unit)` oraz `fromKg(kg, unit)` są czystymi funkcjami z bezpiecznym zaokrągleniem formatowania (np. dla dużych/małych liczb w jednostkach referencyjnych).
- **Alternatywa odrzucona:** Zapisywanie wartości w jednostce wybranej w momencie wpisu — odrzucone, ponieważ zmiana jednostki w Ustawieniach lub porównywanie objętości między sesjami wymagałoby kosztownej migracji historii i groziłoby błędami zaokrągleń.

### 2. Lokalny model danych offline-first (`AsyncStorage`)
- **Decyzja:** Wykorzystanie wersjonowanych kluczy w `AsyncStorage`, spójnych z `bettergym:preferences:v1`:
  - `bettergym:workouts:v1`: tablica obiektów `WorkoutSession` (`id`, `title`, `startedAt`, `completedAt`, `bodyParts: BodyPartId[]`, `exercises: WorkoutExercise[]`, `visibility: 'private' | 'friends'`, `updatedAt`), gdzie `WorkoutExercise` zawiera `id`, `name`, `bodyPart`, `restSeconds`, `sets: WorkoutSet[]` (`id`, `weightKg`, `reps`, `completed`).
  - `bettergym:weight_units:v1`: `{ selectedUnitId: string, customUnits: CustomWeightUnit[] }` (domyślnie `'kg'` + presety banan/samochód).
- **Serializacja i odporność:** Analogicznie do `preferencesStorage.ts`, odczyt z uszkodzonego JSON zwraca bezpieczny fallback, a zapis jest kolejkowany, aby uniknąć wyścigów przy szybkim wpisywaniu serii.
- **Alternatywa odrzucona:** Wprowadzanie `expo-sqlite` już w Etapie 2 — odrzucone dla prostoty i spójności z istniejącym `AsyncStorage` przy małej/średniej liczbie sesji w Etapie 2 (migracja do SQLite możliwa bez zmiany interfejsu repozytorium).

### 3. Schemat Supabase i reguły RLS (`supabase/migrations/0002_workouts_and_units.sql`)
- **Decyzja:** Utworzenie tabel:
  - `public.custom_weight_units` (`id uuid PK`, `user_id uuid FK -> auth.users`, `name text`, `mass_kg numeric(12,4) check (mass_kg > 0)`, `created_at`, `updated_at`).
  - `public.workouts` (`id uuid PK`, `user_id uuid FK -> auth.users`, `title text`, `body_parts text[]`, `visibility text not null default 'private' check (visibility in ('private', 'friends'))`, `started_at timestamptz`, `completed_at timestamptz`, `updated_at timestamptz`).
  - `public.workout_exercises` (`id uuid PK`, `workout_id uuid FK -> workouts on delete cascade`, `name text`, `body_part text`, `rest_seconds int check (rest_seconds >= 0)`, `sort_order int`).
  - `public.workout_sets` (`id uuid PK`, `exercise_id uuid FK -> workout_exercises on delete cascade`, `weight_kg numeric(10,3) check (weight_kg >= 0)`, `reps int check (reps >= 1)`, `completed boolean`, `sort_order int`).
- **Polityki RLS:** W Etapie 2 włączone RLS z politykami wyłącznie dla właściciela (`auth.uid() = user_id` bezpośrednio lub przez `exists` na `workouts.user_id`), co gwarantuje prywatność danych przed wdrożeniem relacji znajomych w Etapie 4.

### 4. Wpływ na routing Expo Router (`app/`), motywy i i18n
- **Routing:** Brak nowych tras w `app/(tabs)/_layout.tsx` — wykorzystujemy istniejące zakładki `workout`, `index` i `settings`.
- **Układ rejestratora:** Ekran startowy zakładki Trening ma przycisk „Rozpocznij pusty trening” oraz sekcję planów z przyciskami „Nowy plan” i „Odkrywaj”. W rejestratorze ćwiczenia dodaje przycisk **+** otwierający okienko (dodanie ręczne i biblioteka ćwiczeń), a ustawienia treningu (nazwa, jednostka) są w okienku pod ikoną zębatki. Partie nie są wybierane ręcznie: lokalny `BodyPartGraph` rysuje wykres radarowy (`react-native-svg`) skalowany do najczęściej trenowanej partii (liczba ćwiczeń).
- **Komponent partii ciała:** Reużywalny komponent `components/BodyPartSelector.tsx` (używany w podglądzie sesji) renderuje przejrzyste, stonowane kafelki/schemat grup mięśniowych (`chest`, `back`, `legs`, `shoulders`, `arms`, `core`). Aktywne partie używają `colors.accent` / `colors.accentMuted` oraz `colors.onAccent`, zachowując kontrast WCAG AA w obu trybach (`light` i `dark`) bez jaskrawych barw.
- **i18n:** Wszystkie etykiety partii mięśniowych, walidacji, jednostek (`kg`, `lbs`, nazwy presetów) i przycisków są zdefiniowane w `locales/pl.json` i `locales/en.json`.

## Risks / Trade-offs

- **Duże lub bardzo małe liczby przy egzotycznych jednostkach referencyjnych (np. `1200 kg` w samochodach = `0.86` lub w bananach = `10000`)** → Funkcja formatująca w `weightUnits.ts` dobiera precyzję dziesiętną dynamicznie (np. 2 miejsca dla `< 10`, 1 miejsce dla `< 100`, 0 dla `>= 100`), utrzymując czytelność kart na małych ekranach.
- **Utrata niezapisanej sesji przy zamknięciu aplikacji** → Każda zmiana w aktywnej sesji lub zapisanie sesji zapisuje się asynchronicznie do `AsyncStorage` bez czekania na sieć.
