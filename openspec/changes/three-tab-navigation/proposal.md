# Proposal

## Why

Pięć zakładek na dolnym pasku to za dużo na główną nawigację: Biblioteka i Ustawienia są używane rzadko, a zajmują miejsce równorzędne z Treningiem. Zmiana zostawia trzy główne zakładki i chowa pozostałe ekrany tam, gdzie użytkownik ich naturalnie szuka, z przejściami, które wyglądają naturalnie.

## What Changes

- Dolny pasek ma trzy zakładki: Pulpit, Trening, Profil.
- **BREAKING**: Biblioteka ćwiczeń i Ustawienia znikają z paska. Biblioteka otwiera się z Treningu (istniejący przycisk), a Ustawienia z ikony zębatki w Profilu.
- Biblioteka i Ustawienia stają się ekranami wsuwanymi natywnie z prawej, z przyciskiem i gestem powrotu.
- Przełączanie zakładek używa krótkiego zaniku (fade, ok. 150 ms) zamiast braku animacji.
- Platformy: iOS i Android (z wyłączeniem Web). Zmiana dotyczy tylko nawigacji; brak zmian danych, Supabase i widoczności.

## Capabilities

### New Capabilities

### Modified Capabilities
- `mobile-navigation`: dolna nawigacja ma trzy zakładki, a Biblioteka i Ustawienia są ekranami otwieranymi z Treningu i Profilu.

## Impact

- Kod: `app/(tabs)/_layout.tsx`, `app/_layout.tsx`, przeniesienie `app/(tabs)/library.tsx` i `app/(tabs)/settings.tsx` do `app/`, `app/(tabs)/profile.tsx` (przycisk ustawień), testy importujące te ekrany.
- Inna zmiana: wymóg „Przełączanie zakładek bez animacji” w `ui-polish-colors-motion/specs/ui-motion` zostaje zastąpiony zanikiem, bo ta zmiana jeszcze nie jest zarchiwizowana.
