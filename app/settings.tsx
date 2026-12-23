import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { PressableScale } from '@/components/PressableScale';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/ThemedText';
import { AccentPresets } from '@/constants/Colors';
import { useTheme } from '@/contexts/ThemeContext';
import {
  ensureProfile,
  getSignedInAccount,
  onAuth,
  signIn,
  signOut,
  signUp,
} from '@/lib/auth/authService';
import { changeAppLanguage } from '@/lib/i18n';
import {
  addCustomWeightUnit,
  loadWeightUnitsState,
  removeCustomWeightUnit,
  setSelectedWeightUnit,
} from '@/lib/storage/unitsStorage';
import { getSupabaseConfigStatus } from '@/lib/supabase';
import { getAllWeightUnits, validateCustomUnitInput } from '@/lib/units/weightUnits';
import { ACCENT_IDS, APP_LANGUAGES, THEME_MODES } from '@/types/preferences';
import type { AuthAccount } from '@/lib/auth/authService';
import type { WeightUnitsState } from '@/types/workout';

export default function SettingsScreen() {
  const { themeMode, resolvedScheme, accentId, colors, setThemeMode, setAccentId } = useTheme();
  const { t, i18n } = useTranslation();
  const activeLanguage = i18n.language === 'pl' ? 'pl' : 'en';
  const supabaseStatus = getSupabaseConfigStatus();

  const [unitsState, setUnitsState] = useState<WeightUnitsState>({
    selectedUnitId: 'kg',
    customUnits: [],
  });
  const [unitName, setUnitName] = useState('');
  const [unitMassText, setUnitMassText] = useState('');
  const [unitErrorKey, setUnitErrorKey] = useState<string | null>(null);
  const [account, setAccount] = useState<AuthAccount | null>(null);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authErrorKey, setAuthErrorKey] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void getSignedInAccount().then((loaded) => {
      if (active) setAccount(loaded);
    });
    const unsubscribe = onAuth((next) => {
      if (!active) return;
      setAccount(next);
      if (next) void ensureProfile(next.userId); // backfill on first sign-in only
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  /** Maps Supabase Auth errors onto localized form keys. */
  const authErrorKeyFor = (error: unknown): string => {
    const message = error instanceof Error ? error.message.toLowerCase() : '';
    if (message.includes('invalid login')) return 'settings.authError.invalidCredentials';
    if (message.includes('already registered')) return 'settings.authError.emailTaken';
    if (message.includes('password should') || message.includes('at least 6')) {
      return 'settings.authError.weakPassword';
    }
    return 'settings.authError.generic';
  };

  const handleAuth = async (action: () => Promise<void>) => {
    setAuthErrorKey(null);
    if (!authEmail.trim() || !authPassword) return;
    try {
      await action();
      setAuthPassword('');
    } catch (error) {
      setAuthErrorKey(authErrorKeyFor(error));
    }
  };

  useEffect(() => {
    let active = true;
    loadWeightUnitsState().then((loaded) => {
      if (active) {
        setUnitsState(loaded);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const allUnits = useMemo(
    () => getAllWeightUnits(unitsState.customUnits),
    [unitsState.customUnits]
  );

  const handleAddCustomUnit = async () => {
    const parsedMass = Number(unitMassText.replace(',', '.'));
    const check = validateCustomUnitInput(unitName, parsedMass);
    if (!check.valid) {
      setUnitErrorKey(
        check.reason === 'empty_name'
          ? 'settings.unitValidation.emptyName'
          : 'settings.unitValidation.invalidMass'
      );
      return;
    }

    const next = await addCustomWeightUnit(check.name, check.massKg);
    setUnitsState(next);
    setUnitName('');
    setUnitMassText('');
    setUnitErrorKey(null);
  };

  return (
    <SafeAreaView
      edges={['bottom']}
      style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <ThemedText type="title">{t('settings.title')}</ThemedText>

        <View
          style={[
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}>
          <ThemedText type="defaultSemiBold">{t('settings.appearanceSection')}</ThemedText>

          <ThemedText style={[styles.label, { color: colors.secondaryText }]}>
            {t('settings.themeModeLabel')}
          </ThemedText>
          <View style={styles.chipRow}>
            {THEME_MODES.map((mode) => {
              const selected = themeMode === mode;
              return (
                <PressableScale
                  key={mode}
                  testID={`theme-mode-${mode}`}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => {
                    void setThemeMode(mode);
                  }}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: selected ? colors.accent : colors.secondaryBackground,
                      borderColor: selected ? colors.accent : colors.border,
                    },
                  ]}>
                  <ThemedText
                    style={[
                      styles.chipText,
                      { color: selected ? colors.onAccent : colors.text },
                    ]}>
                    {t(`settings.themeModes.${mode}`)}
                  </ThemedText>
                </PressableScale>
              );
            })}
          </View>

          <ThemedText style={[styles.label, { color: colors.secondaryText }]}>
            {t('settings.accentLabel')}
          </ThemedText>
          <View style={styles.chipRow}>
            {ACCENT_IDS.map((id) => {
              const selected = accentId === id;
              const swatchColor = AccentPresets[id][resolvedScheme].primary;
              return (
                <PressableScale
                  key={id}
                  testID={`accent-${id}`}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => {
                    void setAccentId(id);
                  }}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: selected ? colors.accentMuted : colors.secondaryBackground,
                      borderColor: selected ? colors.accent : colors.border,
                    },
                  ]}>
                  <View style={[styles.swatch, { backgroundColor: swatchColor }]} />
                  <ThemedText
                    style={[
                      styles.chipText,
                      { color: colors.text },
                    ]}>
                    {t(`settings.accents.${id}`)}
                  </ThemedText>
                </PressableScale>
              );
            })}
          </View>
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}>
          <ThemedText type="defaultSemiBold">{t('settings.languageSection')}</ThemedText>
          <ThemedText style={[styles.label, { color: colors.secondaryText }]}>
            {t('settings.languageLabel')}
          </ThemedText>
          <View style={styles.chipRow}>
            {APP_LANGUAGES.map((lang) => {
              const selected = activeLanguage === lang;
              return (
                <PressableScale
                  key={lang}
                  testID={`language-${lang}`}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => {
                    void changeAppLanguage(lang);
                  }}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: selected ? colors.accent : colors.secondaryBackground,
                      borderColor: selected ? colors.accent : colors.border,
                    },
                  ]}>
                  <ThemedText
                    style={[
                      styles.chipText,
                      { color: selected ? colors.onAccent : colors.text },
                    ]}>
                    {t(`settings.languages.${lang}`)}
                  </ThemedText>
                </PressableScale>
              );
            })}
          </View>
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}>
          <ThemedText type="defaultSemiBold">{t('settings.unitsSection')}</ThemedText>
          <ThemedText style={[styles.label, { color: colors.secondaryText }]}>
            {t('settings.defaultUnitLabel')}
          </ThemedText>
          <View style={styles.chipRow}>
            {allUnits.map((unit) => {
              const selected = unitsState.selectedUnitId === unit.id;
              const label = unit.isPreset
                ? t(`settings.unitPresets.${unit.id}`)
                : unit.name;
              return (
                <PressableScale
                  key={unit.id}
                  testID={`unit-select-${unit.id}`}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => {
                    void setSelectedWeightUnit(unit.id).then(setUnitsState);
                  }}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: selected ? colors.accent : colors.secondaryBackground,
                      borderColor: selected ? colors.accent : colors.border,
                    },
                  ]}>
                  <ThemedText
                    style={[
                      styles.chipText,
                      { color: selected ? colors.onAccent : colors.text },
                    ]}>
                    {label}
                  </ThemedText>
                </PressableScale>
              );
            })}
          </View>

          <ThemedText style={[styles.label, { color: colors.secondaryText }]}>
            {t('settings.customUnitsLabel')}
          </ThemedText>
          <View style={styles.unitFormRow}>
            <TextInput
              testID="custom-unit-name-input"
              value={unitName}
              onChangeText={setUnitName}
              placeholder={t('settings.customUnitNamePlaceholder')}
              placeholderTextColor={colors.secondaryText}
              style={[
                styles.unitInput,
                {
                  color: colors.text,
                  backgroundColor: colors.secondaryBackground,
                  borderColor: colors.border,
                },
              ]}
            />
            <TextInput
              testID="custom-unit-mass-input"
              value={unitMassText}
              onChangeText={setUnitMassText}
              placeholder={t('settings.customUnitMassPlaceholder')}
              placeholderTextColor={colors.secondaryText}
              keyboardType="decimal-pad"
              style={[
                styles.unitInput,
                {
                  color: colors.text,
                  backgroundColor: colors.secondaryBackground,
                  borderColor: colors.border,
                },
              ]}
            />
          </View>
          {unitErrorKey ? (
            <ThemedText testID="custom-unit-error" style={[styles.errorText, { color: colors.danger }]}>
              {t(unitErrorKey)}
            </ThemedText>
          ) : null}
          <PressableScale
            testID="add-custom-unit-button"
            accessibilityRole="button"
            onPress={() => {
              void handleAddCustomUnit();
            }}
            style={[styles.addButton, { backgroundColor: colors.accent }]}>
            <ThemedText style={[styles.chipText, { color: colors.onAccent }]}>
              {t('settings.addCustomUnitButton')}
            </ThemedText>
          </PressableScale>

          {unitsState.customUnits.map((unit) => (
            <View
              key={unit.id}
              style={[
                styles.customUnitRow,
                { backgroundColor: colors.secondaryBackground, borderColor: colors.border },
              ]}>
              <ThemedText style={{ color: colors.text }}>
                {unit.name} ({unit.massKg} kg)
              </ThemedText>
              <PressableScale
                testID={`remove-custom-unit-${unit.id}`}
                accessibilityRole="button"
                hitSlop={10}
                onPress={() => {
                  void removeCustomWeightUnit(unit.id).then(setUnitsState);
                }}>
                <ThemedText style={[styles.label, { color: colors.danger }]}>
                  {t('settings.removeUnitButton')}
                </ThemedText>
              </PressableScale>
            </View>
          ))}
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}>
          <ThemedText type="defaultSemiBold">{t('settings.backendSection')}</ThemedText>
          <View style={styles.statusRow}>
            <ThemedText style={[styles.label, { color: colors.secondaryText }]}>
              {t('settings.storageModeLabel')}
            </ThemedText>
            <ThemedText style={{ color: colors.text }}>
              {t('settings.storageModeValue')}
            </ThemedText>
          </View>
          <View style={styles.statusRow}>
            <ThemedText style={[styles.label, { color: colors.secondaryText }]}>
              {t('settings.backendStatusLabel')}
            </ThemedText>
            <ThemedText style={{ color: supabaseStatus.isConfigured ? colors.success : colors.secondaryText }}>
              {supabaseStatus.isConfigured
                ? t('settings.backendConfigured')
                : t('settings.backendUnconfigured')}
            </ThemedText>
          </View>
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}>
          <ThemedText type="defaultSemiBold">{t('settings.authSection')}</ThemedText>
          {account ? (
            <>
              <View style={styles.statusRow}>
                <ThemedText style={[styles.label, { color: colors.secondaryText }]}>
                  {t('settings.authSignedInAs')}
                </ThemedText>
                <ThemedText testID="auth-account" style={{ color: colors.text }}>
                  {account.displayName ?? account.email}
                </ThemedText>
              </View>
              <PressableScale
                testID="auth-sign-out"
                accessibilityRole="button"
                onPress={() => {
                  setAuthErrorKey(null);
                  void signOut();
                }}
                style={[styles.addButton, { backgroundColor: colors.danger }]}>
                <ThemedText style={[styles.chipText, { color: colors.onAccent }]}>
                  {t('settings.authSignOutButton')}
                </ThemedText>
              </PressableScale>
            </>
          ) : supabaseStatus.isConfigured ? (
            <>
              <ThemedText style={[styles.label, { color: colors.secondaryText }]}>
                {t('settings.authEmailLabel')}
              </ThemedText>
              <TextInput
                testID="auth-email-input"
                value={authEmail}
                onChangeText={setAuthEmail}
                placeholder={t('settings.authEmailPlaceholder')}
                placeholderTextColor={colors.secondaryText}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                style={[
                  styles.unitInput,
                  { color: colors.text, backgroundColor: colors.secondaryBackground, borderColor: colors.border },
                ]}
              />
              <ThemedText style={[styles.label, { color: colors.secondaryText }]}>
                {t('settings.authPasswordLabel')}
              </ThemedText>
              <TextInput
                testID="auth-password-input"
                value={authPassword}
                onChangeText={setAuthPassword}
                placeholder="••••••"
                placeholderTextColor={colors.secondaryText}
                secureTextEntry
                style={[
                  styles.unitInput,
                  { color: colors.text, backgroundColor: colors.secondaryBackground, borderColor: colors.border },
                ]}
              />
              {authErrorKey ? (
                <ThemedText testID="auth-error" style={[styles.errorText, { color: colors.danger }]}>
                  {t(authErrorKey)}
                </ThemedText>
              ) : null}
              <View style={styles.unitFormRow}>
                <PressableScale
                  testID="auth-sign-up"
                  accessibilityRole="button"
                  onPress={() => {
                    void handleAuth(() => signUp(authEmail, authPassword));
                  }}
                  style={[
                    styles.flexibleButton,
                    styles.addButton,
                    { backgroundColor: colors.secondaryBackground, borderColor: colors.border, borderWidth: 1 },
                  ]}>
                  <ThemedText style={[styles.chipText, { color: colors.text }]}>
                    {t('settings.authSignUpButton')}
                  </ThemedText>
                </PressableScale>
                <PressableScale
                  testID="auth-sign-in"
                  accessibilityRole="button"
                  onPress={() => {
                    void handleAuth(() => signIn(authEmail, authPassword));
                  }}
                  style={[styles.flexibleButton, styles.addButton, { backgroundColor: colors.accent }]}>
                  <ThemedText style={[styles.chipText, { color: colors.onAccent }]}>
                    {t('settings.authSignInButton')}
                  </ThemedText>
                </PressableScale>
              </View>
            </>
          ) : (
            <ThemedText style={{ color: colors.secondaryText }}>
              {t('settings.authUnconfiguredHint')}
            </ThemedText>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    gap: 16,
  },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  label: {
    fontSize: 13,
    fontWeight: '500',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 10,
    borderWidth: 1,
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chipText: {
    fontSize: 14,
    fontWeight: '600',
  },
  swatch: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  statusRow: {
    gap: 2,
  },
  unitFormRow: {
    flexDirection: 'row',
    gap: 8,
  },
  flexibleButton: {
    flex: 1,
  },
  unitInput: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
  },
  addButton: {
    borderRadius: 10,
    minHeight: 44,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  customUnitRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
