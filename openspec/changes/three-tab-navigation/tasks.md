# Tasks

## 1. Nawigacja

- [x] 1.1 Przenieść `library.tsx` i `settings.tsx` z `app/(tabs)/` do `app/`, zarejestrować je w Stacku w `app/_layout.tsx` (natywny nagłówek z pustym tytułem i akcentowaną strzałką powrotu), ustawić `edges={[]}` w ich `SafeAreaView` i poprawić importy w testach; weryfikacja: `npx jest` przechodzi.
- [x] 1.2 Zostawić w `app/(tabs)/_layout.tsx` trzy zakładki (Pulpit, Trening, Profil) i ustawić `animation: 'fade'`; weryfikacja: `npx tsc --noEmit` bez błędów, pasek ma trzy ikony.
- [x] 1.3 Dodać w `app/(tabs)/profile.tsx` ikonę zębatki (`testID="profile-settings-button"`, `router.push('/settings')`) z etykietą dostępności; weryfikacja: test ekranu sprawdza wywołanie `router.push('/settings')`.

## 2. Weryfikacja

- [x] 2.1 Uruchomić `npx jest`, `npm run lint` i `npx tsc --noEmit`; weryfikacja: wszystkie bez błędów.
- [x] 2.2 Zweryfikować ręcznie na iOS i Android: trzy zakładki, zanik przy przełączaniu, wsuwanie i gest powrotu dla Biblioteki z Treningu i Ustawień z Profilu, w obu trybach.
