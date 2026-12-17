import { Tabs, usePathname } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ActiveWorkoutBar } from '@/components/ActiveWorkoutBar';
import { TabBarIcon } from '@/components/navigation/TabBarIcon';
import { useTheme } from '@/contexts/ThemeContext';

export default function TabLayout() {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const currentRoute = usePathname().split('/').pop() || 'index';
  const tabBarHeight = 58 + Math.max(insets.bottom, 6);

  return (
    <View style={{ flex: 1 }}>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.tabIconSelected,
          tabBarInactiveTintColor: colors.tabIconDefault,
          tabBarStyle: {
            backgroundColor: colors.card,
            borderTopColor: colors.border,
            paddingBottom: Math.max(insets.bottom, 6),
            height: 58 + Math.max(insets.bottom, 6),
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: t('tabs.home'),
            tabBarIcon: ({ color, focused }) => (
              <TabBarIcon name={focused ? 'home' : 'home-outline'} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="workout"
          options={{
            title: t('tabs.workout'),
            tabBarIcon: ({ color, focused }) => (
              <TabBarIcon name={focused ? 'barbell' : 'barbell-outline'} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            title: t('tabs.profile'),
            tabBarIcon: ({ color, focused }) => (
              <TabBarIcon name={focused ? 'person' : 'person-outline'} color={color} />
            ),
          }}
        />
      </Tabs>
      <ActiveWorkoutBar currentRoute={currentRoute} bottomOffset={tabBarHeight} />
    </View>
  );
}
